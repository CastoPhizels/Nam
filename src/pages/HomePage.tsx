import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronsDownUp,
  ChevronsUpDown,
  FileJson,
  FlaskConical,
  LayoutGrid,
  List,
  Moon,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  Wand2,
  X,
} from 'lucide-react';
import {
  HomeSidebar,
  type SidebarCategoryFilter,
  type SidebarCounts,
  type SubjectCountItem,
} from '../components/home/HomeSidebar';
import { ExamSpotlightCard } from '../components/home/ExamSpotlightCard';
import { ExamChapterGroup } from '../components/home/ExamChapterGroup';
import { classifyExamCategory, organizeExamCatalog } from '../lib/examGrouping';
import {
  loadCatalogViewMode,
  loadExamSession,
  saveCatalogViewMode,
} from '../lib/storage';
import type { CatalogViewMode, ExamCatalogItem, ThemeMode } from '../types/exam';

interface HomePageProps {
  catalogItems: ExamCatalogItem[];
  loadingCatalog: boolean;
  cloudStatus: {
    schemaNotInitialized: boolean;
    errorMessage: string | null;
  };
  theme: ThemeMode;
  onToggleTheme: () => void;
  isAdminMode: boolean;
  onToggleAdminMode: () => void;
  onRefreshCatalog: () => void;
  onSelectExamItem: (item: ExamCatalogItem) => void;
  onOpenByShortCode: (shortCode: string) => void;
  onOpenImportModal: () => void;
  onOpenAiGeneratorModal?: () => void;
  onDeleteImported: (examId: string) => void;
  onPublishImported?: (examId: string) => void;
  onRequestAdminDeleteCloud: (item: ExamCatalogItem) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  catalogItems,
  loadingCatalog,
  cloudStatus,
  theme,
  onToggleTheme,
  isAdminMode,
  onToggleAdminMode,
  onRefreshCatalog,
  onSelectExamItem,
  onOpenByShortCode,
  onOpenImportModal,
  onOpenAiGeneratorModal,
  onDeleteImported,
  onPublishImported,
  onRequestAdminDeleteCloud,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState<SidebarCategoryFilter>('all');
  const [viewMode, setViewMode] = useState<CatalogViewMode>(() => loadCatalogViewMode());
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [adminBannerDismissed, setAdminBannerDismissed] = useState(false);

