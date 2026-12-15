import { z } from 'zod';
import type { AzonamExam } from '../types/exam';

const OptionIdSchema = z.enum(['A', 'B', 'C', 'D'], {
  errorMap: () => ({ message: 'ID đáp án trắc nghiệm phải là A, B, C hoặc D.' }),
});

const StatementIdSchema = z.enum(['a', 'b', 'c', 'd'], {
  errorMap: () => ({ message: 'ID ý Đúng/Sai phải là a, b, c hoặc d.' }),
});

export const ScoringConfigSchema = z.object({
  mcqPointsEach: z.number().positive('Điểm mỗi câu trắc nghiệm phải > 0.').optional(),
  shortAnswerPointsEach: z.number().positive('Điểm mỗi câu trả lời ngắn phải > 0.').optional(),
  trueFalseStepPoints: z
    .object({
      '1': z.number().nonnegative(),
      '2': z.number().nonnegative(),
      '3': z.number().nonnegative(),
      '4': z.number().positive(),
    })
    .optional(),
  normalizeToTen: z.boolean().optional(),
});

const McqOptionSchema = z.object({
  id: OptionIdSchema,
  text: z.string().trim().min(1, 'Nội dung lựa chọn không được để trống.'),
  image: z.string().trim().min(1).nullable().optional(),
});

export const McqQuestionBaseSchema = z.object({
  id: z.string().trim().min(1, 'Thiếu id câu hỏi.'),
  type: z.literal('mcq'),
  prompt: z.string().trim().min(1, 'Nội dung câu hỏi (prompt) không được để trống.'),
  image: z.string().trim().min(1).nullable().optional(),
  points: z.number().positive('Điểm câu hỏi phải > 0.').optional(),
  options: z.array(McqOptionSchema).length(4, 'Câu trắc nghiệm (mcq) bắt buộc phải có đúng 4 lựa chọn A, B, C, D.'),
  correctOptionId: OptionIdSchema,
  explanation: z.string().default(''),
});

const TrueFalseOriginalSchema = z.object({
  text: z.string().trim().min(1, 'Nội dung ý gốc (original.text) không được để trống.'),
  isTrue: z.boolean({ invalid_type_error: 'original.isTrue phải là kiểu boolean (true/false).' }),
});

const TrueFalseFlippedSchema = z.object({
  text: z.string().trim().min(1, 'Nội dung ý đảo (flipped.text) không được để trống.'),
  isTrue: z.boolean({ invalid_type_error: 'flipped.isTrue phải là kiểu boolean (true/false).' }),
  highlight: z.string().trim().min(1, 'Trường flipped.highlight không được để trống.'),
  correction: z.string().trim().min(1, 'Trường flipped.correction không được để trống.'),
});

const TrueFalseStatementSchema = z
  .object({
    id: StatementIdSchema,
    original: TrueFalseOriginalSchema,
    flipped: TrueFalseFlippedSchema.nullable(),
    explanation: z.string().default(''),
  })
  .superRefine((stmt, ctx) => {
    if (stmt.flipped !== null) {
      if (stmt.flipped.isTrue === stmt.original.isTrue) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Ý (${stmt.id}): Bản đảo từ khóa (flipped.isTrue = ${stmt.flipped.isTrue}) phải ngược tính đúng/sai với bản gốc (original.isTrue = ${stmt.original.isTrue}).`,
          path: ['flipped', 'isTrue'],
        });
      }
      if (!stmt.flipped.text.toLowerCase().includes(stmt.flipped.highlight.toLowerCase())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Ý (${stmt.id}): Cụm từ highlight "${stmt.flipped.highlight}" không tìm thấy trong nội dung flipped.text.`,
          path: ['flipped', 'highlight'],
        });
      }
    }
  });

export const TrueFalseQuestionBaseSchema = z.object({
  id: z.string().trim().min(1, 'Thiếu id câu hỏi.'),
  type: z.literal('true_false'),
  prompt: z.string().trim().min(1, 'Nội dung dẫn đề Đúng/Sai không được để trống.'),
  image: z.string().trim().min(1).nullable().optional(),
  points: z.number().positive('Điểm câu hỏi phải > 0.').optional(),
  statements: z
    .array(TrueFalseStatementSchema)
    .length(4, 'Câu Đúng/Sai (true_false) bắt buộc phải có đúng 4 ý a, b, c, d.'),
});

