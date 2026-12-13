import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { getSavedGeminiApiKey, getSavedGeminiModel } from '../lib/storage';
import { validateExamJson } from '../schemas/examSchema';
import type {
  AzonamExam,
  ExamQuestion,
  OptionId,
  StatementId,
  TrueFalseStatement,
} from '../types/exam';

export const AVAILABLE_GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash (Mặc định cấu hình)' },
  { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash (Thế hệ mới · Nhanh & Chuẩn)' },
  { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Tốc độ cao)' },
];

const EXAM_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    id: {
      type: Type.STRING,
      description: 'Mã định danh đề thi dạng kebab-case không dấu, ví dụ: vat-ly-dao-dong-01',
    },
    title: {
      type: Type.STRING,
      description: 'Tiêu đề đầy đủ của đề thi',
    },
    subject: {
      type: Type.STRING,
      description:
        'Tên môn học chuẩn: Toán học, Vật lý, Hóa học, Sinh học, Tiếng Anh, Lịch sử, Địa lý, Tin học, hoặc Tổng hợp',
    },
    timeLimitMinutes: {
      type: Type.INTEGER,
      description: 'Thời gian làm bài tính bằng phút (từ 15 đến 150)',
    },
    description: {
      type: Type.STRING,
      description: 'Mô tả ngắn gọn nội dung đề thi',
    },
    questions: {
      type: Type.ARRAY,
      description: 'Danh sách toàn bộ câu hỏi trích xuất từ tài liệu theo đúng thứ tự',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'q1, q2, q3...' },
          type: {
            type: Type.STRING,
            enum: ['mcq', 'true_false', 'short_answer'],
          },
          prompt: {
            type: Type.STRING,
            description:
              'Nội dung câu hỏi. Mọi công thức Toán-Lý-Hóa viết bằng chuẩn LaTeX bọc trong $...$ hoặc $$...$$',
          },
          options: {
            type: Type.ARRAY,
            nullable: true,
            description: 'Bắt buộc có đúng 4 phương án A, B, C, D khi type = mcq; đặt null cho dạng khác',
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, enum: ['A', 'B', 'C', 'D'] },
                text: { type: Type.STRING },
              },
              required: ['id', 'text'],
            },
          },
          correctOptionId: {
            type: Type.STRING,
            nullable: true,
            enum: ['A', 'B', 'C', 'D'],
            description: 'Đáp án đúng A, B, C hoặc D khi type = mcq',
          },
          statements: {
            type: Type.ARRAY,
            nullable: true,
            description: 'Bắt buộc có đúng 4 ý a, b, c, d khi type = true_false; đặt null cho dạng khác',
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, enum: ['a', 'b', 'c', 'd'] },
                original: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    isTrue: { type: Type.BOOLEAN },
                  },
                  required: ['text', 'isTrue'],
                },
                flipped: {
                  type: Type.OBJECT,
                  nullable: true,
                  description:
                    'Chỉ đổi đúng 1 từ/cụm từ khóa then chốt để đảo ngược tính Đúng <-> Sai tự nhiên. Với câu tính toán số phức tạp khó đảo tự nhiên, bắt buộc đặt null.',
                  properties: {
                    text: { type: Type.STRING },
                    isTrue: { type: Type.BOOLEAN },
                    highlight: {
                      type: Type.STRING,
                      description: 'Cụm từ bị sửa xuất hiện nguyên văn bên trong flipped.text',
                    },
                    correction: {
                      type: Type.STRING,
                      description: 'Cụm từ đúng tương ứng của kiến thức gốc',
                    },
                  },
                  required: ['text', 'isTrue', 'highlight', 'correction'],
                },
                explanation: {
                  type: Type.STRING,
                  description: 'Lời giải giải thích bản chất kiến thức dùng chung cho cả 2 bản',
                },
              },
              required: ['id', 'original', 'flipped', 'explanation'],
            },
          },
          acceptedAnswers: {
            type: Type.ARRAY,
            nullable: true,
            description: 'Mảng các cách viết đáp số đúng tương đương khi type = short_answer',
            items: { type: Type.STRING },
          },
          unit: {
            type: Type.STRING,
            nullable: true,
            description: 'Đơn vị đo (nếu có) cho câu trả lời ngắn',
          },
          explanation: {
            type: Type.STRING,
            description: 'Lời giải chi tiết có công thức LaTeX $...$',
          },
        },
        required: ['id', 'type', 'prompt', 'explanation'],
      },
    },
  },
  required: ['id', 'title', 'subject', 'timeLimitMinutes', 'questions'],
};

