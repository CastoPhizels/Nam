import React from 'react';
import { ArrowRightLeft, CheckCircle2, HelpCircle, Sparkles, XCircle } from 'lucide-react';
import { MathText } from '../common/MathText';
import { getActiveStatementVariant } from '../../lib/examEngine';
import type {
  ActiveExamSession,
  QuestionGradeDetail,
  StatementId,
  TrueFalseQuestion,
} from '../../types/exam';

interface TrueFalseQuestionCardProps {
  index: number;
  question: TrueFalseQuestion;
  session: ActiveExamSession;
  isActive: boolean;
  gradeDetail?: QuestionGradeDetail;
  onFocus: () => void;
  onSelectStatement: (statementId: StatementId, value: boolean) => void;
  onPracticeCheck: () => void;
}

export const TrueFalseQuestionCard: React.FC<TrueFalseQuestionCardProps> = ({
  index,
  question,
  session,
  isActive,
  gradeDetail,
  onFocus,
  onSelectStatement,
  onPracticeCheck,
}) => {
  const isSubmitted = Boolean(session.submittedAt);
  const isPracticeRevealed =
    session.config.mode === 'practice' && Boolean(session.practiceChecked[question.id]);
  const showExplanation = isSubmitted || isPracticeRevealed;
  const isLocked = isSubmitted;

  const qAnswers = session.trueFalseAnswers[question.id] ?? {};
  const hasAnySelection = question.statements.some((s) => typeof qAnswers[s.id] === 'boolean');

  return (
    <section
      id={`question-${question.id}`}
      onClick={onFocus}
      className={`rounded-2xl border bg-white p-5 transition-all sm:p-6 ${
        isActive
          ? 'border-teal-500 ring-2 ring-teal-500/15'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Question Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 items-center rounded-lg bg-teal-600 px-2.5 text-xs font-bold text-white">
            Câu {index + 1}
          </span>
          <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
            Đúng / Sai (4 ý a, b, c, d)
          </span>
        </div>

        {showExplanation && gradeDetail ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
              gradeDetail.isFullyCorrect
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : (gradeDetail.earnedPoints ?? 0) > 0
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
            }`}
          >
            <span>
              Đúng {gradeDetail.trueFalseCorrectCount ?? 0}/4 ý · +{gradeDetail.earnedPoints}/
              {gradeDetail.maxPoints}đ
            </span>
          </span>
        ) : (
          <span className="text-xs font-medium text-slate-400">
            Bậc thang: 0.1 / 0.25 / 0.5 / 1.0đ
          </span>
        )}
      </div>

      {/* Stem Prompt */}
      <div className="mt-3.5 text-sm leading-relaxed text-slate-900 sm:text-base">
        <MathText text={question.prompt} />
      </div>

      {question.image ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
          <img
            src={question.image}
            alt={`Hình minh họa câu ${index + 1}`}
            loading="lazy"
            className="mx-auto max-h-72 object-contain"
          />
        </div>
      ) : null}

      {/* 4 Statements List */}
      <div className="mt-4 space-y-3">
        {question.statements.map((stmt) => {
          const active = getActiveStatementVariant(stmt, session, question.id);
          const userVal = qAnswers[stmt.id];
          const isCorrect = userVal === active.isTrue;

          let rowBorder = 'border-slate-200 bg-slate-50/50';
          if (showExplanation) {
            rowBorder = isCorrect
              ? 'border-emerald-300 bg-emerald-50/40'
              : 'border-rose-300 bg-rose-50/40';
          } else if (typeof userVal === 'boolean') {
            rowBorder = 'border-teal-300 bg-teal-50/30';
          }

          return (
            <div
              key={stmt.id}
              className={`rounded-xl border p-3.5 transition-colors sm:p-4 ${rowBorder}`}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                {/* Statement Text */}
                <div className="min-w-0 flex-1 text-sm leading-relaxed text-slate-900">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 font-mono text-xs font-bold text-white">
                      {stmt.id})
                    </span>
                    {showExplanation && active.usedFlipped ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-300">
                        <Sparkles className="h-3 w-3 text-amber-700" />
                        Đã đảo từ khóa
                      </span>
                    ) : null}
                    {showExplanation ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isCorrect
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        <span>
                          Mệnh đề này: {active.isTrue ? 'ĐÚNG' : 'SAI'}
                        </span>
                      </span>
                    ) : null}
                  </div>

                  {/* Highlight keyword ONLY after reveal so we never leak clues during exam! */}
                  <div className="mt-1.5">
                    <MathText
                      text={active.text}
                      highlight={showExplanation ? active.highlight : null}
                      correction={showExplanation ? active.correction : null}
                    />
                  </div>
                </div>

                {/* True / False Toggle Buttons */}
                <div
                  className="flex shrink-0 items-center gap-2 self-end sm:self-start"
                  role="group"
                  aria-label={`Chọn Đúng hoặc Sai cho ý ${stmt.id}`}
                >
                  <button
                    type="button"
                    disabled={isLocked}
                    aria-pressed={userVal === true}
                    onClick={() => onSelectStatement(stmt.id, true)}
                    className={`min-h-[40px] min-w-[68px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-all focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none disabled:cursor-default ${
                      userVal === true
                        ? showExplanation
                          ? active.isTrue
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-rose-600 bg-rose-600 text-white'
                          : 'border-teal-600 bg-teal-600 text-white shadow-xs'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700'
                    }`}
                  >
                    Đúng
                  </button>
                  <button
                    type="button"
                    disabled={isLocked}
                    aria-pressed={userVal === false}
                    onClick={() => onSelectStatement(stmt.id, false)}
                    className={`min-h-[40px] min-w-[68px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-all focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none disabled:cursor-default ${
                      userVal === false
                        ? showExplanation
                          ? !active.isTrue
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-800 bg-slate-800 text-white shadow-xs'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sai
                  </button>
                </div>
              </div>

              {/* Smart Explanation & Anti-Rote Keyword Diff */}
              {showExplanation ? (
                <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-2.5 text-xs leading-relaxed text-slate-700">
                  {active.usedFlipped && active.highlight && active.correction ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/90 px-3 py-2 text-amber-950">
                      <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>
                        Cụm từ đã đảo:{' '}
                        <strong className="rounded bg-amber-200/80 px-1.5 py-0.5 font-bold underline decoration-amber-700">
                          {active.highlight}
                        </strong>{' '}
                        → Đối chiếu chuẩn:{' '}
                        <strong className="font-bold text-emerald-800">{active.correction}</strong>
                      </span>
                    </div>
                  ) : null}

                  {stmt.explanation ? (
                    <div>
                      <span className="font-bold text-slate-900">Giải thích: </span>
                      <MathText text={stmt.explanation} />
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Practice Instant Check Trigger */}
      {session.config.mode === 'practice' && !isSubmitted && hasAnySelection && !isPracticeRevealed ? (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onPracticeCheck}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-800"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Kiểm tra 4 ý & Xem giải thích</span>
          </button>
        </div>
      ) : null}
    </section>
  );
};
