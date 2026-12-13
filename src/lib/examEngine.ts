import type {
  ActiveExamSession,
  AzonamExam,
  ExamGradeSummary,
  ExamQuestion,
  ExamSessionConfig,
  OptionId,
  QuestionGradeDetail,
  StatementId,
  TrueFalseStatement,
} from '../types/exam';

const DEFAULT_MCQ_POINTS = 0.25;
const DEFAULT_SHORT_ANSWER_POINTS = 0.5;
const DEFAULT_TF_STEPS = {
  '1': 0.1,
  '2': 0.25,
  '3': 0.5,
  '4': 1.0,
};

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Smart normalization for Short Answer (`short_answer`):
 * - Trims leading/trailing spaces & collapses internal whitespace
 * - Case-insensitive
 * - Normalizes Unicode minus signs (`−`, `–`) to ASCII `-`
 * - Converts decimal commas between digits (`2,5` -> `2.5`)
 * - Strips trailing unnecessary decimal zeros for pure numbers (`2.50` -> `2.5`)
 */
export function normalizeShortAnswer(value: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/(\d),(\d)/g, '$1.$2');

  if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
    const num = Number(cleaned);
    if (!Number.isNaN(num) && Number.isFinite(num)) {
      return String(num);
    }
  }

  return cleaned;
}

export function isShortAnswerMatch(userAnswer: string | undefined, acceptedAnswers: string[]): boolean {
  if (!userAnswer || !userAnswer.trim()) return false;
  const normalizedUser = normalizeShortAnswer(userAnswer);
  if (!normalizedUser) return false;
  return acceptedAnswers.some((ans) => normalizeShortAnswer(ans) === normalizedUser);
}

/**
 * Resolves which variant (`original` vs `flipped`) is active for a True/False statement in a session.
 */
export function getActiveStatementVariant(
  statement: TrueFalseStatement,
  session: ActiveExamSession,
  questionId: string
): {
  usedFlipped: boolean;
  text: string;
  isTrue: boolean;
  highlight: string | null;
  correction: string | null;
} {
  const wantsFlipped = Boolean(session.flippedMap[questionId]?.[statement.id]);
  if (wantsFlipped && statement.flipped !== null) {
    return {
      usedFlipped: true,
      text: statement.flipped.text,
      isTrue: statement.flipped.isTrue,
      highlight: statement.flipped.highlight,
      correction: statement.flipped.correction,
    };
  }

  return {
    usedFlipped: false,
    text: statement.original.text,
    isTrue: statement.original.isTrue,
    highlight: null,
    correction: null,
  };
}

/**
 * Initializes a new exam attempt session, locking in shuffled orders and 50/50 anti-rote flips
 * so page reloads from `localStorage` remain 100% deterministic.
 */
export function createExamSession(
  exam: AzonamExam,
  config: ExamSessionConfig,
  shortCode?: string,
  rng: () => number = Math.random
): ActiveExamSession {
  const questionIds = exam.questions.map((q) => q.id);
  const questionOrder = config.shuffleQuestions ? shuffleArray(questionIds, rng) : questionIds;

  const optionOrders: Record<string, OptionId[]> = {};
  const flippedMap: Record<string, Record<StatementId, boolean>> = {};

  for (const q of exam.questions) {
    if (q.type === 'mcq') {
      const baseIds = q.options.map((o) => o.id);
      optionOrders[q.id] = config.shuffleOptions ? shuffleArray(baseIds, rng) : baseIds;
    } else if (q.type === 'true_false') {
      const qMap: Record<StatementId, boolean> = { a: false, b: false, c: false, d: false };
      for (const stmt of q.statements) {
        if (config.antiRoteFlip && stmt.flipped !== null) {
          qMap[stmt.id] = rng() < 0.5;
        } else {
          qMap[stmt.id] = false;
        }
      }
      flippedMap[q.id] = qMap;
    }
  }

  const now = Date.now();
  const endsAt = config.mode === 'real' ? now + exam.timeLimitMinutes * 60 * 1000 : null;

  return {
    sessionVersion: '1.0',
    examId: exam.id,
    shortCode,
    config,
    questionOrder,
    optionOrders,
    flippedMap,
    mcqAnswers: {},
    trueFalseAnswers: {},
    shortAnswers: {},
    practiceChecked: {},
    startedAt: now,
    endsAt,
    submittedAt: null,
  };
}

export function isQuestionAnswered(question: ExamQuestion, session: ActiveExamSession): boolean {
  if (question.type === 'mcq') {
    return Boolean(session.mcqAnswers[question.id]);
  }
  if (question.type === 'true_false') {
    const ans = session.trueFalseAnswers[question.id];
    if (!ans) return false;
    return question.statements.every((s) => typeof ans[s.id] === 'boolean');
  }
  const val = session.shortAnswers[question.id];
  return Boolean(val && val.trim().length > 0);
}

export function hasAnyProgressInQuestion(question: ExamQuestion, session: ActiveExamSession): boolean {
  if (question.type === 'mcq') {
    return Boolean(session.mcqAnswers[question.id]);
  }
  if (question.type === 'true_false') {
    const ans = session.trueFalseAnswers[question.id];
    if (!ans) return false;
    return question.statements.some((s) => typeof ans[s.id] === 'boolean');
  }
  const val = session.shortAnswers[question.id];
  return Boolean(val && val.trim().length > 0);
}

