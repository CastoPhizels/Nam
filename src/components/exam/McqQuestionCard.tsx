import React from 'react';
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { MathText } from '../common/MathText';
import type {
  ActiveExamSession,
  McqQuestion,
  OptionId,
  QuestionGradeDetail,
} from '../../types/exam';

const VISUAL_LABELS: OptionId[] = ['A', 'B', 'C', 'D'];

interface McqQuestionCardProps {
  index: number;
  question: McqQuestion;
  session: ActiveExamSession;
  isActive: boolean;
  gradeDetail?: QuestionGradeDetail;
  onFocus: () => void;
  onSelectOption: (originalOptionId: OptionId) => void;
  onPracticeCheck: () => void;
}

export const McqQuestionCard: React.FC<McqQuestionCardProps> = ({
  index,
  question,
  session,
  isActive,
  gradeDetail,
  onFocus,
  onSelectOption,
  onPracticeCheck,
}) => {
  const isSubmitted = Boolean(session.submittedAt);
  const isPracticeRevealed =
    session.config.mode === 'practice' && Boolean(session.practiceChecked[question.id]);
  const showExplanation = isSubmitted || isPracticeRevealed;

  const optionOrder = session.optionOrders[question.id] ?? ['A', 'B', 'C', 'D'];
  const selectedOriginalId = session.mcqAnswers[question.id];
  const isLocked = isSubmitted;

  const orderedOptions = optionOrder
    .map((origId) => question.options.find((o) => o.id === origId))
    .filter((o): o is NonNullable<typeof o> => Boolean(o));

  const correctVisualIndex = orderedOptions.findIndex((o) => o.id === question.correctOptionId);
  const correctVisualLetter =
    correctVisualIndex >= 0 ? VISUAL_LABELS[correctVisualIndex] : question.correctOptionId;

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
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Trắc nghiệm ABCD
          </span>
          {isActive && !isLocked ? (
            <span className="hidden rounded-md bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-400 sm:inline dark:bg-slate-800/80 dark:text-slate-400">
              Phím tắt 1–4
            </span>
          ) : null}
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

      {/* Options Grid */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {orderedOptions.map((opt, idx) => {
          const visualLabel = VISUAL_LABELS[idx] ?? opt.id;
          const isSelected = selectedOriginalId === opt.id;
          const isCorrectOption = opt.id === question.correctOptionId;

          let cardClasses =
            'border-slate-200 bg-slate-50/50 hover:border-teal-400 hover:bg-teal-50/30 text-slate-800 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:bg-teal-950/30';
          let badgeClasses =
            'bg-white text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700';

          if (showExplanation) {
            if (isCorrectOption) {
              cardClasses =
                'border-emerald-500 bg-emerald-50/80 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100';
              badgeClasses = 'bg-emerald-600 text-white border-emerald-600';
            } else if (isSelected && !isCorrectOption) {
              cardClasses =
                'border-rose-400 bg-rose-50/80 text-rose-950 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-100';
              badgeClasses = 'bg-rose-600 text-white border-rose-600';
            } else {
              cardClasses =
                'border-slate-200 bg-slate-50/30 text-slate-500 opacity-80 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400';
            }
          } else if (isSelected) {
            cardClasses =
              'border-teal-600 bg-teal-50/80 text-teal-950 ring-1 ring-teal-600 dark:bg-teal-950/50 dark:text-teal-100';
            badgeClasses = 'bg-teal-600 text-white border-teal-600';
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={isLocked}
              onClick={() => onSelectOption(opt.id)}
              className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none disabled:cursor-default ${cardClasses}`}
            >
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${badgeClasses}`}
              >
                {visualLabel}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <MathText text={opt.text} />
                {opt.image ? (
                  <img
                    src={opt.image}
                    alt={`Phương án ${visualLabel}`}
                    loading="lazy"
                    className="mt-2 max-h-36 rounded-lg object-contain"
                  />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      {/* Practice Instant Check Trigger */}
      {session.config.mode === 'practice' && !isSubmitted && selectedOriginalId && !isPracticeRevealed ? (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onPracticeCheck}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-800"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Kiểm tra đáp án & Xem giải</span>
          </button>
        </div>
      ) : null}

      {/* Explanation Panel */}
      {showExplanation ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800 sm:text-sm dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200">
          <div className="flex items-center gap-2 font-bold text-teal-800 dark:text-teal-300">
            <span>Đáp án đúng: Phương án {correctVisualLetter}</span>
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
