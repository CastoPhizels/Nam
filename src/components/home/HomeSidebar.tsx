import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FileJson,
  FolderKanban,
  Layers,
  Lock,
} from 'lucide-react';

export type SidebarCategoryFilter =
  | 'all'
  | 'comprehensive'
  | 'topic'
  | 'in_progress'
  | 'imported'
  | 'locked';

export interface SidebarCounts {
  all: number;
  comprehensive: number;
  topic: number;
  inProgress: number;
  imported: number;
  locked: number;
}

export interface SubjectCountItem {
  subject: string;
  count: number;
}

interface HomeSidebarProps {
  categoryFilter: SidebarCategoryFilter;
  onCategoryFilterChange: (val: SidebarCategoryFilter) => void;
  counts: SidebarCounts;
  selectedSubject: string;
  onSubjectChange: (subject: string) => void;
  subjectCounts: SubjectCountItem[];
  onQuickOpenCode: (code: string) => void;
}

export const HomeSidebar: React.FC<HomeSidebarProps> = ({
  categoryFilter,
  onCategoryFilterChange,
  counts,
  selectedSubject,
  onSubjectChange,
  subjectCounts,
  onQuickOpenCode,
}) => {
  const [quickCode, setQuickCode] = useState('');

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (!cleaned) return;
    onQuickOpenCode(cleaned);
  };

  const categoryItems: Array<{
    id: SidebarCategoryFilter;
    label: string;
    count: number;
    icon: React.ReactNode;
    conditional?: boolean;
  }> = [
    {
      id: 'all',
      label: 'Tất cả bài học',
      count: counts.all,
      icon: <Layers className="h-4 w-4" />,
    },
    {
      id: 'comprehensive',
      label: 'Đề tổng hợp',
      count: counts.comprehensive,
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'topic',
      label: 'Theo chuyên đề',
      count: counts.topic,
      icon: <FolderKanban className="h-4 w-4" />,
    },
    {
      id: 'in_progress',
      label: 'Đang làm dở',
      count: counts.inProgress,
      icon: <Clock className="h-4 w-4" />,
      conditional: true,
    },
    {
      id: 'imported',
      label: 'Đề đã nhập',
      count: counts.imported,
      icon: <FileJson className="h-4 w-4" />,
      conditional: true,
    },
    {
      id: 'locked',
      label: 'Có mật khẩu',
      count: counts.locked,
      icon: <Lock className="h-4 w-4" />,
      conditional: true,
    },
  ];

  const visibleCategories = categoryItems.filter(
    (item) => !item.conditional || item.count > 0 || categoryFilter === item.id
  );

  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      {/* Mobile Compact Strip */}
      <div className="space-y-3 lg:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {visibleCategories.map((cat) => {
            const isActive = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryFilterChange(cat.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-teal-600 bg-teal-600 text-white shadow-xs dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                    : 'border-[#DCE6E3] bg-white text-[#4B635E] hover:border-teal-400 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    isActive
                      ? 'bg-white/20 text-current'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subjectCounts.length > 1 ? (
            <select
              value={selectedSubject}
              onChange={(e) => onSubjectChange(e.target.value)}
              aria-label="Lọc theo môn học"
              className="h-9 flex-1 rounded-xl border border-[#DCE6E3] bg-white px-3 text-xs font-semibold text-[#0D1F1C] focus:border-teal-600 focus:outline-none dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100"
            >
              <option value="ALL">Tất cả môn ({counts.all})</option>
              {subjectCounts.map((s) => (
                <option key={s.subject} value={s.subject}>
                  {s.subject} ({s.count})
                </option>
              ))}
            </select>
          ) : null}

          <form onSubmit={handleQuickSubmit} className="flex flex-1 items-center gap-1.5 sm:flex-initial">
            <input
              type="text"
              maxLength={6}
              value={quickCode}
              onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
              placeholder="Mã #6 ký tự"
              aria-label="Nhập nhanh mã đề 6 ký tự"
              className="h-9 w-full min-w-[120px] rounded-xl border border-[#DCE6E3] bg-white px-3 font-mono text-xs text-[#0D1F1C] uppercase placeholder:text-[#7A928D] focus:border-teal-600 focus:outline-none dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950"
            >
              <span>Mở</span>
            </button>
          </form>
        </div>
      </div>

      {/* Desktop Sticky Sidebar */}
      <div className="hidden space-y-4 lg:block">
        <div className="rounded-2xl border border-[#DCE6E3] bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-[#111827]">
          <p className="px-2 pb-2 text-xs font-bold text-[#7A928D] dark:text-slate-400">
            Danh mục học tập
          </p>
          <div className="space-y-1">
            {visibleCategories.map((cat) => {
              const isActive = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryFilterChange(cat.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#CCFBF1] text-[#0F766E] font-bold dark:bg-teal-500/15 dark:text-teal-300'
                      : 'text-[#4B635E] hover:bg-[#EFF6F5] hover:text-[#0D1F1C] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {cat.icon}
                    <span>{cat.label}</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      isActive
                        ? 'bg-teal-600/15 text-[#0F766E] dark:bg-teal-400/20 dark:text-teal-200'
                        : 'bg-[#F2F6F5] text-[#7A928D] dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="px-2 pt-4 pb-2 text-xs font-bold text-[#7A928D] dark:text-slate-400">
            Môn học
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSubjectChange('ALL')}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold transition-colors ${
                selectedSubject === 'ALL'
                  ? 'bg-[#CCFBF1] text-[#0F766E] font-bold dark:bg-teal-500/15 dark:text-teal-300'
                  : 'text-[#4B635E] hover:bg-[#EFF6F5] hover:text-[#0D1F1C] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
                <span>Tất cả môn</span>
              </span>
              <span className="rounded-full bg-[#F2F6F5] px-2 py-0.5 font-mono text-[11px] text-[#7A928D] dark:bg-slate-800 dark:text-slate-400">
                {counts.all}
              </span>
            </button>

            {subjectCounts.map((s) => {
              const isActive = selectedSubject === s.subject;
              return (
                <button
                  key={s.subject}
                  type="button"
                  onClick={() => onSubjectChange(s.subject)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#CCFBF1] text-[#0F766E] font-bold dark:bg-teal-500/15 dark:text-teal-300'
                      : 'text-[#4B635E] hover:bg-[#EFF6F5] hover:text-[#0D1F1C] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    <span className="truncate">{s.subject}</span>
                  </span>
                  <span className="rounded-full bg-[#F2F6F5] px-2 py-0.5 font-mono text-[11px] text-[#7A928D] dark:bg-slate-800 dark:text-slate-400">
                    {s.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleQuickSubmit}
          className="rounded-2xl border border-[#DCE6E3] bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-[#111827]"
        >
          <label
            htmlFor="sidebar-quick-code"
            className="mb-2 block text-xs font-bold text-[#7A928D] dark:text-slate-400"
          >
            Vào nhanh bằng mã đề
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="sidebar-quick-code"
              type="text"
              maxLength={6}
              value={quickCode}
              onChange={(e) => setQuickCode(e.target.value.toUpperCase())}
              placeholder="VD: YR63A5"
              className="h-9 w-full rounded-xl border border-[#DCE6E3] bg-[#F8FAFA] px-2.5 font-mono text-xs text-[#0D1F1C] uppercase placeholder:text-[#7A928D] focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              aria-label="Mở nhanh bằng mã đề"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-teal-600 px-3 text-xs font-bold text-white transition-colors hover:bg-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </aside>
  );
};
