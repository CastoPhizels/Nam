import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { ExamTopBar } from '../components/exam/ExamTopBar';
import { McqQuestionCard } from '../components/exam/McqQuestionCard';
import { TrueFalseQuestionCard } from '../components/exam/TrueFalseQuestionCard';
import { ShortAnswerCard } from '../components/exam/ShortAnswerCard';
import { QuestionNavigator } from '../components/exam/QuestionNavigator';
import { ExamResultPanel } from '../components/exam/ExamResultPanel';
import { Modal } from '../components/common/Modal';
import {
  gradeExamSession,
  hasAnyProgressInQuestion,
  isQuestionAnswered,
} from '../lib/examEngine';
import { saveExamSession } from '../lib/storage';
import type {
  ActiveExamSession,
  AzonamExam,
  DevicePreviewMode,
  ExamQuestion,
  LayoutViewMode,
  OptionId,
  StatementId,
  ThemeMode,
} from '../types/exam';

interface ExamRoomPageProps {
  exam: AzonamExam;
  initialSession: ActiveExamSession;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackHome: () => void;
  onRequestRetake: () => void;
}

export const ExamRoomPage: React.FC<ExamRoomPageProps> = ({
  exam,
  initialSession,
  theme,
  onToggleTheme,
  onBackHome,
  onRequestRetake,
}) => {
  const [session, setSession] = useState<ActiveExamSession>(initialSession);
  const [activeIndex, setActiveIndex] = useState(0);
  const [layoutMode, setLayoutMode] = useState<LayoutViewMode>('scroll');
  const [deviceMode, setDeviceMode] = useState<DevicePreviewMode>('desktop');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Sync if parent passes a brand-new session (e.g., on Retake)
  useEffect(() => {
    setSession(initialSession);
    setActiveIndex(0);
  }, [initialSession]);

  // Persist every session update to localStorage
  useEffect(() => {
    saveExamSession(session);
  }, [session]);

  const questionMap = useMemo(() => {
    const map = new Map<string, ExamQuestion>();
    for (const q of exam.questions) {
      map.set(q.id, q);
    }
    return map;
  }, [exam.questions]);

  const orderedQuestions = useMemo(() => {
    const list: ExamQuestion[] = [];
    for (const id of session.questionOrder) {
      const q = questionMap.get(id);
      if (q) list.push(q);
    }
    // Fallback if any new question wasn't in questionOrder
    for (const q of exam.questions) {
      if (!list.some((item) => item.id === q.id)) list.push(q);
    }
    return list;
  }, [exam.questions, questionMap, session.questionOrder]);

  const isSubmitted = Boolean(session.submittedAt);

  const remainingSeconds = useMemo(() => {
    if (session.config.mode !== 'real' || !session.endsAt) return null;
    if (session.submittedAt) {
      return Math.max(0, Math.ceil((session.endsAt - session.submittedAt) / 1000));
    }
    return Math.max(0, Math.ceil((session.endsAt - nowMs) / 1000));
  }, [nowMs, session.config.mode, session.endsAt, session.submittedAt]);

  const handleFinalizeSubmit = useCallback(() => {
    setConfirmSubmitOpen(false);
    setSession((prev) => {
      if (prev.submittedAt) return prev;
      return {
        ...prev,
        submittedAt: Date.now(),
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Countdown tick & auto-submit when timer expires
  useEffect(() => {
    if (session.config.mode !== 'real' || !session.endsAt || isSubmitted) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (session.endsAt && current >= session.endsAt) {
        handleFinalizeSubmit();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [handleFinalizeSubmit, isSubmitted, session.config.mode, session.endsAt]);

  const gradeSummary = useMemo(() => {
    // Compute live so Practice mode checked questions & submitted exams both have exact details
    return gradeExamSession(exam, session);
  }, [exam, session]);

  const answeredCount = useMemo(
    () => orderedQuestions.filter((q) => isQuestionAnswered(q, session)).length,
    [orderedQuestions, session]
  );

  const jumpToQuestion = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(orderedQuestions.length - 1, idx));
      setActiveIndex(clamped);
      if (layoutMode === 'scroll') {
        const targetQ = orderedQuestions[clamped];
        if (targetQ) {
          const el = document.getElementById(`question-${targetQ.id}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    },
    [layoutMode, orderedQuestions]
  );

  const handleSelectMcq = useCallback((questionId: string, originalOptionId: OptionId) => {
    setSession((prev) => {
      if (prev.submittedAt) return prev;
      return {
        ...prev,
        mcqAnswers: {
          ...prev.mcqAnswers,
          [questionId]: originalOptionId,
        },
      };
    });
  }, []);

  const handleSelectStatement = useCallback(
    (questionId: string, statementId: StatementId, value: boolean) => {
      setSession((prev) => {
        if (prev.submittedAt) return prev;
        return {
          ...prev,
          trueFalseAnswers: {
            ...prev.trueFalseAnswers,
            [questionId]: {
              ...(prev.trueFalseAnswers[questionId] ?? {}),
              [statementId]: value,
            },
          },
        };
      });
    },
    []
  );

  const handleShortAnswerChange = useCallback((questionId: string, value: string) => {
    setSession((prev) => {
      if (prev.submittedAt) return prev;
      return {
        ...prev,
        shortAnswers: {
          ...prev.shortAnswers,
          [questionId]: value,
        },
      };
    });
  }, []);

  const handlePracticeCheck = useCallback((questionId: string) => {
    setSession((prev) => ({
      ...prev,
      practiceChecked: {
        ...prev.practiceChecked,
        [questionId]: true,
      },
    }));
  }, []);

  // Global Keyboard Shortcuts (`1-4` select A-D, Arrow keys navigate, `Enter` confirm/advance)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (confirmSubmitOpen || mobileNavOpen) return;

      const activeQ = orderedQuestions[activeIndex];
      if (!activeQ) return;

      if (!isSubmitted && ['1', '2', '3', '4'].includes(e.key) && activeQ.type === 'mcq') {
        e.preventDefault();
        const slotIdx = Number(e.key) - 1;
        const order = session.optionOrders[activeQ.id] ?? ['A', 'B', 'C', 'D'];
        const chosenOriginalId = order[slotIdx];
        if (chosenOriginalId) {
          handleSelectMcq(activeQ.id, chosenOriginalId);
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        jumpToQuestion(activeIndex - 1);
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        jumpToQuestion(activeIndex + 1);
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        if (
          !isSubmitted &&
          session.config.mode === 'practice' &&
          hasAnyProgressInQuestion(activeQ, session) &&
          !session.practiceChecked[activeQ.id]
        ) {
          handlePracticeCheck(activeQ.id);
        } else if (activeIndex < orderedQuestions.length - 1) {
          jumpToQuestion(activeIndex + 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeIndex,
    confirmSubmitOpen,
    handlePracticeCheck,
    handleSelectMcq,
    isSubmitted,
    jumpToQuestion,
    mobileNavOpen,
    orderedQuestions,
    session,
  ]);

  const renderQuestionCard = (q: ExamQuestion, idx: number) => {
    const isActive = idx === activeIndex;
    const detail = gradeSummary.details[q.id];

    if (q.type === 'mcq') {
      return (
        <McqQuestionCard
          key={q.id}
          index={idx}
          question={q}
          session={session}
          isActive={isActive}
          gradeDetail={detail}
          onFocus={() => setActiveIndex(idx)}
          onSelectOption={(optId) => {
            setActiveIndex(idx);
            handleSelectMcq(q.id, optId);
          }}
          onPracticeCheck={() => handlePracticeCheck(q.id)}
        />
      );
    }

    if (q.type === 'true_false') {
      return (
        <TrueFalseQuestionCard
          key={q.id}
          index={idx}
          question={q}
          session={session}
          isActive={isActive}
          gradeDetail={detail}
          onFocus={() => setActiveIndex(idx)}
          onSelectStatement={(stmtId, val) => {
            setActiveIndex(idx);
            handleSelectStatement(q.id, stmtId, val);
          }}
          onPracticeCheck={() => handlePracticeCheck(q.id)}
        />
      );
    }

    return (
      <ShortAnswerCard
        key={q.id}
        index={idx}
        question={q}
        session={session}
        isActive={isActive}
        gradeDetail={detail}
        onFocus={() => setActiveIndex(idx)}
        onChangeAnswer={(val) => {
          setActiveIndex(idx);
          handleShortAnswerChange(q.id, val);
        }}
        onPracticeCheck={() => handlePracticeCheck(q.id)}
      />
    );
  };

  const unansweredCount = orderedQuestions.length - answeredCount;

  return (
    <div className="min-h-screen bg-[#F2F6F5] dark:bg-[#090E17]">
      <ExamTopBar
        exam={exam}
        session={session}
        theme={theme}
        onToggleTheme={onToggleTheme}
        remainingSeconds={remainingSeconds}
        layoutMode={layoutMode}
        onLayoutModeChange={setLayoutMode}
        deviceMode={deviceMode}
        onDeviceModeChange={setDeviceMode}
        answeredCount={answeredCount}
        onBackHome={onBackHome}
        onSubmitExam={() => setConfirmSubmitOpen(true)}
        onRetakeExam={onRequestRetake}
        onOpenMobileNav={() => setMobileNavOpen(true)}
      />

      {/* Main Container: switches cleanly between Desktop full grid and simulated Mobile viewport */}
      <main
        className={
          deviceMode === 'mobile'
            ? 'mx-auto my-4 max-w-[420px] rounded-3xl border border-slate-300 bg-slate-100/70 p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900/70'
            : 'mx-auto max-w-7xl px-4 py-6'
        }
      >
        <div
          className={
            deviceMode === 'mobile'
              ? 'space-y-4'
              : 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_300px]'
          }
        >
          {/* Left Column: Result Panel + Question Cards */}
          <div className="min-w-0 space-y-5">
            {isSubmitted ? (
              <ExamResultPanel
                summary={gradeSummary}
                session={session}
                onRetake={onRequestRetake}
              />
            ) : null}

            {layoutMode === 'scroll' ? (
              <div className="space-y-4">
                {orderedQuestions.map((q, idx) => renderQuestionCard(q, idx))}
              </div>
            ) : (
              <div className="space-y-4">
                {orderedQuestions[activeIndex]
                  ? renderQuestionCard(orderedQuestions[activeIndex], activeIndex)
                  : null}

                {/* Single-question Prev / Next Navigation Footer */}
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => jumpToQuestion(activeIndex - 1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Câu trước</span>
                  </button>

                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Câu {activeIndex + 1} / {orderedQuestions.length}
                  </span>

                  {activeIndex < orderedQuestions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => jumpToQuestion(activeIndex + 1)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                    >
                      <span>Câu tiếp theo</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : !isSubmitted ? (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-teal-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Nộp bài</span>
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Desktop Sticky Navigator */}
          {deviceMode === 'desktop' ? (
            <div className="hidden lg:block">
              <QuestionNavigator
                orderedQuestions={orderedQuestions}
                session={session}
                activeIndex={activeIndex}
                gradeSummary={isSubmitted ? gradeSummary : null}
                onJumpToQuestion={jumpToQuestion}
              />
            </div>
          ) : null}
        </div>
      </main>

      {/* Mobile Bottom Sheet Question Navigator */}
      <QuestionNavigator
        orderedQuestions={orderedQuestions}
        session={session}
        activeIndex={activeIndex}
        gradeSummary={isSubmitted ? gradeSummary : null}
        onJumpToQuestion={jumpToQuestion}
        isMobileDrawerOpen={mobileNavOpen}
        onCloseMobileDrawer={() => setMobileNavOpen(false)}
      />

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title="Xác nhận nộp bài thi"
        subtitle={exam.title}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          {unansweredCount > 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
              Bạn còn <strong>{unansweredCount} câu hỏi</strong> chưa hoàn thành trọn vẹn (đã làm{' '}
              <strong>
                {answeredCount}/{orderedQuestions.length}
              </strong>{' '}
              câu). Bạn vẫn muốn nộp bài ngay bây giờ chứ?
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100">
              Bạn đã hoàn thành đầy đủ <strong>{orderedQuestions.length}/{orderedQuestions.length}</strong> câu hỏi. Nhấn xác nhận để chấm điểm và xem chi tiết lời giải chống học vẹt!
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(false)}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Quay lại làm tiếp
            </button>
            <button
              type="button"
              onClick={handleFinalizeSubmit}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Xác nhận nộp bài</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
