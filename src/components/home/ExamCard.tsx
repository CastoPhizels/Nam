import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Cloud,
  CloudUpload,
  Copy,
  FileJson,
  HardDrive,
  Lock,
  Share2,
  Trash2,
  Unlock,
  User,
} from 'lucide-react';
import type { ExamCatalogItem } from '../../types/exam';

interface ExamCardProps {
  item: ExamCatalogItem;
  hasSavedProgress?: boolean;
  onSelect: (item: ExamCatalogItem) => void;
  onDeleteImported?: (examId: string) => void;
  onPublishImported?: (examId: string) => void;
}

export const ExamCard: React.FC<ExamCardProps> = ({
  item,
  hasSavedProgress = false,
  onSelect,
  onDeleteImported,
  onPublishImported,
}) => {
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const handleCopyCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(item.shortCode);
    setCopiedType('code');
    setTimeout(() => setCopiedType(null), 1800);
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/exam/${item.shortCode}`;
    navigator.clipboard.writeText(url);
    setCopiedType('link');
    setTimeout(() => setCopiedType(null), 1800);
  };

  const sourceBadge =
    item.source === 'cloud' ? (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-sky-200/80">
        <Cloud className="h-3 w-3" aria-hidden="true" />
        Kho chung
      </span>
    ) : item.source === 'local' ? (
      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700 ring-1 ring-teal-200/80">
        <HardDrive className="h-3 w-3" aria-hidden="true" />
        Đề mẫu
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700 ring-1 ring-violet-200/80">
        <FileJson className="h-3 w-3" aria-hidden="true" />
        Đã nhập
      </span>
    );

  return (
    <article className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-teal-500/60 hover:shadow-md">
      <div>
        {/* Top Row: Subject + Source + Lock */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
              {item.subject}
            </span>
            {sourceBadge}
            {hasSavedProgress ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                Đang làm dở
              </span>
            ) : null}
          </div>

          {item.isLocked ? (
            <span
              title="Đề thi có đặt mật khẩu bảo vệ"
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200"
            >
              <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>Khóa</span>
            </span>
          ) : (
            <span
              title="Đề thi mở tự do"
              className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-1 text-xs font-medium text-slate-500"
            >
              <Unlock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>Công khai</span>
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="mt-3 line-clamp-2 text-base font-bold text-slate-900 transition-colors group-hover:text-teal-700">
          {item.title}
        </h3>

        {/* Meta info */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="font-medium text-slate-700">{item.authorName}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>{item.timeLimitMinutes} phút</span>
          </span>
          {item.questionCount > 0 ? (
            <span className="font-medium text-slate-600">{item.questionCount} câu hỏi</span>
          ) : null}
        </div>
      </div>

      {/* Bottom Row: ShortCode + Actions */}
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyCode}
            title="Sao chép mã đề 6 ký tự"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            <span>#{item.shortCode}</span>
            {copiedType === 'code' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-400" />
            )}
          </button>

          {item.source !== 'imported' ? (
            <button
              type="button"
              onClick={handleCopyLink}
              title="Sao chép link chia sẻ trực tiếp"
              aria-label="Sao chép link chia sẻ"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
            >
              {copiedType === 'link' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
            </button>
          ) : (
            <>
              {onPublishImported ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPublishImported(item.id);
                  }}
                  title="Đăng đề này lên Kho đề chung"
                  aria-label="Đăng lên Kho đề chung"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                </button>
              ) : null}
              {onDeleteImported ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteImported(item.id);
                  }}
                  title="Xóa đề đã nhập khỏi trình duyệt"
                  aria-label="Xóa đề đã nhập"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(item)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <span>{item.isLocked ? 'Mở khóa đề' : hasSavedProgress ? 'Làm tiếp' : 'Vào thi'}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