export const ShortAnswerQuestionSchema = z.object({
  id: z.string().trim().min(1, 'Thiếu id câu hỏi.'),
  type: z.literal('short_answer'),
  prompt: z.string().trim().min(1, 'Nội dung câu hỏi trả lời ngắn không được để trống.'),
  image: z.string().trim().min(1).nullable().optional(),
  points: z.number().positive('Điểm câu hỏi phải > 0.').optional(),
  acceptedAnswers: z
    .array(z.string().trim().min(1, 'Đáp án trong acceptedAnswers không được rỗng.'))
    .min(1, 'Câu trả lời ngắn phải có ít nhất 1 đáp án trong mảng acceptedAnswers.'),
  unit: z.string().trim().nullable().optional(),
  explanation: z.string().default(''),
});

export const ExamQuestionSchema = z
  .discriminatedUnion('type', [
    McqQuestionBaseSchema,
    TrueFalseQuestionBaseSchema,
    ShortAnswerQuestionSchema,
  ])
  .superRefine((q, ctx) => {
    if (q.type === 'mcq') {
      const ids = q.options.map((o) => o.id);
      const expected: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
      for (const exp of expected) {
        if (!ids.includes(exp)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Câu ${q.id}: Thiếu phương án có id "${exp}".`,
            path: ['options'],
          });
        }
      }
    } else if (q.type === 'true_false') {
      const ids = q.statements.map((s) => s.id);
      const expected: Array<'a' | 'b' | 'c' | 'd'> = ['a', 'b', 'c', 'd'];
      for (const exp of expected) {
        if (!ids.includes(exp)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Câu ${q.id}: Thiếu ý có id "${exp}".`,
            path: ['statements'],
          });
        }
      }
    }
  });