const SYSTEM_PROMPT = `Bạn là chuyên gia số hóa đề thi THPT Việt Nam cho nền tảng Azonam 1.0.
Nhiệm vụ: Đọc kỹ toàn bộ ảnh hoặc PDF đề thi/đề cương được cung cấp và trích xuất ĐẦY ĐỦ các câu hỏi sang cấu trúc JSON chuẩn.

Quy tắc bắt buộc:
1. Phân loại đúng 3 dạng câu hỏi:
   - "mcq": Trắc nghiệm 4 phương án A, B, C, D.
   - "true_false": Trắc nghiệm Đúng/Sai gồm đúng 4 ý a, b, c, d.
   - "short_answer": Câu trả lời ngắn điền đáp số (khai báo mảng acceptedAnswers, ví dụ ["2.5", "2,5"]).
2. Công thức Toán - Lý - Hóa - Sinh: BẮT BUỘC viết bằng chuẩn LaTeX bọc trong dấu $...$ (inline) hoặc $$...$$ (display). Không bỏ sót ký hiệu mũ, phân số, căn thức, tích phân, vectơ hay chỉ số hóa học.
3. Giải đề & kiểm tra chéo: Tự tính toán và xác nhận chính xác đáp án đúng (correctOptionId, isTrue, acceptedAnswers) và viết lời giải ngắn gọn, rõ bản chất trong trường "explanation".
4. Chống học vẹt cho từng ý a, b, c, d của câu "true_false":
   - Trường "original": giữ nguyên văn mệnh đề trong đề gốc và tính đúng/sai thực tế.
   - Trường "flipped": đổi ĐÚNG 1 từ hoặc 1 cụm từ khóa then chốt (ví dụ: đồng biến <-> nghịch biến, tăng dần <-> giảm dần, cùng pha <-> ngược pha, cực đại <-> cực tiểu, oxi hóa <-> khử...) để ĐẢO NGƯỢC tính đúng/sai (flipped.isTrue = !original.isTrue) một cách tự nhiên và chuẩn khoa học.
   - Trường "flipped.highlight" PHẢI là cụm từ vừa bị thay đổi và xuất hiện NGUYÊN VĂN bên trong "flipped.text" (không cắt ngang dấu $ của công thức LaTeX).
   - Trường "flipped.correction" là cụm từ đúng tương ứng để đối chiếu khi xem giải.
   - Nếu mệnh đề là phép tính ra số liệu cụ thể phức tạp hoặc không thể đảo tự nhiên bằng 1 cụm từ, BẮT BUỘC đặt "flipped": null.`;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Không thể đọc tệp "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

function slugifyId(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `de-ai-${Date.now()}`;
}

/**
 * Sanitizes minor LLM edge cases (e.g. missing highlight substring or duplicate question IDs)
 * before running strict Zod validation.
 */
