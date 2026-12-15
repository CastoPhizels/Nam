import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Clock,
  Play,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Timer,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import type { ActiveExamSession, AzonamExam, ExamSessionConfig } from '../../types/exam';

interface ExamSetupModalProps {
  exam: AzonamExam | null;
  existingSession: ActiveExamSession | null;
  isOpen: boolean;
  onClose: () => void;
  onStartNew: (config: ExamSessionConfig) => void;
  onResumeExisting: () => void;
}

export const ExamSetupModal: React.FC<ExamSetupModalProps> = ({
  exam,
  existingSession,
  isOpen,
  onClose,
  onStartNew,
  onResumeExisting,
}) => {
  const [mode, setMode] = useState<'practice' | 'real'>('practice');
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [antiRoteFlip, setAntiRoteFlip] = useState(true);

  const flippableCount = useMemo(() => {
    if (!exam) return 0;
    let count = 0;
    for (const q of exam.questions) {
      if (q.type === 'true_false') {
        for (const s of q.statements) {
          if (s.flipped !== null) count += 1;
        }
      }
    }
    return count;
  }, [exam]);

  if (!exam) return null;

  const mcqCount = exam.questions.filter((q) => q.type === 'mcq').length;
  const tfCount = exam.questions.filter((q) => q.type === 'true_false').length;
  const saCount = exam.questions.filter((q) => q.type === 'short_answer').length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Thiết lập Phòng thi"
      subtitle={`${exam.subject} · ${exam.questions.length} câu hỏi · Thời gian chuẩn ${exam.timeLimitMinutes} phút`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Exam Summary Banner */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{exam.title}</h3>
          {exam.description ? (
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{exam.description}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
            {mcqCount > 0 ? (
              <span className="rounded-md bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                {mcqCount} Trắc nghiệm ABCD
              </span>
            ) : null}
            {tfCount > 0 ? (
              <span className="rounded-md bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                {tfCount} Câu Đúng/Sai ({flippableCount} ý hỗ trợ đảo từ khóa)
              </span>
            ) : null}
            {saCount > 0 ? (
              <span className="rounded-md bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700">
                {saCount} Trả lời ngắn
              </span>
            ) : null}
          </div>
        </div>

        {/* Resume Saved Session Banner */}
        {existingSession && !existingSession.submittedAt ? (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 sm:flex-row sm:items-center dark:border-emerald-800/70 dark:bg-emerald-950/40">
            <div>
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Phát hiện bài làm đang lưu trong trình duyệt
              </p>
              <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300">
                Chế độ: {existingSession.config.mode === 'real' ? 'Thi thật' : 'Luyện tập'} ·{' '}
                {existingSession.config.antiRoteFlip ? 'Đang bật Chống học vẹt' : 'Đề gốc'}
              </p>
            </div>
            <button
              type="button"
              onClick={onResumeExisting}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-emerald-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Làm tiếp bài đang lưu
            </button>
          </div>
        ) : null}

        {/* Mode Selection */}
        <div>
          <span className="mb-2 block text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            1. Chọn chế độ làm bài
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('practice')}
              className={`flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                mode === 'practice'
                  ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/20 dark:bg-teal-950/40'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                <BookOpenCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span className="text-sm">Chế độ Luyện tập</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Không giới hạn giờ. Kiểm tra đáp án tức thì và xem ngay lời giải từng câu.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('real')}
              className={`flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                mode === 'real'
                  ? 'border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/20 dark:bg-teal-950/40'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                <Timer className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span className="text-sm">Chế độ Thi thật</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Đếm ngược {exam.timeLimitMinutes} phút. Chỉ chấm điểm và hiện lời giải sau khi nộp bài.
              </p>
            </button>
          </div>
        </div>

        {/* Switches */}
        <div>
          <span className="mb-2 block text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            2. Cấu hình trộn đề & Chống học vẹt
          </span>
          <div className="space-y-2.5">
            {/* Anti-rote toggle */}
            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 transition-colors hover:bg-amber-50 dark:border-amber-800/60 dark:bg-amber-950/30 dark:hover:bg-amber-950/45">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="block text-sm font-bold text-slate-900 dark:text-slate-100">
                    Chế độ chống học vẹt (Đảo từ khóa Đúng/Sai)
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Random 50/50 giữa mệnh đề gốc và bản đảo từ khóa cho từng ý Đúng/Sai hợp lệ, cố định suốt lượt thi và tự gạch chân từ bị sửa khi giải thích.
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={antiRoteFlip}
                onChange={(e) => setAntiRoteFlip(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-teal-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-3.5 py-3 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-800">
              <div className="flex items-center gap-2.5">
                <Shuffle className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Xáo trộn thứ tự câu hỏi</span>
              </div>
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="h-5 w-5 cursor-pointer accent-teal-600"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-3.5 py-3 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-800">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Xáo trộn thứ tự phương án A, B, C, D
                </span>
              </div>
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="h-5 w-5 cursor-pointer accent-teal-600"
              />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            <span>Tự động lưu tiến trình vào máy</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() =>
                onStartNew({
                  mode,
                  shuffleQuestions,
                  shuffleOptions,
                  antiRoteFlip,
                })
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{existingSession && !existingSession.submittedAt ? 'Tạo lượt thi mới' : 'Bắt đầu làm bài'}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
