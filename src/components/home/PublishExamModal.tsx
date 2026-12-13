import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  User,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { publishExamToCloud } from '../../services/supabaseService';
import type { AzonamExam } from '../../types/exam';

interface PublishExamModalProps {
  exam: AzonamExam | null;
  onClose: () => void;
  onPublished: (result: { id: string; shortCode: string }) => void;
}

export const PublishExamModal: React.FC<PublishExamModalProps> = ({
  exam,
  onClose,
  onPublished,
}) => {
  const [authorName, setAuthorName] = useState(exam?.author || '');
  const [accessMode, setAccessMode] = useState<'public' | 'locked'>('public');
  const [password, setPassword] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedResult, setPublishedResult] = useState<{
    id: string;
    shortCode: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);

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
            <label htmlFor="publish-author-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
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
                placeholder="VD: Thầy Nam Vật Lý..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>
          </div>

          {/* Access Mode */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Chế độ quyền truy cập
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setAccessMode('public')}
                className={`flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  accessMode === 'public'
                    ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Globe className="h-4 w-4 text-teal-600" />
                  <span>Mở tự do (Công khai)</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  Ai cũng có thể tìm và vào luyện tập ngay không cần mật khẩu.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccessMode('locked')}
                className={`flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  accessMode === 'locked'
                    ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Lock className="h-4 w-4 text-amber-600" />
                  <span>Đặt mật khẩu khóa đề</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  Ẩn toàn bộ câu hỏi/đáp án trên server (chống F12) cho tới khi nhập đúng mật khẩu.
                </p>
              </button>
            </div>
          </div>

          {accessMode === 'locked' ? (
            <div>
              <label htmlFor="publish-exam-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Mật khẩu bảo vệ đề thi
              </label>
              <input
                id="publish-exam-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu (tối thiểu 3 ký tự)..."
                className="h-11 w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3.5 text-sm text-slate-900 focus:border-amber-600 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
              />
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleCloseAll}
              disabled={publishing}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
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
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
            <div className="text-xs">
              <p className="font-bold">Đề thi đã sẵn sàng trên Kho đề chung!</p>
              <p className="mt-0.5 text-emerald-800">
                Học sinh có thể tìm mã đề 6 ký tự trên Trang chủ hoặc truy cập trực tiếp qua đường link chia sẻ bên dưới.
              </p>
            </div>
          </div>

          {/* 6-Char Short Code */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Mã đề 6 ký tự
            </span>
            <div className="mt-1.5 flex items-center justify-center gap-3">
              <span className="font-mono text-3xl font-extrabold tracking-widest text-slate-900">
                {publishedResult.shortCode}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(publishedResult.shortCode);
                  setCopiedField('code');
                  setTimeout(() => setCopiedField(null), 1800);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-teal-400 hover:text-teal-700"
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
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Link chia sẻ trực tiếp
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-700 focus:outline-none"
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

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <a
              href={`/exam/${publishedResult.shortCode}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Mở link phòng thi</span>
            </a>
            <button
              type="button"
              onClick={handleCloseAll}
              className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Hoàn tất
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
