import React from 'react';
import { ChevronDown, Filter, Globe, Lock, Search, X } from 'lucide-react';

export type LockFilter = 'all' | 'public' | 'locked';

interface ExamFilterBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedSubject: string;
  onSubjectChange: (val: string) => void;
  subjects: string[];
  lockFilter: LockFilter;
  onLockFilterChange: (val: LockFilter) => void;
  onQuickOpenCode: (code: string) => void;
}

export const ExamFilterBar: React.FC<ExamFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedSubject,
  onSubjectChange,
  subjects,
  lockFilter,
  onLockFilterChange,
  onQuickOpenCode,
}) => {
  const trimmed = searchQuery.trim();
  const looksLikeShortCode = /^[A-Za-z0-9]{6}$/.test(trimmed);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && looksLikeShortCode) {
                onQuickOpenCode(trimmed.toUpperCase());
              }
            }}
            placeholder="Tìm theo tên đề, tên người tạo hoặc nhập mã đề 6 ký tự (VD: DEMO01)..."
            aria-label="Tìm kiếm đề thi"
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-24 pl-10 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />
          {searchQuery ? (
            <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
              {looksLikeShortCode ? (
                <button
                  type="button"
                  onClick={() => onQuickOpenCode(trimmed.toUpperCase())}
                  className="cursor-pointer rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
                >
                  Mở mã
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Subject Dropdown */}
        <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <div className="relative min-w-[180px] flex-1 sm:flex-initial">
            <Filter
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <select
              value={selectedSubject}
              onChange={(e) => onSubjectChange(e.target.value)}
              aria-label="Lọc theo môn học"
              className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-9 text-sm font-medium text-slate-700 transition-colors focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            >
              <option value="ALL">Tất cả môn học</option>
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
          </div>

          {/* Lock Status Segmented Filter */}
          <div
            className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-slate-50 p-1"
            role="group"
            aria-label="Lọc theo trạng thái mật khẩu"
          >
            <button
              type="button"
              onClick={() => onLockFilterChange('all')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                lockFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => onLockFilterChange('public')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                lockFilter === 'public'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Công khai</span>
            </button>
            <button
              type="button"
              onClick={() => onLockFilterChange('locked')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                lockFilter === 'locked'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Có mật khẩu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
