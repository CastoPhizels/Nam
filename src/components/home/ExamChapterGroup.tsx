import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  CloudUpload,
  Copy,
  FileJson,
  HardDrive,
  Lock,
  Share2,
  Trash2,
} from 'lucide-react';
import type {
  ClassifiedExamItem,
  ExamChapterGroup as ExamChapterGroupData,
} from '../../lib/examGrouping';
import type { CatalogViewMode, ExamCatalogItem } from '../../types/exam';

interface ExamChapterGroupProps {
  group: ExamChapterGroupData;
  viewMode: CatalogViewMode;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isAdminMode: boolean;
  hasProgressCheck: (examId: string) => boolean;
  onSelect: (item: ExamCatalogItem) => void;
  onDeleteImported: (examId: string) => void;
  onPublishImported?: (examId: string) => void;
  onRequestAdminDeleteCloud: (item: ExamCatalogItem) => void;
}

export const ExamChapterGroup: React.FC<ExamChapterGroupProps> = ({
  group,
  viewMode,
  isCollapsed,
  onToggleCollapse,
  isAdminMode,
  hasProgressCheck,
  onSelect,
  onDeleteImported,
  onPublishImported,
  onRequestAdminDeleteCloud,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCode = (e: React.MouseEvent, item: ExamCatalogItem) => {
    e.stopPropagation();
    navigator.clipboard.writeText(item.shortCode);
    setCopiedId(`code-${item.id}`);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleCopyLink = (e: React.MouseEvent, item: ExamCatalogItem) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${window.location.origin}/exam/${item.shortCode}`);
    setCopiedId(`link-${item.id}`);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const renderStatusBadges = (entry: ClassifiedExamItem) => {
    const { item } = entry;
    const inProgress = hasProgressCheck(item.id);
    return (
      <>
        {inProgress ? (
          <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
            Đang dở
          </span>
        ) : null}
        {item.isLocked ? (
          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
            <Lock className="h-2.5 w-2.5" />
            Khóa
          </span>
        ) : null}
        {item.source === 'imported' ? (
          <span className="inline-flex items-center gap-0.5 rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800 dark:bg-violet-500/15 dark:text-violet-300">
            <FileJson className="h-2.5 w-2.5" />
            Đã nhập
          </span>
        ) : item.source === 'local' ? (
          <span className="inline-flex items-center gap-0.5 rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
            <HardDrive className="h-2.5 w-2.5" />
            Đề mẫu
          </span>
        ) : null}
      </>
    );
  };

  const renderActionButtons = (entry: ClassifiedExamItem, compact = false) => {
    const { item } = entry;
    const iconSize = compact ? 'h-7 w-7' : 'h-8 w-8';
    const inProgress = hasProgressCheck(item.id);

    return (
      <div className="flex items-center gap-1.5">
        {item.source !== 'imported' ? (
          <button
            type="button"
            onClick={(e) => handleCopyLink(e, item)}
            title="Sao chép link chia sẻ"
            aria-label={`Sao chép link đề ${entry.displayTitle}`}
            className={`inline-flex ${iconSize} cursor-pointer items-center justify-center rounded-lg border border-[#DCE6E3] bg-white text-[#4B635E] transition-colors hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-500 dark:hover:text-teal-300`}
          >
            {copiedId === `link-${item.id}` ? (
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
                title="Đăng lên Kho chung"
                aria-label={`Đăng đề ${entry.displayTitle} lên Kho chung`}
                className={`inline-flex ${iconSize} cursor-pointer items-center justify-center rounded-lg border border-[#DCE6E3] bg-white text-teal-600 transition-colors hover:border-teal-400 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-400`}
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
              title="Xóa đề đã nhập khỏi máy"
              aria-label={`Xóa đề đã nhập ${entry.displayTitle}`}
              className={`inline-flex ${iconSize} cursor-pointer items-center justify-center rounded-lg border border-[#DCE6E3] bg-white text-slate-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-950/60`}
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
            aria-label={`Xóa đề ${entry.displayTitle} khỏi Kho chung`}
            className={`inline-flex ${iconSize} cursor-pointer items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-600 hover:text-white dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-400 dark:hover:bg-rose-600 dark:hover:text-white`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => onSelect(item)}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg bg-teal-600 font-bold text-white shadow-2xs transition-colors hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 ${
            compact ? 'h-7 px-2.5 text-[11px]' : 'h-8 px-3 text-xs'
          }`}
        >
          <span>{item.isLocked ? 'Mở khóa' : inProgress ? 'Làm tiếp' : 'Vào thi'}</span>
          {!compact ? <ArrowRight className="h-3 w-3" /> : null}
        </button>
      </div>
    );
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-[#DCE6E3] bg-white shadow-2xs dark:border-slate-800 dark:bg-[#111827]">
      {/* Group Accordion Header */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!isCollapsed}
        className="flex w-full cursor-pointer items-center justify-between gap-3 border-b border-[#DCE6E3]/80 bg-[#F8FAFA] px-4 py-3 text-left transition-colors hover:bg-[#EFF6F5] dark:border-slate-800 dark:bg-[#162032] dark:hover:bg-[#1B283E]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#7A928D] transition-transform duration-150 ${
              isCollapsed ? '-rotate-90' : ''
            }`}
          />
          <h3 className="truncate text-sm font-extrabold text-[#0D1F1C] dark:text-slate-100">
            {group.groupName}
          </h3>
          <span className="shrink-0 rounded-full border border-[#DCE6E3] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#4B635E] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {group.items.length} bài
          </span>
        </div>

        <span className="hidden shrink-0 text-xs text-[#7A928D] sm:inline dark:text-slate-400">
          {group.subject} · {isCollapsed ? 'Bấm để mở' : 'Bấm để thu gọn'}
        </span>
      </button>

      {/* Group Content */}
      {!isCollapsed ? (
        viewMode === 'list' ? (
          <div className="divide-y divide-[#DCE6E3]/70 dark:divide-slate-800/80">
            {group.items.map((entry, idx) => {
              const { item } = entry;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="group flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#EFF6F5]/80 dark:hover:bg-[#1B283E]/70"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DCE6E3] bg-[#F8FAFA] font-mono text-xs font-bold text-[#7A928D] transition-colors group-hover:border-teal-500 group-hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400 dark:group-hover:text-teal-300">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#0D1F1C] group-hover:text-teal-700 dark:text-slate-100 dark:group-hover:text-teal-300">
                          {entry.displayTitle}
                        </span>
                        {renderStatusBadges(entry)}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#7A928D] dark:text-slate-400">
                        <span>{item.subject}</span>
                        <span>·</span>
                        <span>{item.authorName}</span>
                        <span className="sm:hidden">
                          · {item.questionCount} câu · {item.timeLimitMinutes}p
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <span className="rounded-lg bg-[#F2F6F5] px-2.5 py-1 text-xs font-semibold text-[#4B635E] dark:bg-slate-800 dark:text-slate-300">
                      {item.questionCount} câu · {item.timeLimitMinutes}p
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleCopyCode(e, item)}
                      title="Sao chép mã đề"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DCE6E3] bg-[#F8FAFA] px-2 py-1 font-mono text-[11px] font-semibold text-[#4B635E] hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <span>#{item.shortCode}</span>
                      {copiedId === `code-${item.id}` ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 opacity-60" />
                      )}
                    </button>
                  </div>

                  <div
                    className="shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {renderActionButtons(entry)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map((entry, idx) => {
              const { item } = entry;
              return (
                <article
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="group flex cursor-pointer flex-col justify-between gap-3 rounded-xl border border-[#DCE6E3] bg-[#F8FAFA]/60 p-4 transition-all hover:border-teal-500/70 hover:bg-white hover:shadow-sm dark:border-slate-800 dark:bg-[#162032]/70 dark:hover:border-teal-500/60 dark:hover:bg-[#1B283E]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-400">
                        BÀI {String(idx + 1).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyCode(e, item)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#DCE6E3] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#4B635E] hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <span>#{item.shortCode}</span>
                        {copiedId === `code-${item.id}` ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : null}
                      </button>
                    </div>

                    <h4 className="mt-2 line-clamp-2 text-sm font-bold text-[#0D1F1C] group-hover:text-teal-700 dark:text-slate-100 dark:group-hover:text-teal-300">
                      {entry.displayTitle}
                    </h4>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[#4B635E] dark:text-slate-400">
                      <span>
                        {item.questionCount} câu · {item.timeLimitMinutes} phút
                      </span>
                      {renderStatusBadges(entry)}
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between border-t border-[#DCE6E3]/80 pt-3 dark:border-slate-800"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="truncate text-[11px] text-[#7A928D] dark:text-slate-400">
                      {item.authorName}
                    </span>
                    {renderActionButtons(entry, true)}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : null}
    </section>
  );
};
