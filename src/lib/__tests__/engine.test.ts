import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validateExamJson } from '../../schemas/examSchema';
import {
  createExamSession,
  getActiveStatementVariant,
  gradeExamSession,
  isShortAnswerMatch,
  normalizeShortAnswer,
} from '../examEngine';
import { renderLatexSafe, splitTextByHighlight, tokenizeMathAndText } from '../katexRenderer';

const samplePath = path.resolve(process.cwd(), 'public/data/sample-exam.json');
const sampleRaw = fs.readFileSync(samplePath, 'utf-8');

describe('Azonam 1.0 Schema, KaTeX Highlighter & Quiz Engine', () => {
  it('validates public/data/sample-exam.json cleanly with 0 errors', () => {
    const res = validateExamJson(sampleRaw);
    expect(res.success).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.data?.questions.length).toBe(6);
  });

  it('rejects flipped true_false statements whose isTrue was not inverted or highlight is missing', () => {
    const parsed = JSON.parse(sampleRaw);
    // Corrupt q3 statement a so flipped.isTrue equals original.isTrue
    parsed.questions[2].statements[0].flipped.isTrue = true;
    parsed.questions[2].statements[0].flipped.highlight = 'từ không tồn tại';

    const res = validateExamJson(parsed);
    expect(res.success).toBe(false);
    expect(res.errors.some((e) => e.includes('ngược tính đúng/sai'))).toBe(true);
    expect(res.errors.some((e) => e.includes('không tìm thấy trong nội dung flipped.text'))).toBe(true);
  });

  it('normalizes short answers intelligently (comma vs dot decimals, spaces, minus sign)', () => {
    expect(normalizeShortAnswer('  2,50 ')).toBe('2.5');
    expect(normalizeShortAnswer('−1,25')).toBe('-1.25');
    expect(isShortAnswerMatch('2,5', ['2.5'])).toBe(true);
    expect(isShortAnswerMatch(' 74 ', ['74'])).toBe(true);
    expect(isShortAnswerMatch('75', ['74'])).toBe(false);
  });

  it('applies THPT 2025 step-ladder scoring & anti-rote 50/50 flipped grading accurately', () => {
    const { data: exam } = validateExamJson(sampleRaw);
    expect(exam).toBeDefined();

    // Force rng = 0.2 (< 0.5) so every non-null flipped variant is selected, while flipped: null stays original
    const session = createExamSession(
      exam!,
      { mode: 'real', shuffleQuestions: false, shuffleOptions: false, antiRoteFlip: true },
      'DEMO01',
      () => 0.2
    );

    const q3 = exam!.questions[2];
    if (q3.type !== 'true_false') throw new Error('Expected true_false');

    // Statement 'a' has flipped !== null -> usedFlipped = true, isTrue = false (inverted from true)
    const activeA = getActiveStatementVariant(q3.statements[0], session, q3.id);
    expect(activeA.usedFlipped).toBe(true);
    expect(activeA.isTrue).toBe(false);

    // Statement 'c' has flipped: null -> usedFlipped = false, stays original (isTrue = true)
    const activeC = getActiveStatementVariant(q3.statements[2], session, q3.id);
    expect(activeC.usedFlipped).toBe(false);
    expect(activeC.isTrue).toBe(true);

    // Answer 3 out of 4 statements right on q3 -> THPT 2025 step points = 0.5
    session.trueFalseAnswers[q3.id] = {
      a: false, // right (flipped)
      b: true,  // right (flipped)
      c: true,  // right (original, null flipped)
      d: false, // wrong (flipped.isTrue is true)
    };

    const grade = gradeExamSession(exam!, session);
    expect(grade.details[q3.id].trueFalseCorrectCount).toBe(3);
    expect(grade.details[q3.id].earnedPoints).toBe(0.5);
  });

  it('tokenizes KaTeX math separately from highlighted Vietnamese text and falls back safely on broken LaTeX', () => {
    const text = 'Hàm số nghịch biến trên khoảng $(1; +\\infty)$ với đạo hàm $f\'(x) = 3x^2 - 3$.';
    const tokens = tokenizeMathAndText(text);
    expect(tokens.filter((t) => t.kind === 'math').length).toBe(2);

    const textTokens = tokens.filter((t) => t.kind === 'text');
    const highlighted = splitTextByHighlight(textTokens[0].raw, 'nghịch biến');
    expect(highlighted.some((p) => p.isHighlighted && p.text === 'nghịch biến')).toBe(true);

    // Broken LaTeX must not throw
    const broken = renderLatexSafe('\\frac{1}{2', false);
    expect(broken.html).toBeNull();
    expect(broken.error).toBeTruthy();
  });
});