function sanitizeRawGeneratedExam(raw: Record<string, unknown>): unknown {
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Đề luyện tập AI';
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? slugifyId(raw.id)
      : `${slugifyId(title)}-${String(Date.now()).slice(-4)}`;
  const subject =
    typeof raw.subject === 'string' && raw.subject.trim() ? raw.subject.trim() : 'Tổng hợp';
  const rawTime = Number(raw.timeLimitMinutes);
  const timeLimitMinutes =
    Number.isFinite(rawTime) && rawTime >= 1 && rawTime <= 300 ? Math.round(rawTime) : 45;

  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const questions: ExamQuestion[] = [];
  const usedIds = new Set<string>();

  rawQuestions.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const q = item as Record<string, unknown>;
    let qId = typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `q${index + 1}`;
    if (usedIds.has(qId)) qId = `q${index + 1}_${Date.now().toString(36)}`;
    usedIds.add(qId);

    const prompt = typeof q.prompt === 'string' ? q.prompt.trim() : '';
    const explanation = typeof q.explanation === 'string' ? q.explanation.trim() : '';
    if (!prompt) return;

    if (q.type === 'mcq' && Array.isArray(q.options) && q.options.length >= 4) {
      const letters: OptionId[] = ['A', 'B', 'C', 'D'];
      const options = letters.map((letter, idx) => {
        const found =
          (q.options as Array<Record<string, unknown>>).find((o) => o?.id === letter) ??
          (q.options as Array<Record<string, unknown>>)[idx];
        return {
          id: letter,
          text:
            typeof found?.text === 'string' && found.text.trim()
              ? found.text.trim()
              : `Phương án ${letter}`,
        };
      });
      const correctOptionId: OptionId = letters.includes(q.correctOptionId as OptionId)
        ? (q.correctOptionId as OptionId)
        : 'A';

      questions.push({
        id: qId,
        type: 'mcq',
        prompt,
        options,
        correctOptionId,
        explanation,
      });
    } else if (q.type === 'true_false' && Array.isArray(q.statements) && q.statements.length >= 4) {
      const stmtIds: StatementId[] = ['a', 'b', 'c', 'd'];
      const statements: TrueFalseStatement[] = stmtIds.map((sId, idx) => {
        const found =
          (q.statements as Array<Record<string, unknown>>).find((s) => s?.id === sId) ??
          (q.statements as Array<Record<string, unknown>>)[idx] ??
          {};
        const origObj = (found.original as Record<string, unknown>) ?? {};
        const origText =
          typeof origObj.text === 'string' && origObj.text.trim()
            ? origObj.text.trim()
            : `Mệnh đề ${sId}`;
        const origIsTrue = Boolean(origObj.isTrue);

        let validFlipped: TrueFalseStatement['flipped'] = null;
        if (found.flipped && typeof found.flipped === 'object') {
          const fl = found.flipped as Record<string, unknown>;
          const fText = typeof fl.text === 'string' ? fl.text.trim() : '';
          const fHighlight = typeof fl.highlight === 'string' ? fl.highlight.trim() : '';
          const fCorrection = typeof fl.correction === 'string' ? fl.correction.trim() : '';
          const fIsTrue = typeof fl.isTrue === 'boolean' ? fl.isTrue : !origIsTrue;

          if (
            fText &&
            fHighlight &&
            fCorrection &&
            fIsTrue !== origIsTrue &&
            fText.toLowerCase().includes(fHighlight.toLowerCase())
          ) {
            validFlipped = {
              text: fText,
              isTrue: fIsTrue,
              highlight: fHighlight,
              correction: fCorrection,
            };
          }
        }

        return {
          id: sId,
          original: { text: origText, isTrue: origIsTrue },
          flipped: validFlipped,
          explanation: typeof found.explanation === 'string' ? found.explanation.trim() : explanation,
        };
      });

      questions.push({
        id: qId,
        type: 'true_false',
        prompt,
        statements,
      });
    } else if (q.type === 'short_answer') {
      const rawAns = Array.isArray(q.acceptedAnswers)
        ? q.acceptedAnswers.map((a) => String(a).trim()).filter(Boolean)
        : [];
      if (rawAns.length === 0) return;

      questions.push({
        id: qId,
        type: 'short_answer',
        prompt,
        acceptedAnswers: rawAns,
        unit: typeof q.unit === 'string' && q.unit.trim() ? q.unit.trim() : null,
        explanation,
      });
    }
  });

  return {
    schemaVersion: '1.0',
    id,
    title,
    subject,
    timeLimitMinutes,
    description: typeof raw.description === 'string' ? raw.description.trim() : undefined,
    questions,
  };
}

export interface GenerateExamOptions {
  files: File[];
  extraInstruction?: string;
  customApiKey?: string;
  modelOverride?: string;
}

