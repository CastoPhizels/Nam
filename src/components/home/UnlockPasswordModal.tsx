import React, { useState } from 'react';
import { AlertCircle, KeyRound, Loader2, Lock } from 'lucide-react';
import { Modal } from '../common/Modal';
import type { AzonamExam, ExamCatalogItem } from '../../types/exam';
import { unlockCloudExam } from '../../services/supabaseService';
import { cacheUnlockedCloudExam } from '../../lib/storage';

interface UnlockPasswordModalProps {
  examMeta: ExamCatalogItem | null;
  onClose: () => void;
  onUnlocked: (exam: AzonamExam, meta: ExamCatalogItem) => void;
}

export const UnlockPasswordModal: React.FC<UnlockPasswordModalProps> = ({
  examMeta,
  onClose,
  onUnlocked,
}) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!examMeta) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Vui lòng nhập mật khẩu của đề thi.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const unlocked = await unlockCloudExam(examMeta.id, password.trim());
      cacheUnlockedCloudExam(examMeta.id, unlocked);
      cacheUnlockedCloudExam(examMeta.shortCode, unlocked);
      setPassword('');
      onUnlocked(unlocked, examMeta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mật khẩu không hợp lệ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(examMeta)}
      onClose={onClose}
      title="Đề thi được bảo vệ bằng mật khẩu"
      subtitle={`Mã đề #${examMeta.shortCode} · ${examMeta.subject} · Tác giả: ${examMeta.authorName}`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-bold">{examMeta.title}</p>
              <p className="mt-0.5 text-amber-800 dark:text-amber-200/90">
                Nội dung câu hỏi và đáp án được khóa trên máy chủ Supabase (chống soi F12) cho đến khi xác thực đúng mật khẩu.
              </p>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="exam-unlock-password" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
            Mật khẩu mở đề
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="exam-unlock-password"
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu do giáo viên / người tạo đề cung cấp..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-800"
            />
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            <span>Xác thực & Mở đề</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
