export type OptionId = 'A' | 'B' | 'C' | 'D';
export type StatementId = 'a' | 'b' | 'c' | 'd';
export type QuestionType = 'mcq' | 'true_false' | 'short_answer';
export type ExamCategory = 'comprehensive' | 'topic';
export type ThemeMode = 'light' | 'dark';
export type CatalogViewMode = 'list' | 'grid';

export interface TrueFalseStepPoints {
  '1': number;
  '2': number;
  '3': number;
  '4': number;
}

export interface ScoringConfig {
  mcqPointsEach?: number;
  shortAnswerPointsEach?: number;
  trueFalseStepPoints?: TrueFalseStepPoints;
  normalizeToTen?: boolean;
}

export interface McqOption {
  id: OptionId;
  text: string;
  image?: string | null;
}

export interface McqQuestion {
  id: string;
  type: 'mcq';
  prompt: string;
  image?: string | null;
  points?: number;
  options: McqOption[];
  correctOptionId: OptionId;
  explanation: string;
}

export interface TrueFalseOriginal {
  text: string;
  isTrue: boolean;
}

export interface TrueFalseFlipped {
  text: string;
  isTrue: boolean;
  highlight: string;
  correction: string;
}

export interface TrueFalseStatement {
  id: StatementId;
  original: TrueFalseOriginal;
  flipped: TrueFalseFlipped | null;
  explanation: string;
}

export interface TrueFalseQuestion {
  id: string;
  type: 'true_false';
  prompt: string;
  image?: string | null;
  points?: number;
  statements: TrueFalseStatement[];
}

export interface ShortAnswerQuestion {
  id: string;
  type: 'short_answer';
  prompt: string;
  image?: string | null;
  points?: number;
  acceptedAnswers: string[];
  unit?: string | null;
  explanation: string;
}

export type ExamQuestion = McqQuestion | TrueFalseQuestion | ShortAnswerQuestion;

export interface AzonamExam {
  schemaVersion?: string;
  id: string;
  title: string;
  subject: string;
  timeLimitMinutes: number;
  author?: string;
  description?: string;
  category?: ExamCategory;
  groupName?: string;
  scoring?: ScoringConfig;
  questions: ExamQuestion[];
}

export type ExamSourceType = 'cloud' | 'local' | 'imported';

export interface ExamCatalogItem {
  id: string;
  source: ExamSourceType;
  shortCode: string;
  title: string;
  subject: string;
  authorName: string;
  timeLimitMinutes: number;
  isLocked: boolean;
  questionCount: number;
  createdAt: string;
  category?: ExamCategory;
  groupName?: string;
  localFile?: string;
}

export type ExamMode = 'practice' | 'real';
export type LayoutViewMode = 'scroll' | 'single';
export type DevicePreviewMode = 'desktop' | 'mobile';

export interface ExamSessionConfig {
  mode: ExamMode;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  antiRoteFlip: boolean;
}

export interface ActiveExamSession {
  sessionVersion: '1.0';
  examId: string;
  shortCode?: string;
  config: ExamSessionConfig;
  questionOrder: string[];
  optionOrders: Record<string, OptionId[]>;
  /** questionId -> statementId ('a'|'b'|'c'|'d') -> true when using flipped variant */
  flippedMap: Record<string, Record<StatementId, boolean>>;
  mcqAnswers: Record<string, OptionId | undefined>;
  trueFalseAnswers: Record<string, Partial<Record<StatementId, boolean>>>;
  shortAnswers: Record<string, string>;
  /** Questions already confirmed in practice mode */
  practiceChecked: Record<string, boolean>;
  startedAt: number;
  endsAt: number | null;
  submittedAt: number | null;
}

export interface QuestionGradeDetail {
  questionId: string;
  type: QuestionType;
  earnedPoints: number;
  maxPoints: number;
  isFullyCorrect: boolean;
  isAnswered: boolean;
  trueFalseCorrectCount?: number;
  statementResults?: Record<StatementId, {
    usedFlipped: boolean;
    expectedIsTrue: boolean;
    userAnswer?: boolean;
    isCorrect: boolean;
  }>;
}

export interface ExamGradeSummary {
  rawEarned: number;
  rawMax: number;
  scaledTen: number;
  correctQuestionCount: number;
  totalQuestionCount: number;
  answeredQuestionCount: number;
  flippedStatementsCount: number;
  details: Record<string, QuestionGradeDetail>;
}
