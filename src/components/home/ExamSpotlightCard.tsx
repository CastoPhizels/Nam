import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  CloudUpload,
  Copy,
  FileJson,
  HardDrive,
  Lock,
  Share2,
  Trash2,
  User,
} from 'lucide-react';
import type { ClassifiedExamItem } from '../../lib/examGrouping';
import type { ExamCatalogItem } from '../../types/exam';

interface ExamSpotlightCardProps {
  classified: ClassifiedExamItem;
  hasSavedProgress: boolean;
  isAdminMode: boolean;
  onSelect: (item: ExamCatalogItem) => void;
  onDeleteImported: (examId: string) => void;
  onPublishImported?: (examId: string) => void;
  onRequestAdminDeleteCloud: (item: ExamCatalogItem) => void;
}

export const ExamSpotlightCard: React.FC<ExamSpotlightCardProps> = ({
  classified,
  hasSavedProgress,
  isAdminMode,
  onSelect,
  onDeleteImported,
  onPublishImported,
  onRequestAdminDeleteCloud,
}) => {
  const { item } = classified;
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const handleCopyCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(item.shortCode);
    setCopiedType('code');
    setTimeout(() => setCopiedType(null), 1800);
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${window.location.origin}/exam/${item.shortCode}`);
    setCopiedType('link');
    setTimeout(() => setCopiedType(null), 1800);
  };

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DCE6E3] bg-white p-5 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-teal-500/70 hover:shadow-md dark:border-slate-800 dark:bg-[#111827] dark:hover:border-teal-500/60">
      {/* Accent bar */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-amber-500 to-teal-600"
      />

      <div className="pl-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-lg bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
              Đề tổng duyệt · {item.questionCount} câu
            </span>
            {item.isLocked ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                <Lock className="h-3 w-3" />
                Khóa
              </span>
            ) : null}
            {hasSavedProgress ? (
              <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                Đang làm dở
              </span>
            ) : null}
            {item.source === 'imported' ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800 dark:bg-violet-500/15 dark:text-violet-300">
                <FileJson className="h-3 w-3" />
                Đã nhập
              </span>
            ) : item.source === 'local' ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                <HardDrive className="h-3 w-3" />
                Đề mẫu
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            title="Sao chép mã đề"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DCE6E3] bg-[#F8FAFA] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#4B635E] transition-colors hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-teal-300"
          >
            <span>#{item.shortCode}</span>
            {copiedType === 'code' ? (
              <Check className="h-3 w-3 text-emerald-600" />
            ) : (
              <Copy className="h-3 w-3 opacity-70" />
            )}
          </button>
        </div>

        <h3 className="mt-3 text-base font-extrabold leading-snug text-[#0D1F1C] transition-colors group-hover:text-teal-700 dark:text-slate-100 dark:group-hover:text-teal-300">
          {classified.displayTitle}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4B635E] dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#7A928D]" />
            {item.timeLimitMinutes} phút
          </span>
          <span>·</span>
          <span>{item.subject}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <User className="h-3.5 w-3.5 text-[#7A928D]" />
            {item.authorName}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DCE6E3]/80 pt-3.5 pl-1 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          {item.source !== 'imported' ? (
            <button
              type="button"
              onClick={handleCopyLink}
              title={copiedType === 'link' ? 'Đã sao chép link' : 'Sao chép link chia sẻ'}
              aria-label="Sao chép link chia sẻ"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE6E3] bg-white text-[#4B635E] transition-colors hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300"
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
                  title="Đăng đề này lên Kho chung"
                  aria-label="Đăng lên Kho chung"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE6E3] bg-white text-teal-600 transition-colors hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-400"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteImported(item.id);
                }}
                title="Xóa đề đã nhập khỏi trình duyệt"
                aria-label="Xóa đề đã nhập"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE6E3] bg-white text-slate-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-950/60"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {isAdminMode && item.source === 'cloud' ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRequestAdminDeleteCloud(item);
              }}
              title="Xóa đề khỏi Kho chung (Admin)"
              aria-label={`Xóa đề ${item.title}`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-600 hover:text-white dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-400 dark:hover:bg-rose-600 dark:hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onSelect(item)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          <span>
            {item.isLocked ? 'Mở khóa đề' : hasSavedProgress ? 'Làm tiếp' : 'Bắt đầu làm đề'}
          </span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
};