export const AzonamExamSchema = z
  .object({
    schemaVersion: z.string().default('1.1').optional(),
    id: z.string({ required_error: 'Thiếu trường bắt buộc "id".' }).trim().min(1, 'Thiếu mã định danh đề thi (id).'),
    title: z.string({ required_error: 'Thiếu trường bắt buộc "title" (tiêu đề đề thi).' }).trim().min(1, 'Tiêu đề đề thi (title) không được để trống.'),
    subject: z.string({ required_error: 'Thiếu trường bắt buộc "subject" (môn học).' }).trim().min(1, 'Môn học (subject) không được để trống.'),
    timeLimitMinutes: z
      .number({
        required_error: 'Thiếu trường bắt buộc "timeLimitMinutes" (thời gian làm bài).',
        invalid_type_error: 'Thời gian làm bài (timeLimitMinutes) phải là số phút.',
      })
      .int('Thời gian làm bài phải là số nguyên.')
      .min(1, 'Thời gian làm bài tối thiểu 1 phút.')
      .max(300, 'Thời gian làm bài tối đa 300 phút.'),
    author: z.string().trim().optional(),
    description: z.string().trim().optional(),
    category: z.enum(['comprehensive', 'topic']).optional(),
    groupName: z.string().trim().min(1).max(120).optional(),
    scoring: ScoringConfigSchema.optional(),
    questions: z
      .array(ExamQuestionSchema, {
        required_error: 'Thiếu mảng câu hỏi "questions".',
        invalid_type_error: 'Trường "questions" phải là một mảng câu hỏi.',
      })
      .min(1, 'Đề thi phải chứa ít nhất 1 câu hỏi.'),
  })
  .superRefine((exam, ctx) => {
    const seen = new Set<string>();
    exam.questions.forEach((q, idx) => {
      if (seen.has(q.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Trùng lặp id câu hỏi "${q.id}" tại vị trí câu số ${idx + 1}.`,
          path: ['questions', idx, 'id'],
        });
      }
      seen.add(q.id);
    });
  });

export interface ValidationResult {
  success: boolean;
  data?: AzonamExam;
  errors: string[];
}

export function validateExamJson(rawInput: unknown): ValidationResult {
  let parsed: unknown = rawInput;
  if (typeof rawInput === 'string') {
    try {
      parsed = JSON.parse(rawInput);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể phân tích cú pháp JSON.';
      return {
        success: false,
        errors: [`Lỗi cú pháp JSON: ${msg}`],
      };
    }
  }

  const result = AzonamExamSchema.safeParse(parsed);
  if (result.success) {
    return {
      success: true,
      data: result.data as AzonamExam,
      errors: [],
    };
  }

  const errors = result.error.issues.map((issue) => {
    const pathLabel = issue.path.length > 0 ? `[${issue.path.join('.')}] ` : '';
    return `${pathLabel}${issue.message}`;
  });

  return {
    success: false,
    errors,
  };
}

/**
 * Standard JSON Schema for Gemini Structured Output (`responseSchema` / `response_format.schema`)
 * Enforces Azonam 1.0 schema including `flipped` anti-rote variants for `true_false` statements.
 */
export const GEMINI_EXAM_JSON_SCHEMA = {
  type: 'object',
  properties: {
    id: {
      type: 'string',
      description: 'Slug không dấu dạng kebab-case của đề thi, ví dụ: vat-ly-12-dao-dong-01',
    },
    title: {
      type: 'string',
      description: 'Tiêu đề đầy đủ của đề thi',
    },
    subject: {
      type: 'string',
      description: 'Tên môn học: Toán học, Vật lý, Hóa học, Sinh học, Tiếng Anh, Lịch sử, Địa lý, Tin học, hoặc Tổng hợp',
    },
    timeLimitMinutes: {
      type: 'integer',
      description: 'Thời gian làm bài tính bằng phút (ví dụ 45 hoặc 50)',
    },
    description: {
      type: 'string',
      description: 'Mô tả tóm tắt nội dung đề thi',
    },
    questions: {
      type: 'array',
      description: 'Danh sách toàn bộ câu hỏi trích xuất từ đề thi theo đúng thứ tự',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Mã câu hỏi duy nhất: q1, q2, q3...' },
          type: {
            type: 'string',
            enum: ['mcq', 'true_false', 'short_answer'],
            description: 'Dạng câu hỏi: mcq (4 lựa chọn), true_false (4 ý a,b,c,d), hoặc short_answer (trả lời ngắn)',
          },
          prompt: {
            type: 'string',
            description: 'Nội dung câu hỏi. Mọi công thức Toán-Lý-Hóa viết bằng LaTeX bọc trong $...$ hoặc $$...$$',
          },
          options: {
            type: 'array',
            nullable: true,
            description: 'Chỉ dùng khi type = mcq: đúng 4 lựa chọn A, B, C, D',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
                text: { type: 'string', description: 'Nội dung phương án (hỗ trợ LaTeX $...$)' },
              },
              required: ['id', 'text'],
            },
          },
          correctOptionId: {
            type: 'string',
            nullable: true,
            enum: ['A', 'B', 'C', 'D'],
            description: 'Chỉ dùng khi type = mcq: đáp án đúng A, B, C hoặc D',
          },
          statements: {
            type: 'array',
            nullable: true,
            description: 'Chỉ dùng khi type = true_false: đúng 4 ý a, b, c, d kèm bản flipped chống học vẹt',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', enum: ['a', 'b', 'c', 'd'] },
                original: {
                  type: 'object',
                  properties: {
                    text: { type: 'string', description: 'Nguyên văn mệnh đề gốc (hỗ trợ LaTeX $...$)' },
                    isTrue: { type: 'boolean', description: 'Tính đúng/sai của mệnh đề gốc' },
                  },
                  required: ['text', 'isTrue'],
                },
                flipped: {
                  type: 'object',
                  nullable: true,
                  description:
                    'Đổi đúng 1 từ/cụm từ khóa để đảo ngược Đúng <-> Sai tự nhiên. Đặt null nếu là ý tính toán số phức tạp khó đảo tự nhiên.',
                  properties: {
                    text: { type: 'string', description: 'Mệnh đề sau khi đã đổi 1 từ/cụm từ khóa' },
                    isTrue: { type: 'boolean', description: 'Bắt buộc ngược dấu với original.isTrue' },
                    highlight: {
                      type: 'string',
                      description: 'Cụm từ bị sửa xuất hiện nguyên văn bên trong flipped.text',
                    },
                    correction: {
                      type: 'string',
                      description: 'Cụm từ đúng tương ứng để giải thích cho học sinh sau khi nộp bài',
                    },
                  },
                  required: ['text', 'isTrue', 'highlight', 'correction'],
                },
                explanation: {
                  type: 'string',
                  description: 'Giải thích bản chất kiến thức dùng chung cho cả bản gốc và bản đảo',
                },
              },
              required: ['id', 'original', 'flipped', 'explanation'],
            },
          },
          acceptedAnswers: {
            type: 'array',
            nullable: true,
            description: 'Chỉ dùng khi type = short_answer: mảng các cách viết đáp số tương đương (ví dụ ["2.5", "2,5"])',
            items: { type: 'string' },
          },
          unit: {
            type: 'string',
            nullable: true,
            description: 'Đơn vị đo của câu trả lời ngắn nếu có (ví dụ cm, s, mol, %)',
          },
          explanation: {
            type: 'string',
            description: 'Lời giải chi tiết (dùng cho mcq và short_answer, viết công thức bằng LaTeX $...$)',
          },
        },
        required: ['id', 'type', 'prompt'],
      },
    },
  },
  required: ['id', 'title', 'subject', 'timeLimitMinutes', 'questions'],
};