  const progressMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const item of catalogItems) {
      const saved = loadExamSession(item.id);
      map.set(item.id, Boolean(saved && !saved.submittedAt));
    }
    return map;
  }, [catalogItems]);

  const hasSavedProgress = (examId: string) => progressMap.get(examId) ?? false;

  const sidebarCounts: SidebarCounts = useMemo(() => {
    let comprehensive = 0;
    let topic = 0;
    let inProgress = 0;
    let imported = 0;
    let locked = 0;

    for (const item of catalogItems) {
      if (classifyExamCategory(item) === 'comprehensive') {
        comprehensive += 1;
      } else {
        topic += 1;
      }
      if (progressMap.get(item.id)) inProgress += 1;
      if (item.source === 'imported') imported += 1;
      if (item.isLocked) locked += 1;
    }

    return {
      all: catalogItems.length,
      comprehensive,
      topic,
      inProgress,
      imported,
      locked,
    };
  }, [catalogItems, progressMap]);

  const subjectCounts: SubjectCountItem[] = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of catalogItems) {
      const subj = item.subject?.trim() || 'Tổng hợp';
      map.set(subj, (map.get(subj) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([subject, count]) => ({ subject, count }))
      .sort((a, b) => a.subject.localeCompare(b.subject, 'vi'));
  }, [catalogItems]);

  const totalQuestionCount = useMemo(
    () => catalogItems.reduce((sum, item) => sum + (item.questionCount || 0), 0),
    [catalogItems]
  );

  // Organize full catalog first so prefix/group inference works consistently across filters
  const organizedAll = useMemo(() => organizeExamCatalog(catalogItems), [catalogItems]);

  const filteredOrganized = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matchesEntry = (entry: (typeof organizedAll.allClassified)[number]) => {
      const { item } = entry;
      if (selectedSubject !== 'ALL' && (item.subject?.trim() || 'Tổng hợp') !== selectedSubject) {
        return false;
      }
      if (categoryFilter === 'comprehensive' && entry.category !== 'comprehensive') return false;
      if (categoryFilter === 'topic' && entry.category !== 'topic') return false;
      if (categoryFilter === 'in_progress' && !progressMap.get(item.id)) return false;
      if (categoryFilter === 'imported' && item.source !== 'imported') return false;
      if (categoryFilter === 'locked' && !item.isLocked) return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        entry.displayTitle.toLowerCase().includes(q) ||
        entry.groupName.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.shortCode.toLowerCase().includes(q)
      );
    };

    const spotlight = organizedAll.spotlight.filter(matchesEntry);
    const chapterGroups = organizedAll.chapterGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(matchesEntry),
      }))
      .filter((group) => group.items.length > 0);

    return { spotlight, chapterGroups };
  }, [categoryFilter, organizedAll, progressMap, searchQuery, selectedSubject]);

  const totalFilteredCount =
    filteredOrganized.spotlight.length +
    filteredOrganized.chapterGroups.reduce((sum, g) => sum + g.items.length, 0);

  const trimmedQuery = searchQuery.trim();
  const looksLikeShortCode = /^[A-Za-z0-9]{6}$/.test(trimmedQuery);

  const handleViewModeChange = (mode: CatalogViewMode) => {
    setViewMode(mode);
    saveCatalogViewMode(mode);
  };

  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const allGroupsCollapsed =
    filteredOrganized.chapterGroups.length > 0 &&
    filteredOrganized.chapterGroups.every((g) => collapsedGroups[g.id]);

  const handleToggleAllGroups = () => {
    if (allGroupsCollapsed) {
      setCollapsedGroups({});
    } else {
      const next: Record<string, boolean> = {};
      for (const g of filteredOrganized.chapterGroups) {
        next[g.id] = true;
      }
      setCollapsedGroups(next);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F6F5] text-[#0D1F1C] dark:bg-[#090E17] dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#DCE6E3] bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#111827]/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-xs">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-[#0D1F1C] dark:text-white">
                  Azonam 1.1
                </span>
                <span className="rounded-md bg-[#CCFBF1] px-2 py-0.5 text-[11px] font-bold text-[#0F766E] dark:bg-teal-500/15 dark:text-teal-300">
                  THPT 2025
                </span>
              </div>
              <p className="text-xs text-[#7A928D] dark:text-slate-400">
                Phòng luyện đề tách biệt JSON · Chống học vẹt Đúng/Sai 50/50
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Switcher */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'
              }
              title={
                theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'
              }
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#DCE6E3] bg-white text-[#4B635E] transition-colors hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-teal-400 dark:hover:text-teal-300"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Admin Mode Toggle (Cách 1) */}
            <button
              type="button"
              onClick={() => {
                setAdminBannerDismissed(false);
                onToggleAdminMode();
              }}
              aria-pressed={isAdminMode}
              title="Bật/tắt chế độ Quản trị để hiện nút Xóa bài trên Kho chung"
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                isAdminMode
                  ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'border-[#DCE6E3] bg-white text-[#4B635E] hover:border-slate-300 hover:text-[#0D1F1C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{isAdminMode ? 'Quản trị: Đang bật' : 'Quản trị'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#DCE6E3] bg-white px-3.5 text-xs font-bold text-[#0D1F1C] shadow-2xs transition-colors hover:border-teal-500 hover:bg-[#EFF6F5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal-500 dark:hover:bg-slate-700"
            >
              <FileJson className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <span>Nhập JSON</span>
            </button>

            {onOpenAiGeneratorModal ? (
              <button
                type="button"
                onClick={onOpenAiGeneratorModal}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <Wand2 className="h-4 w-4" />
                <span>Tạo đề AI từ Ảnh / PDF</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Compact Architectural Hero Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-5">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#072923] to-[#0D3D35] px-6 py-5 text-white shadow-sm dark:from-[#0F172A] dark:to-[#1E293B]">
          {/* Subtle Molecular Hexagonal Lattice */}
          <svg
            aria-hidden="true"
            viewBox="0 0 300 200"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="pointer-events-none absolute -top-6 -right-4 h-52 w-80 text-teal-200 opacity-10"
          >
            <polygon points="90,20 130,43 130,89 90,112 50,89 50,43" />
            <polygon points="170,20 210,43 210,89 170,112 130,89 130,43" />
            <polygon points="130,89 170,112 170,158 130,181 90,158 90,112" />
            <polygon points="210,89 250,112 250,158 210,181 170,158 170,112" />
          </svg>

          <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                Kho học liệu & luyện đề tự động bóc tách theo chuyên đề
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200/85 sm:text-sm">
                Tách riêng đề tổng hợp trọng tâm và gom nhóm chuyên đề gọn gàng, hỗ trợ hiển thị công thức KaTeX và bảo mật đáp án RLS chống soi F12.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <div className="min-w-[116px] rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-xs">
                <div className="font-mono text-xl font-bold text-teal-300">
                  {catalogItems.length}
                </div>
                <div className="text-[11px] text-slate-200/80">Đề hiện có</div>
              </div>
              <div className="min-w-[116px] rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-xs">
                <div className="font-mono text-xl font-bold text-teal-300">
                  {totalQuestionCount}
                </div>
                <div className="text-[11px] text-slate-200/80">Tổng số câu hỏi</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Shell */}
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5">
        {/* Cloud Status Banners */}
        {cloudStatus.schemaNotInitialized ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-100">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Kho đề đám mây Supabase chưa khởi tạo hoặc chưa cập nhật RPC:</strong> Hãy chạy file{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900/60">
                  supabase/schema.sql
                </code>{' '}
                trong Supabase SQL Editor.
              </span>
            </div>
            <button
              type="button"
              onClick={onRefreshCatalog}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Kiểm tra lại</span>
            </button>
          </div>
        ) : cloudStatus.errorMessage ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
            <span>{cloudStatus.errorMessage}</span>
            <button
              type="button"
              onClick={onRefreshCatalog}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : null}

        {/* Admin Mode Slim Helper Banner */}
        {isAdminMode && !adminBannerDismissed ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-2.5 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>
                Chế độ Quản trị đang bật — bấm biểu tượng thùng rác trên bất kỳ đề Kho chung nào để xóa (yêu cầu mật khẩu Admin).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAdminBannerDismissed(true)}
              aria-label="Ẩn thông báo quản trị"
              className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}

        {/* 2-Column Workspace Hub */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[256px_minmax(0,1fr)]">
          <HomeSidebar
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            counts={sidebarCounts}
            selectedSubject={selectedSubject}
            onSubjectChange={setSelectedSubject}
            subjectCounts={subjectCounts}
            onQuickOpenCode={onOpenByShortCode}
          />

          <div className="min-w-0 space-y-6">
            {/* Search & View Switcher Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE6E3] bg-white p-2.5 shadow-2xs dark:border-slate-800 dark:bg-[#111827]">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7A928D]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && looksLikeShortCode) {
                      onOpenByShortCode(trimmedQuery.toUpperCase());
                    }
                  }}
                  placeholder="Tìm nhanh chuyên đề (Polymer, Điện phân...), tên đề hoặc mã #..."
                  aria-label="Tìm kiếm đề thi"
                  className="h-10 w-full rounded-xl border border-transparent bg-[#F8FAFA] pr-20 pl-9 text-sm text-[#0D1F1C] transition-colors placeholder:text-[#7A928D] focus:border-teal-600 focus:bg-white focus:outline-none dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-800"
                />
                {searchQuery ? (
                  <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
                    {looksLikeShortCode ? (
                      <button
                        type="button"
                        onClick={() => onOpenByShortCode(trimmedQuery.toUpperCase())}
                        className="cursor-pointer rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-teal-700"
                      >
                        Mở mã
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRefreshCatalog}
                  disabled={loadingCatalog}
                  title="Làm mới danh sách đề"
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#DCE6E3] bg-[#F8FAFA] px-3 text-xs font-semibold text-[#4B635E] transition-colors hover:border-teal-500 hover:text-[#0D1F1C] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Làm mới</span>
                </button>

                {/* View Mode Toggle: Compact List vs Clean Cards */}
                <div
                  className="inline-flex h-10 items-center rounded-xl border border-[#DCE6E3] bg-[#F8FAFA] p-1 dark:border-slate-700 dark:bg-slate-800"
                  role="group"
                  aria-label="Chế độ hiển thị danh sách"
                >
                  <button
                    type="button"
                    onClick={() => handleViewModeChange('list')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      viewMode === 'list'
                        ? 'bg-white text-[#0D1F1C] shadow-2xs dark:bg-slate-900 dark:text-white'
                        : 'text-[#4B635E] hover:text-[#0D1F1C] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>Bảng gọn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleViewModeChange('grid')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-white text-[#0D1F1C] shadow-2xs dark:bg-slate-900 dark:text-white'
                        : 'text-[#4B635E] hover:text-[#0D1F1C] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Thẻ gọn</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Loading Skeleton */}
            {loadingCatalog && catalogItems.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-2xl border border-[#DCE6E3] bg-white dark:border-slate-800 dark:bg-[#111827]"
                  />
                ))}
              </div>
            ) : totalFilteredCount === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#B8CCC7] bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#111827]">
                <p className="text-sm font-bold text-[#0D1F1C] dark:text-slate-100">
                  Không tìm thấy bài học hoặc đề thi phù hợp
                </p>
                <p className="mt-1 text-xs text-[#7A928D] dark:text-slate-400">
                  Thử xóa bộ lọc bên trái, nhập mã đề 6 ký tự, hoặc sử dụng Nhập JSON / Tạo đề AI.
                </p>
              </div>
            ) : (
              <>
                {/* Tier 1: Spotlight Comprehensive Exams */}
                {filteredOrganized.spotlight.length > 0 ? (
                  <section className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-sm font-extrabold tracking-tight text-[#0D1F1C] dark:text-slate-100">
                        Đề Tổng Hợp Trọng Tâm ({filteredOrganized.spotlight.length})
                      </h2>
                      <span className="text-xs text-[#7A928D] dark:text-slate-400">
                        Đề ôn tập diện rộng & thi thử
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {filteredOrganized.spotlight.map((entry) => (
                        <ExamSpotlightCard
                          key={`${entry.item.source}-${entry.item.id}`}
                          classified={entry}
                          hasSavedProgress={hasSavedProgress(entry.item.id)}
                          isAdminMode={isAdminMode}
                          onSelect={onSelectExamItem}
                          onDeleteImported={onDeleteImported}
                          onPublishImported={onPublishImported}
                          onRequestAdminDeleteCloud={onRequestAdminDeleteCloud}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}

                {/* Tier 2: Collapsible Chapter / Topic Accordions */}
                {filteredOrganized.chapterGroups.length > 0 ? (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-extrabold tracking-tight text-[#0D1F1C] dark:text-slate-100">
                        Luyện Theo Chuyên Đề & Bộ Đề ({filteredOrganized.chapterGroups.length} nhóm)
                      </h2>
                      {filteredOrganized.chapterGroups.length >= 2 ? (
                        <button
                          type="button"
                          onClick={handleToggleAllGroups}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#4B635E] hover:bg-white hover:text-[#0D1F1C] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          {allGroupsCollapsed ? (
                            <>
                              <ChevronsUpDown className="h-3.5 w-3.5" />
                              <span>Mở tất cả</span>
                            </>
                          ) : (
                            <>
                              <ChevronsDownUp className="h-3.5 w-3.5" />
                              <span>Thu gọn tất cả</span>
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>

                    <div className="space-y-4">
                      {filteredOrganized.chapterGroups.map((group) => (
                        <ExamChapterGroup
                          key={group.id}
                          group={group}
                          viewMode={viewMode}
                          isCollapsed={Boolean(collapsedGroups[group.id])}
                          onToggleCollapse={() => toggleGroupCollapse(group.id)}
                          isAdminMode={isAdminMode}
                          hasProgressCheck={hasSavedProgress}
                          onSelect={onSelectExamItem}
                          onDeleteImported={onDeleteImported}
                          onPublishImported={onPublishImported}
                          onRequestAdminDeleteCloud={onRequestAdminDeleteCloud}
                        />
                      ))}
                    </div>
                  </section>
                ) : null}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
