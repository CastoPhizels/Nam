import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { validateExamJson } from '../schemas/examSchema';
import type { AzonamExam, ExamCatalogItem, ExamCategory } from '../types/exam';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error('Chưa cấu hình VITE_SUPABASE_URL hoặc VITE_SUPABASE_ANON_KEY trong file .env.local.');
  }
  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });
  }
  return clientInstance;
}

interface PublicExamRow {
  id: string;
  short_code: string;
  title: string;
  subject: string;
  author_name: string;
  time_limit_minutes: number;
  is_locked: boolean;
  question_count?: number;
  created_at: string;
  category?: string | null;
  group_name?: string | null;
}

function mapRowToCatalogItem(row: PublicExamRow): ExamCatalogItem {
  const category: ExamCategory | undefined =
    row.category === 'comprehensive' || row.category === 'topic' ? row.category : undefined;
  const groupName =
    typeof row.group_name === 'string' && row.group_name.trim()
      ? row.group_name.trim()
      : undefined;

  return {
    id: row.id,
    source: 'cloud',
    shortCode: row.short_code.toUpperCase(),
    title: row.title,
    subject: row.subject || 'Tổng hợp',
    authorName: row.author_name || 'Ẩn danh',
    timeLimitMinutes: row.time_limit_minutes || 45,
    isLocked: Boolean(row.is_locked),
    questionCount: typeof row.question_count === 'number' ? row.question_count : 0,
    createdAt: row.created_at,
    ...(category ? { category } : {}),
    ...(groupName ? { groupName } : {}),
  };
}

export interface CloudCatalogResponse {
  items: ExamCatalogItem[];
  schemaNotInitialized: boolean;
  errorMessage: string | null;
}

export async function fetchPublicCloudExams(): Promise<CloudCatalogResponse> {
  if (!isSupabaseConfigured) {
    return { items: [], schemaNotInitialized: false, errorMessage: null };
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('get_public_exams');
    if (error) {
      const msg = error.message || '';
      const code = (error as { code?: string }).code || '';
      if (code === 'PGRST202' || msg.includes('get_public_exams')) {
        return {
          items: [],
          schemaNotInitialized: true,
          errorMessage: 'Kho đề Supabase chưa chạy file supabase/schema.sql.',
        };
      }
      return {
        items: [],
        schemaNotInitialized: false,
        errorMessage: `Lỗi kết nối kho đề Supabase: ${msg}`,
      };
    }

    const rows = Array.isArray(data) ? (data as PublicExamRow[]) : [];
    return {
      items: rows.map(mapRowToCatalogItem),
      schemaNotInitialized: false,
      errorMessage: null,
    };
  } catch (err) {
    return {
      items: [],
      schemaNotInitialized: false,
      errorMessage: err instanceof Error ? err.message : 'Không thể kết nối tới Supabase.',
    };
  }
}

export async function fetchCloudExamMetaByCode(shortCode: string): Promise<ExamCatalogItem | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = getSupabaseClient();
  const normalized = shortCode.trim().toUpperCase();

  // Prefer dedicated RPC `get_exam_by_code`; fall back to filtering `get_public_exams()`
  const { data, error } = await supabase.rpc('get_exam_by_code', { p_short_code: normalized });
  if (!error && Array.isArray(data) && data.length > 0) {
    return mapRowToCatalogItem(data[0] as PublicExamRow);
  }

  const listRes = await fetchPublicCloudExams();
  return listRes.items.find((i) => i.shortCode.toUpperCase() === normalized) ?? null;
}

export async function unlockCloudExam(examId: string, password?: string | null): Promise<AzonamExam> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('unlock_exam', {
    p_exam_id: examId,
    p_password: password ?? null,
  });

  if (error) {
    const rawMsg = `${error.message || ''} ${(error as { details?: string }).details || ''}`;
    if (rawMsg.includes('INVALID_PASSWORD')) {
      throw new Error('Mật khẩu mở đề không chính xác. Vui lòng kiểm tra lại.');
    }
    if (rawMsg.includes('PASSWORD_REQUIRED')) {
      throw new Error('Đề thi này được bảo vệ bằng mật khẩu. Vui lòng nhập mật khẩu để mở.');
    }
    if (rawMsg.includes('EXAM_NOT_FOUND')) {
      throw new Error('Không tìm thấy đề thi trên hệ thống đám mây.');
    }
    throw new Error(`Không thể mở đề thi từ Supabase: ${error.message}`);
  }

  const validated = validateExamJson(data);
  if (!validated.success || !validated.data) {
    throw new Error(`Dữ liệu câu hỏi trên đám mây không hợp lệ:\n${validated.errors.join('\n')}`);
  }

  return {
    ...validated.data,
    id: examId,
  };
}

