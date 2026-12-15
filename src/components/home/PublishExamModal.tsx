import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  ExternalLink,
  FolderKanban,
  Globe,
  Loader2,
  Lock,
  Sparkles,
  User,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { publishExamToCloud } from '../../services/supabaseService';
import type { AzonamExam } from '../../types/exam';

interface PublishExamModalProps {
  exam: AzonamExam | null;
  existingGroups?: string[];
  onClose: () => void;
  onPublished: (result: { id: string; shortCode: string }) => void;
}

export const PublishExamModal: React.FC<PublishExamModalProps> = ({
  exam,
  existingGroups = [],
  onClose,
  onPublished,
}) => {
  const [authorName, setAuthorName] = useState(exam?.author || '');
  const [categoryChoice, setCategoryChoice] = useState<'auto' | 'comprehensive' | 'topic'>(
    exam?.category ?? 'auto'
  );
  const [groupName, setGroupName] = useState(exam?.groupName || '');
  const [accessMode, setAccessMode] = useState<'public' | 'locked'>('public');
  const [password, setPassword] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedResult, setPublishedResult] = useState<{
    id: string;
    shortCode: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);

  useEffect(() => {
    if (!exam) return;
    setAuthorName(exam.author || '');
    setCategoryChoice(exam.category ?? 'auto');
    setGroupName(exam.groupName || '');
    setError(null);
  }, [exam]);

  if (!exam) return null;

  const shareUrl = publishedResult
    ? `${window.location.origin}/exam/${publishedResult.shortCode}`
    : '';

  const handleCloseAll = () => {
    setPublishedResult(null);
    setPassword('');
    setError(null);
    onClose();
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim()) {
      setError('Vui lòng nhập tên hiển thị của người tạo đề.');
      return;
    }
    if (accessMode === 'locked' && password.trim().length < 3) {
      setError('Mật khẩu bảo vệ đề cần có ít nhất 3 ký tự.');
      return;
    }

    setPublishing(true);
    setError(null);
    try {
      const res = await publishExamToCloud({
        exam,
        authorName: authorName.trim(),
        password: accessMode === 'locked' ? password.trim() : null,
        category: categoryChoice === 'auto' ? undefined : categoryChoice,
        groupName: groupName.trim() || undefined,
      });
      setPublishedResult(res);
      onPublished(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đăng đề lên Supabase.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(exam)}
      onClose={handleCloseAll}
      title={publishedResult ? 'Đã xuất bản lên Kho đề chung!' : 'Đăng đề thi lên Kho đề chung'}
      subtitle={exam.title}
      maxWidthClass="max-w-lg"
    >
      {!publishedResult ? (
        <form onSubmit={handlePublish} className="space-y-4">
          {/* Author Name */}
          <div>
            <label
              htmlFor="publish-author-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Tên hiển thị người tạo đề
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="publish-author-name"
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="VD: Nam Hóa Học..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-800"
              />
            </div>
          </div>

          {/* Display Category & Group Picker */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Phân loại hiển thị trên Trang chủ
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setCategoryChoice('auto')}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                    categoryChoice === 'auto'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Tự động</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryChoice('comprehensive')}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                    categoryChoice === 'comprehensive'
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Tổng hợp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryChoice('topic')}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                    categoryChoice === 'topic'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <FolderKanban className="h-3.5 w-3.5" />
                  <span>Chuyên đề</span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="publish-group-name"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Tên Nhóm / Chương (tùy chọn)
              </label>
              <input
                id="publish-group-name"
                type="text"
                maxLength={120}
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Để trống để hệ thống tự gom nhóm theo tiêu đề..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
              />
              {existingGroups.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Gợi ý sẵn:</span>
                  {existingGroups.slice(0, 6).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGroupName(g)}
                      className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
                    >
                      {g}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Access Mode */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Chế độ quyền truy cập
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setAccessMode('public')}
                className={`flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  accessMode === 'public'
                    ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-600/20 dark:bg-teal-950/40'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Globe className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  <span>Mở tự do (Công khai)</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  Ai cũng có thể tìm và vào luyện tập ngay không cần mật khẩu.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccessMode('locked')}
                className={`flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  accessMode === 'locked'
                    ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20 dark:bg-amber-950/40'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Đặt mật khẩu khóa đề</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  Ẩn toàn bộ câu hỏi/đáp án trên server (chống F12) cho tới khi nhập đúng mật khẩu.
                </p>
              </button>
            </div>
          </div>

          {accessMode === 'locked' ? (
            <div>
              <label
                htmlFor="publish-exam-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Mật khẩu bảo vệ đề thi
              </label>
              <input
                id="publish-exam-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu (tối thiểu 3 ký tự)..."
                className="h-11 w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3.5 text-sm text-slate-900 focus:border-amber-600 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:outline-none dark:border-amber-700/80 dark:bg-amber-950/30 dark:text-slate-100 dark:focus:bg-slate-800"
              />
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={handleCloseAll}
              disabled={publishing}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:opacity-60"
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              <span>Xuất bản ngay</span>
            </button>
          </div>
        </form>
      ) : (
        /* SUCCESS VIEW WITH 6-CHAR CODE & SHARE LINK */
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="text-xs">
              <p className="font-bold">Đề thi đã sẵn sàng trên Kho đề chung!</p>
              <p className="mt-0.5 text-emerald-800 dark:text-emerald-200/90">
                Học sinh có thể tìm mã đề 6 ký tự trên Trang chủ hoặc truy cập trực tiếp qua đường link chia sẻ bên dưới.
              </p>
            </div>
          </div>

          {/* 6-Char Short Code */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-900/70">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Mã đề 6 ký tự
            </span>
            <div className="mt-1.5 flex items-center justify-center gap-3">
              <span className="font-mono text-3xl font-extrabold tracking-widest text-slate-900 dark:text-slate-100">
                {publishedResult.shortCode}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(publishedResult.shortCode);
                  setCopiedField('code');
                  setTimeout(() => setCopiedField(null), 1800);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {copiedField === 'code' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Chép mã</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Direct Share Link */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Link chia sẻ trực tiếp
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl);
                  setCopiedField('link');
                  setTimeout(() => setCopiedField(null), 1800);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-xs font-bold text-white hover:bg-teal-700"
              >
                {copiedField === 'link' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Sao chép link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <a
              href={`/exam/${publishedResult.shortCode}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Mở link phòng thi</span>
            </a>
            <button
              type="button"
              onClick={handleCloseAll}
              className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              Hoàn tất
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
