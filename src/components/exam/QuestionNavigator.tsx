import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { hasAnyProgressInQuestion, isQuestionAnswered } from '../../lib/examEngine';
import type {
  ActiveExamSession,
  ExamGradeSummary,
  ExamQuestion,
} from '../../types/exam';

interface QuestionNavigatorProps {
  orderedQuestions: ExamQuestion[];
  session: ActiveExamSession;
  activeIndex: number;
  gradeSummary: ExamGradeSummary | null;
  onJumpToQuestion: (index: number) => void;
  isMobileDrawerOpen?: boolean;
  onCloseMobileDrawer?: () => void;
}

export const QuestionNavigator: React.FC<QuestionNavigatorProps> = ({
  orderedQuestions,
  session,
  activeIndex,
  gradeSummary,
  onJumpToQuestion,
  isMobileDrawerOpen = false,
  onCloseMobileDrawer,
}) => {
  const isSubmitted = Boolean(session.submittedAt);

  const renderContent = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          Bảng điều hướng ({orderedQuestions.length} câu)
        </h2>
        {onCloseMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            aria-label="Đóng bảng câu hỏi"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Question Buttons Grid */}
      <div className="grid grid-cols-5 gap-2">
        {orderedQuestions.map((q, idx) => {
          const isCurrent = idx === activeIndex;
          const fullAnswered = isQuestionAnswered(q, session);
          const partialAnswered = !fullAnswered && hasAnyProgressInQuestion(q, session);
          const detail = gradeSummary?.details[q.id];

          let btnClass =
            'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400';

          if (isSubmitted && detail) {
            if (detail.isFullyCorrect) {
              btnClass = 'border-emerald-500 bg-emerald-500 text-white';
            } else if (detail.earnedPoints > 0) {
              btnClass = 'border-amber-400 bg-amber-100 text-amber-900';
            } else {
              btnClass = 'border-rose-400 bg-rose-500 text-white';
            }
          } else if (fullAnswered) {
            btnClass = 'border-teal-600 bg-teal-600 text-white';
          } else if (partialAnswered) {
            btnClass = 'border-amber-400 bg-amber-50 text-amber-900';
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                onJumpToQuestion(idx);
                onCloseMobileDrawer?.();
              }}
              className={`flex h-10 cursor-pointer items-center justify-center rounded-xl border text-xs font-bold transition-all ${btnClass} ${
                isCurrent ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-teal-400 dark:ring-offset-[#111827]' : ''
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
        {!isSubmitted ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-teal-600" />
              <span>Đã hoàn thành</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-amber-400 bg-amber-50" />
              <span>Làm một phần</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800" />
              <span>Chưa trả lời</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border-2 border-slate-900 bg-white dark:border-teal-400 dark:bg-slate-900" />
              <span>Câu đang chọn</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-emerald-500" />
              <span>Đúng trọn vẹn</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-amber-400 bg-amber-100" />
              <span>Đúng một phần</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-rose-500" />
              <span>Sai / Bỏ trống</span>
            </div>
          </>
        )}
      </div>

      {/* Keyboard Shortcuts Guide */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
        <div className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
          <Keyboard className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
          <span>Phím tắt thao tác nhanh</span>
        </div>
        <ul className="space-y-1">
          <li>
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">
              1
            </kbd>
            –
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">
              4
            </kbd>{' '}
            : Chọn nhanh đáp án A – D
          </li>
          <li>
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">
              ←
            </kbd>{' '}
            /{' '}
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">
              →
            </kbd>{' '}
            : Chuyển câu trước / sau
          </li>
          <li>
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800">
              Enter
            </kbd>{' '}
            : Kiểm tra đáp án / Câu kế tiếp
          </li>
        </ul>
      </div>
    </div>
  );

  if (onCloseMobileDrawer) {
    if (!isMobileDrawerOpen) return null;
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onCloseMobileDrawer();
        }}
      >
        <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
          {renderContent()}
        </div>
      </div>
    );
  }

  return (
    <aside className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
      {renderContent()}
    </aside>
  );
};