export interface PublishExamInput {
  exam: AzonamExam;
  authorName: string;
  password?: string | null;
  category?: ExamCategory;
  groupName?: string;
}

export interface PublishExamResult {
  id: string;
  shortCode: string;
}

export async function publishExamToCloud(input: PublishExamInput): Promise<PublishExamResult> {
  const supabase = getSupabaseClient();
  const validated = validateExamJson(input.exam);
  if (!validated.success || !validated.data) {
    throw new Error(`Đề thi chưa đạt chuẩn Schema:\n${validated.errors.join('\n')}`);
  }

  const trimmedGroup = input.groupName?.trim();
  const payloadExam: AzonamExam = {
    ...validated.data,
    author: input.authorName.trim() || 'Ẩn danh',
    ...(input.category ? { category: input.category } : {}),
    ...(trimmedGroup ? { groupName: trimmedGroup } : {}),
  };

  const { data, error } = await supabase.rpc('publish_exam', {
    p_title: payloadExam.title,
    p_subject: payloadExam.subject,
    p_author_name: input.authorName.trim() || 'Ẩn danh',
    p_time_limit_minutes: payloadExam.timeLimitMinutes,
    p_questions_json: payloadExam,
    p_password: input.password && input.password.trim() ? input.password.trim() : null,
  });

  if (error) {
    const code = (error as { code?: string }).code || '';
    if (code === 'PGRST202' || (error.message || '').includes('publish_exam')) {
      throw new Error(
        'Hàm publish_exam chưa được khởi tạo trên Supabase. Hãy chạy file supabase/schema.sql trong Supabase SQL Editor trước khi đăng đề.'
      );
    }
    throw new Error(`Đăng đề lên kho chung thất bại: ${error.message}`);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.id || !row?.short_code) {
    throw new Error('Supabase không trả về mã đề 6 ký tự sau khi đăng.');
  }

  return {
    id: row.id as string,
    shortCode: (row.short_code as string).toUpperCase(),
  };
}

export type AdminDeleteErrorCode =
  | 'INVALID_PASSWORD'
  | 'PASSWORD_REQUIRED'
  | 'NOT_CONFIGURED'
  | 'NOT_FOUND'
  | 'RPC_MISSING'
  | 'UNKNOWN';

export class AdminDeleteError extends Error {
  readonly code: AdminDeleteErrorCode;

  constructor(code: AdminDeleteErrorCode, message: string) {
    super(message);
    this.name = 'AdminDeleteError';
    this.code = code;
  }
}

export async function deleteCloudExamAsAdmin(
  examId: string,
  adminPassword: string
): Promise<void> {
  const supabase = getSupabaseClient();
  const trimmedPwd = adminPassword.trim();
  if (!trimmedPwd) {
    throw new AdminDeleteError('PASSWORD_REQUIRED', 'Vui lòng nhập mật khẩu Admin.');
  }

  const { error } = await supabase.rpc('delete_cloud_exam', {
    p_exam_id: examId,
    p_admin_password: trimmedPwd,
  });

  if (!error) return;

  const pgCode = (error as { code?: string }).code || '';
  const rawMsg = `${error.message || ''} ${(error as { details?: string }).details || ''}`;

  if (pgCode === 'PGRST202' || rawMsg.includes('delete_cloud_exam')) {
    throw new AdminDeleteError(
      'RPC_MISSING',
      'Hàm delete_cloud_exam chưa được cài đặt trên Supabase. Hãy chạy lại file supabase/schema.sql trong Supabase SQL Editor.'
    );
  }
  if (rawMsg.includes('ADMIN_NOT_CONFIGURED')) {
    throw new AdminDeleteError(
      'NOT_CONFIGURED',
      'Chưa thiết lập mật khẩu Admin. Hãy chạy lệnh select public.set_admin_password(...) trong Supabase SQL Editor.'
    );
  }
  if (rawMsg.includes('ADMIN_PASSWORD_REQUIRED')) {
    throw new AdminDeleteError('PASSWORD_REQUIRED', 'Vui lòng nhập mật khẩu Admin.');
  }
  if (rawMsg.includes('INVALID_ADMIN_PASSWORD')) {
    throw new AdminDeleteError(
      'INVALID_PASSWORD',
      'Mật khẩu Admin không chính xác. Vui lòng thử lại.'
    );
  }
  if (rawMsg.includes('EXAM_NOT_FOUND')) {
    throw new AdminDeleteError(
      'NOT_FOUND',
      'Không tìm thấy đề thi này trên Kho chung (có thể đã bị xóa trước đó).'
    );
  }

  throw new AdminDeleteError(
    'UNKNOWN',
    `Không thể xóa đề khỏi Kho chung: ${error.message || 'Lỗi không xác định.'}`
  );
}