export function resolveEffectiveGeminiApiKey(customKey?: string): string {
  const fromArg = customKey?.trim();
  if (fromArg) return fromArg;
  const fromStorage = getSavedGeminiApiKey();
  if (fromStorage) return fromStorage;
  return import.meta.env.VITE_GEMINI_API_KEY?.trim() || '';
}

export async function generateExamFromFiles(options: GenerateExamOptions): Promise<AzonamExam> {
  if (options.files.length === 0) {
    throw new Error('Vui lòng chọn ít nhất 1 tệp ảnh (PNG/JPG/WEBP) hoặc tệp PDF đề thi.');
  }

  const apiKey = resolveEffectiveGeminiApiKey(options.customApiKey);
  if (!apiKey) {
    throw new Error(
      'Chưa có Gemini API Key. Vui lòng nhập Gemini API Key cá nhân ở phần Cấu hình hoặc thêm VITE_GEMINI_API_KEY vào .env.local.'
    );
  }

  const selectedModel = options.modelOverride?.trim() || getSavedGeminiModel() || 'gemini-2.5-flash';

  const mediaParts = await Promise.all(
    options.files.map(async (file) => {
      const base64Data = await fileToBase64(file);
      const mimeType =
        file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png');
      return {
        inlineData: {
          data: base64Data,
          mimeType,
        },
      };
    })
  );

  const userPrompt = [
    'Hãy trích xuất đầy đủ đề thi trong các tệp đính kèm sang JSON chuẩn Azonam 1.0.',
    'Chuyển toàn bộ biểu thức Toán-Lý-Hóa sang LaTeX ($...$), giải kiểm tra đáp án và tự động sinh trường flipped (highlight, correction) cho các mệnh đề Đúng/Sai phù hợp.',
    options.extraInstruction?.trim() ? `Ghi chú bổ sung từ giáo viên: ${options.extraInstruction.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const ai = new GoogleGenAI({ apiKey });

  const invokeModel = async (modelName: string) => {
    return ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: 'user',
          parts: [...mediaParts, { text: userPrompt }],
        },
      ],
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseSchema: EXAM_RESPONSE_SCHEMA,
        temperature: 0.2,
      },
    });
  };

  let responseText = '';
  try {
    const response = await invokeModel(selectedModel);
    responseText = response.text ?? '';
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    // Automatic resilient fallback if legacy model 2.5 is rejected/404 on newer auth keys
    if (
      selectedModel === 'gemini-2.5-flash' &&
      (rawMsg.includes('404') || rawMsg.toLowerCase().includes('not found') || rawMsg.toLowerCase().includes('deprecated'))
    ) {
      try {
        const fallbackResp = await invokeModel('gemini-3.8-flash');
        responseText = fallbackResp.text ?? '';
      } catch (fallbackErr) {
        const fbMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
        throw new Error(`Lỗi gọi Gemini API: ${fbMsg}`);
      }
    } else if (rawMsg.includes('401') || rawMsg.includes('403') || rawMsg.toLowerCase().includes('api key')) {
      throw new Error(
        `Gemini API Key không hợp lệ hoặc không đủ quyền truy cập (${rawMsg}). Hãy nhập Gemini API Key cá nhân từ Google AI Studio.`
      );
    } else {
      throw new Error(`Lỗi gọi Gemini API (${selectedModel}): ${rawMsg}`);
    }
  }

  if (!responseText.trim()) {
    throw new Error('Gemini API trả về phản hồi rỗng. Vui lòng thử lại với ảnh/PDF rõ nét hơn.');
  }

  let parsedRaw: Record<string, unknown>;
  try {
    parsedRaw = JSON.parse(responseText) as Record<string, unknown>;
  } catch {
    throw new Error('Phản hồi từ Gemini không phải JSON hợp lệ. Vui lòng thử lại.');
  }

  const sanitized = sanitizeRawGeneratedExam(parsedRaw);
  const validation = validateExamJson(sanitized);
  if (!validation.success || !validation.data) {
    throw new Error(
      `Đề thi do AI sinh ra chưa vượt qua bước kiểm tra Schema:\n${validation.errors.join('\n')}`
    );
  }

  return validation.data;
}
