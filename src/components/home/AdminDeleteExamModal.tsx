import React, { useEffect, useState } from 'react';
import { AlertCircle, KeyRound, Loader2, ShieldAlert, Trash2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import {
  clearAdminSessionPassword,
  clearCachedUnlockedCloudExam,
  clearExamSession,
  getSavedAdminSessionPassword,
  saveAdminSessionPassword,
} from '../../lib/storage';
import { AdminDeleteError, deleteCloudExamAsAdmin } from '../../services/supabaseService';
import type { ExamCatalogItem } from '../../types/exam';

interface AdminDeleteExamModalProps {
  examMeta: ExamCatalogItem | null;
  onClose: () => void;
  onDeleted: (exam: ExamCatalogItem) => void;
}

export const AdminDeleteExamModal: React.FC<AdminDeleteExamModalProps> = ({
  examMeta,
  onClose,
  onDeleted,
}) => {
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(true);
  const [useSavedSession, setUseSavedSession] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!examMeta) return;
    const saved = getSavedAdminSessionPassword();
    setUseSavedSession(Boolean(saved));
    setPassword('');
    setError(null);
  }, [examMeta]);

  if (!examMeta) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = getSavedAdminSessionPassword();
    const pwdToUse = useSavedSession && saved ? saved : password.trim();

    if (!pwdToUse) {
      setError('Vui lòng nhập mật khẩu Admin để xác nhận xóa.');
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      await deleteCloudExamAsAdmin(examMeta.id, pwdToUse);
      if (!useSavedSession && rememberSession) {
        saveAdminSessionPassword(pwdToUse);
      }
      clearCachedUnlockedCloudExam(examMeta.id, examMeta.shortCode);
      clearExamSession(examMeta.id);
      setPassword('');
      onDeleted(examMeta);
    } catch (err) {
      if (err instanceof AdminDeleteError && err.code === 'INVALID_PASSWORD') {
        clearAdminSessionPassword();
        setUseSavedSession(false);
        setPassword('');
      }
      setError(err instanceof Error ? err.message : 'Không thể xóa đề thi khỏi Kho chung.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(examMeta)}
      onClose={onClose}
      title="Xóa đề khỏi Kho chung"
      subtitle="Xác thực mật khẩu Admin qua Supabase RPC (chống soi F12)"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-100">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="min-w-0">
              <p className="font-bold">{examMeta.title}</p>
              <p className="mt-0.5 text-rose-800 dark:text-rose-200/90">
                Mã đề <span className="font-mono font-semibold">#{examMeta.shortCode}</span> ·{' '}
                {examMeta.questionCount} câu hỏi · Hành động này sẽ xóa vĩnh viễn đề khỏi máy chủ Kho chung.
              </p>
            </div>
          </div>
        </div>

        {useSavedSession ? (
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-950 dark:border-teal-800/70 dark:bg-teal-950/40 dark:text-teal-100">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">
                Đang dùng phiên Admin đã xác thực trong tab này.
              </span>
              <button
                type="button"
                onClick={() => {
                  clearAdminSessionPassword();
                  setUseSavedSession(false);
                }}
                className="cursor-pointer font-bold text-teal-700 underline underline-offset-2 hover:text-teal-900 dark:text-teal-300 dark:hover:text-teal-200"
              >
                Nhập mật khẩu khác
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="admin-delete-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Mật khẩu Admin
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-delete-password"
                  type="password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu quản trị của bạn..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-800"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="h-4 w-4 cursor-pointer rounded accent-teal-600"
              />
              <span>Nhớ phiên Admin trong tab này (xóa tiếp bài khác không cần gõ lại)</span>
            </label>
          </div>
        )}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={deleting}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            <span>Xác nhận xóa bài</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