/**
 * Grades an exam session according to THPT 2025 rules (with optional per-exam / per-question overrides):
 * - MCQ: default 0.25 pts
 * - True/False: 4 statements graded against active variant (`original` or `flipped`),
 *   step-ladder 1->0.1, 2->0.25, 3->0.5, 4->1.0 (scaled if custom `question.points` differs from step 4)
 * - Short Answer: default 0.5 pts, smart decimal/whitespace matching
 */
export function gradeExamSession(exam: AzonamExam, session: ActiveExamSession): ExamGradeSummary {
  const scoring = exam.scoring;
  const defaultMcqPts = scoring?.mcqPointsEach ?? DEFAULT_MCQ_POINTS;
  const defaultShortPts = scoring?.shortAnswerPointsEach ?? DEFAULT_SHORT_ANSWER_POINTS;
  const tfSteps = scoring?.trueFalseStepPoints ?? DEFAULT_TF_STEPS;

  let rawEarned = 0;
  let rawMax = 0;
  let correctQuestionCount = 0;
  let answeredQuestionCount = 0;
  let flippedStatementsCount = 0;
  const details: Record<string, QuestionGradeDetail> = {};

  for (const q of exam.questions) {
    if (q.type === 'mcq') {
      const maxPoints = q.points ?? defaultMcqPts;
      const userAns = session.mcqAnswers[q.id];
      const isAnswered = Boolean(userAns);
      const isCorrect = userAns === q.correctOptionId;
      const earnedPoints = isCorrect ? maxPoints : 0;

      rawMax += maxPoints;
      rawEarned += earnedPoints;
      if (isAnswered) answeredQuestionCount += 1;
      if (isCorrect) correctQuestionCount += 1;

      details[q.id] = {
        questionId: q.id,
        type: 'mcq',
        earnedPoints,
        maxPoints,
        isFullyCorrect: isCorrect,
        isAnswered,
      };
    } else if (q.type === 'true_false') {
      const baseMax = tfSteps['4'];
      const maxPoints = q.points ?? baseMax;
      const scaleFactor = baseMax > 0 ? maxPoints / baseMax : 1;

      const qAns = session.trueFalseAnswers[q.id] ?? {};
      let correctCount = 0;
      let anyAnswered = false;

      const statementResults = {} as NonNullable<QuestionGradeDetail['statementResults']>;

      for (const stmt of q.statements) {
        const active = getActiveStatementVariant(stmt, session, q.id);
        if (active.usedFlipped) flippedStatementsCount += 1;

        const userVal = qAns[stmt.id];
        if (typeof userVal === 'boolean') anyAnswered = true;
        const stmtCorrect = userVal === active.isTrue;
        if (stmtCorrect) correctCount += 1;

        statementResults[stmt.id] = {
          usedFlipped: active.usedFlipped,
          expectedIsTrue: active.isTrue,
          userAnswer: userVal,
          isCorrect: stmtCorrect,
        };
      }

      let rawStepPts = 0;
      if (correctCount === 1) rawStepPts = tfSteps['1'];
      else if (correctCount === 2) rawStepPts = tfSteps['2'];
      else if (correctCount === 3) rawStepPts = tfSteps['3'];
      else if (correctCount === 4) rawStepPts = tfSteps['4'];

      const earnedPoints = Math.round(rawStepPts * scaleFactor * 1000) / 1000;
      const isFullyCorrect = correctCount === 4;

      rawMax += maxPoints;
      rawEarned += earnedPoints;
      if (anyAnswered) answeredQuestionCount += 1;
      if (isFullyCorrect) correctQuestionCount += 1;

      details[q.id] = {
        questionId: q.id,
        type: 'true_false',
        earnedPoints,
        maxPoints,
        isFullyCorrect,
        isAnswered: anyAnswered,
        trueFalseCorrectCount: correctCount,
        statementResults,
      };
    } else {
      const maxPoints = q.points ?? defaultShortPts;
      const userVal = session.shortAnswers[q.id];
      const isAnswered = Boolean(userVal && userVal.trim().length > 0);
      const isCorrect = isShortAnswerMatch(userVal, q.acceptedAnswers);
      const earnedPoints = isCorrect ? maxPoints : 0;

      rawMax += maxPoints;
      rawEarned += earnedPoints;
      if (isAnswered) answeredQuestionCount += 1;
      if (isCorrect) correctQuestionCount += 1;

      details[q.id] = {
        questionId: q.id,
        type: 'short_answer',
        earnedPoints,
        maxPoints,
        isFullyCorrect: isCorrect,
        isAnswered,
      };
    }
  }

  const roundedEarned = Math.round(rawEarned * 100) / 100;
  const roundedMax = Math.round(rawMax * 100) / 100;
  const scaledTen = roundedMax > 0 ? Math.round((rawEarned / rawMax) * 10 * 100) / 100 : 0;

  return {
    rawEarned: roundedEarned,
    rawMax: roundedMax,
    scaledTen,
    correctQuestionCount,
    totalQuestionCount: exam.questions.length,
    answeredQuestionCount,
    flippedStatementsCount,
    details,
  };
}
