import { validateExamJson } from '../schemas/examSchema';
import type { AzonamExam, ExamCatalogItem } from '../types/exam';

interface LocalIndexEntry {
  id: string;
  file: string;
  shortCode?: string;
  title: string;
  subject: string;
  author?: string;
  timeLimitMinutes: number;
  questionCount: number;
  createdAt?: string;
}

export async function fetchLocalExamCatalog(): Promise<ExamCatalogItem[]> {
  const res = await fetch('/data/index.json', { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Không thể tải danh mục đề mẫu cục bộ (HTTP ${res.status}).`);
  }
  const entries = (await res.json()) as LocalIndexEntry[];
  if (!Array.isArray(entries)) return [];

  return entries.map((entry) => ({
    id: entry.id,
    source: 'local',
    shortCode: (entry.shortCode || entry.id.slice(0, 6)).toUpperCase(),
    title: entry.title,
    subject: entry.subject || 'Tổng hợp',
    authorName: entry.author || 'Đề mẫu hệ thống',
    timeLimitMinutes: entry.timeLimitMinutes || 45,
    isLocked: false,
    questionCount: entry.questionCount || 0,
    createdAt: entry.createdAt || new Date().toISOString(),
    localFile: entry.file,
  }));
}

export async function fetchLocalExamByFile(filePath: string): Promise<AzonamExam> {
  const res = await fetch(filePath, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Không tìm thấy file đề thi tại "${filePath}" (HTTP ${res.status}).`);
  }
  const json = await res.json();
  const validated = validateExamJson(json);
  if (!validated.success || !validated.data) {
    throw new Error(`Đề mẫu "${filePath}" sai định dạng Schema:\n${validated.errors.join('\n')}`);
  }
  return validated.data;
}
