import React from 'react';
import {
  ArrowLeft,
  CheckSquare,
  Clock,
  LayoutList,
  Monitor,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  SquareStack,
} from 'lucide-react';
import type {
  ActiveExamSession,
  AzonamExam,
  DevicePreviewMode,
  LayoutViewMode,
} from '../../types/exam';

interface ExamTopBarProps {
  exam: AzonamExam;
  session: ActiveExamSession;
  remainingSeconds: number | null;
  layoutMode: LayoutViewMode;
  onLayoutModeChange: (mode: LayoutViewMode) => void;
  deviceMode: DevicePreviewMode;
  onDeviceModeChange: (mode: DevicePreviewMode) => void;
  answeredCount: number;
  onBackHome: () => void;
  onSubmitExam: () => void;
  onRetakeExam: () => void;
  onOpenMobileNav: () => void;
}

function formatCountdown(totalSec: number): string {
  const clamped = Math.max(0, totalSec);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ExamTopBar: React.FC<ExamTopBarProps> = ({
  exam,
  session,
  remainingSeconds,
  layoutMode,
  onLayoutModeChange,
  deviceMode,
  onDeviceModeChange,
  answeredCount,
  onBackHome,
  onSubmitExam,
  onRetakeExam,
  onOpenMobileNav,
}) => {
  const isSubmitted = Boolean(session.submittedAt);
  const isUrgent = remainingSeconds !== null && remainingSeconds <= 300 && !isSubmitted;
  const isCritical = remainingSeconds !== null && remainingSeconds <= 60 && !isSubmitted;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Left: Back + Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Quay về trang chủ"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 ring-1 ring-teal-200">
                {exam.subject}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {session.config.mode === 'real' ? 'Thi thật' : 'Luyện tập'}
              </span>
              {session.config.antiRoteFlip ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  Chống học vẹt
                </span>
              ) : null}
            </div>
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">{exam.title}</h1>
          </div>
        </div>

        {/* Right: Controls, Timer & Submit */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Layout switcher: Scroll vs Single Focus */}
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
            role="group"
            aria-label="Chế độ hiển thị câu hỏi"
          >
            <button
              type="button"
              onClick={() => onLayoutModeChange('scroll')}
              title="Hiển thị tờ đề cuộn dọc (kiểu Azota)"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                layoutMode === 'scroll'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Cuộn dọc</span>
            </button>
            <button
              type="button"
              onClick={() => onLayoutModeChange('single')}
              title="Hiển thị tập trung từng câu (tối ưu phím tắt)"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                layoutMode === 'single'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SquareStack className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Từng câu</span>
            </button>
          </div>

          {/* PC / Mobile Viewport Switcher (visible on medium+ screens) */}
          <div
            className="hidden rounded-xl border border-slate-200 bg-slate-50 p-1 md:inline-flex"
            role="group"
            aria-label="Chuyển đổi giao diện PC hoặc Mobile"
          >
            <button
              type="button"
              onClick={() => onDeviceModeChange('desktop')}
              title="Khung giao diện Máy tính (PC)"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                deviceMode === 'desktop'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>PC</span>
            </button>
            <button
              type="button"
              onClick={() => onDeviceModeChange('mobile')}
              title="Khung giao diện Điện thoại (Mobile)"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                deviceMode === 'mobile'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile</span>
            </button>
          </div>

          {/* Countdown Timer (Real Mode) */}
          {session.config.mode === 'real' && remainingSeconds !== null && !isSubmitted ? (
            <div
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-sm font-bold ${
                isCritical
                  ? 'animate-pulse border-rose-300 bg-rose-50 text-rose-700'
                  : isUrgent
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
            >
              <Clock className="h-4 w-4" />
              <span>{formatCountdown(remainingSeconds)}</span>
            </div>
          ) : null}

          {/* Mobile Navigator Trigger */}
          <button
            type="button"
            onClick={onOpenMobileNav}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 ${
              deviceMode === 'mobile' ? '' : 'lg:hidden'
            }`}
          >
            <CheckSquare className="h-3.5 w-3.5 text-teal-600" />
            <span>
              {answeredCount}/{exam.questions.length}
            </span>
          </button>

          {/* Submit or Retake */}
          {!isSubmitted ? (
            <button
              type="button"
              onClick={onSubmitExam}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Nộp bài</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRetakeExam}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Làm lượt mới</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
