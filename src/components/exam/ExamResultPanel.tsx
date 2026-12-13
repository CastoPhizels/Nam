import React from 'react';
import { Award, CheckCircle2, Clock, RotateCcw, Sparkles } from 'lucide-react';
import type { ActiveExamSession, ExamGradeSummary } from '../../types/exam';

interface ExamResultPanelProps {
  summary: ExamGradeSummary;
  session: ActiveExamSession;
  onRetake: () => void;
}

export const ExamResultPanel: React.FC<ExamResultPanelProps> = ({
  summary,
  session,
  onRetake,
}) => {
  const durationSec = session.submittedAt
    ? Math.max(1, Math.round((session.submittedAt - session.startedAt) / 1000))
    : 0;
  const mins = Math.floor(durationSec / 60);
  const secs = durationSec % 60;

  return (
    <section className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/60 p-6 shadow-xs">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-md">
            <Award className="h-8 w-8" />
          </div>
          <div>
            <span className="text-xs font-bold tracking-wider text-teal-700 uppercase">
              Kết quả bài làm của bạn
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">
                {summary.scaledTen.toFixed(2)}
              </span>
              <span className="text-sm font-semibold text-slate-500">/ 10.00 điểm</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Điểm gốc đạt được: <strong>{summary.rawEarned}</strong> / {summary.rawMax}đ (Chuẩn bậc thang THPT 2025)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Câu đúng trọn vẹn</span>
            </div>
            <p className="mt-1 text-base font-bold text-slate-900">
              {summary.correctQuestionCount}/{summary.totalQuestionCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5 text-sky-600" />
              <span>Thời gian làm</span>
            </div>
            <p className="mt-1 text-base font-bold text-slate-900">
              {mins}p {secs}s
            </p>
          </div>

          <div className="col-span-2 rounded-xl border border-amber-200/80 bg-amber-50/60 px-3.5 py-2.5 sm:col-span-1">
            <div className="flex items-center gap-1.5 text-xs text-amber-800">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span>Ý đã đảo từ khóa</span>
            </div>
            <p className="mt-1 text-base font-bold text-amber-950">
              {summary.flippedStatementsCount} ý
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-teal-200/60 pt-4 text-xs text-slate-600">
        <p>
          Xem chi tiết lời giải bên dưới. Các ý Đúng/Sai có nhãn{' '}
          <strong className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">Đã đảo từ khóa</strong>{' '}
          đã được gạch chân cụm từ thay đổi kèm đối chiếu kiến thức gốc.
        </p>
        <button
          type="button"
          onClick={onRetake}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Thi lại lượt mới (Random lại từ khóa)</span>
        </button>
      </div>
    </section>
  );
};
