import React from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { MathText } from '../common/MathText';
import type {
  ActiveExamSession,
  QuestionGradeDetail,
  ShortAnswerQuestion,
} from '../../types/exam';

interface ShortAnswerCardProps {
  index: number;
  question: ShortAnswerQuestion;
  session: ActiveExamSession;
  isActive: boolean;
  gradeDetail?: QuestionGradeDetail;
  onFocus: () => void;
  onChangeAnswer: (value: string) => void;
  onPracticeCheck: () => void;
}

export const ShortAnswerCard: React.FC<ShortAnswerCardProps> = ({
  index,
  question,
  session,
  isActive,
  gradeDetail,
  onFocus,
  onChangeAnswer,
  onPracticeCheck,
}) => {
  const isSubmitted = Boolean(session.submittedAt);
  const isPracticeRevealed =
    session.config.mode === 'practice' && Boolean(session.practiceChecked[question.id]);
  const showExplanation = isSubmitted || isPracticeRevealed;
  const isLocked = isSubmitted;

  const currentVal = session.shortAnswers[question.id] ?? '';

  return (
    <section
      id={`question-${question.id}`}
      onClick={onFocus}
      className={`rounded-2xl border bg-white p-5 transition-all sm:p-6 dark:bg-[#111827] ${
        isActive
          ? 'border-teal-500 ring-2 ring-teal-500/15'
          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
      }`}
    >
      {/* Question Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 items-center rounded-lg bg-teal-600 px-2.5 text-xs font-bold text-white">
            Câu {index + 1}
          </span>
          <span className="rounded-md bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200/70 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30">
            Trả lời ngắn
          </span>
        </div>

        {showExplanation && gradeDetail ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
              gradeDetail.isFullyCorrect
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
            }`}
          >
            {gradeDetail.isFullyCorrect ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            <span>
              {gradeDetail.earnedPoints}/{gradeDetail.maxPoints}đ
            </span>
          </span>
        ) : null}
      </div>

      {/* Prompt */}
      <div className="mt-3.5 text-sm leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">
        <MathText text={question.prompt} />
      </div>

      {question.image ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-900">
          <img
            src={question.image}
            alt={`Hình minh họa câu ${index + 1}`}
            loading="lazy"
            className="mx-auto max-h-72 object-contain"
          />
        </div>
      ) : null}

      {/* Answer Input */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <input
            type="text"
            disabled={isLocked}
            value={currentVal}
            onChange={(e) => onChangeAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                session.config.mode === 'practice' &&
                currentVal.trim() &&
                !isPracticeRevealed
              ) {
                e.preventDefault();
                onPracticeCheck();
              }
            }}
            placeholder="Nhập đáp số (VD: 2,5 hoặc 2.5)..."
            aria-label={`Nhập đáp án cho câu ${index + 1}`}
            className={`h-11 w-full rounded-xl border px-3.5 font-mono text-sm font-semibold transition-colors focus:ring-2 focus:outline-none ${
              showExplanation && gradeDetail
                ? gradeDetail.isFullyCorrect
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900 focus:ring-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-100'
                  : 'border-rose-400 bg-rose-50 text-rose-900 focus:ring-rose-500/20 dark:bg-rose-950/40 dark:text-rose-100'
                : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
          />
        </div>
        {question.unit ? (
          <span className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Đơn vị: {question.unit}
          </span>
        ) : null}

        {session.config.mode === 'practice' && !isSubmitted && currentVal.trim() && !isPracticeRevealed ? (
          <button
            type="button"
            onClick={onPracticeCheck}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Kiểm tra đáp số</span>
          </button>
        ) : null}
      </div>

      {/* Explanation Panel */}
      {showExplanation ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800 sm:text-sm dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200">
          <div className="flex flex-wrap items-center gap-2 font-bold text-teal-800 dark:text-teal-300">
            <span>Đáp án chuẩn:</span>
            <span className="rounded bg-teal-100 px-2 py-0.5 font-mono text-teal-950 dark:bg-teal-500/20 dark:text-teal-200">
              {question.acceptedAnswers[0]}
              {question.unit ? ` ${question.unit}` : ''}
            </span>
            {question.acceptedAnswers.length > 1 ? (
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                (Chấp nhận: {question.acceptedAnswers.join(' | ')})
              </span>
            ) : null}
          </div>
          {question.explanation ? (
            <div className="mt-1.5 text-slate-700 dark:text-slate-300">
              <MathText text={question.explanation} />
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
};
