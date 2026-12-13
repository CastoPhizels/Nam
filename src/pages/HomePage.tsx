import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cloud,
  FileJson,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { ExamFilterBar, type LockFilter } from '../components/home/ExamFilterBar';
import { ExamCard } from '../components/home/ExamCard';
import { loadExamSession } from '../lib/storage';
import type { ExamCatalogItem } from '../types/exam';

interface HomePageProps {
  catalogItems: ExamCatalogItem[];
  loadingCatalog: boolean;
  cloudStatus: {
    schemaNotInitialized: boolean;
    errorMessage: string | null;
  };
  onRefreshCatalog: () => void;
  onSelectExamItem: (item: ExamCatalogItem) => void;
  onOpenByShortCode: (shortCode: string) => void;
  onOpenImportModal: () => void;
  onOpenAiGeneratorModal?: () => void;
  onDeleteImported: (examId: string) => void;
  onPublishImported?: (examId: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  catalogItems,
  loadingCatalog,
  cloudStatus,
  onRefreshCatalog,
  onSelectExamItem,
  onOpenByShortCode,
  onOpenImportModal,
  onOpenAiGeneratorModal,
  onDeleteImported,
  onPublishImported,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [lockFilter, setLockFilter] = useState<LockFilter>('all');

  const subjects = useMemo(() => {
    const set = new Set<string>();
    for (const item of catalogItems) {
      if (item.subject) set.add(item.subject);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [catalogItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (selectedSubject !== 'ALL' && item.subject !== selectedSubject) return false;
      if (lockFilter === 'public' && item.isLocked) return false;
      if (lockFilter === 'locked' && !item.isLocked) return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.shortCode.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q)
      );
    });
  }, [catalogItems, lockFilter, searchQuery, selectedSubject]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  Azonam 1.0
                </span>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 ring-1 ring-teal-200">
                  THPT 2025
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Engine luyện thi tách biệt JSON · Chống học vẹt Đúng/Sai
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:border-teal-400 hover:bg-slate-50"
            >
              <FileJson className="h-4 w-4 text-teal-600" />
              <span>Import / Dán JSON</span>
            </button>

            {onOpenAiGeneratorModal ? (
              <button
                type="button"
                onClick={onOpenAiGeneratorModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <Wand2 className="h-4 w-4" />
                <span>Tạo đề AI từ Ảnh / PDF</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>Tích hợp đảo từ khóa Đúng/Sai 50/50 chống học vẹt</span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Luyện đề thông minh, hiểu sâu bản chất thay vì nhớ máy móc đáp án.
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                Hỗ trợ trọn vẹn 3 dạng câu hỏi chuẩn cấu trúc mới (Trắc nghiệm ABCD, Đúng/Sai 4 ý chấm điểm bậc thang, Trả lời ngắn), hiển thị công thức Toán–Lý–Hóa bằng KaTeX và kho đề chung bảo mật mật khẩu chống soi F12.
              </p>
            </div>

            {/* Feature Pills Card */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-700">
                  <Sparkles className="h-4 w-4" />
                  <span>Chống học vẹt</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Tự đảo ngẫu nhiên từ khóa mệnh đề Đúng/Sai và gạch chân từ bị sửa trong lời giải.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Bảo mật đáp án RLS</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Đề khóa mật khẩu xác thực qua Supabase RPC, chặn mở F12 xem trước JSON câu hỏi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        {/* Cloud Notice if schema.sql not yet executed */}
        {cloudStatus.schemaNotInitialized ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Kho đề đám mây Supabase chưa khởi tạo bảng/RPC:</strong> Hãy chạy file{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                  supabase/schema.sql
                </code>{' '}
                trong Supabase SQL Editor để kích hoạt đăng đề & mở khóa đề chung. Kho đề mẫu cục bộ và Import JSON vẫn hoạt động bình thường.
              </span>
            </div>
            <button
              type="button"
              onClick={onRefreshCatalog}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Kiểm tra lại</span>
            </button>
          </div>
        ) : cloudStatus.errorMessage ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
            <span>{cloudStatus.errorMessage}</span>
            <button
              type="button"
              onClick={onRefreshCatalog}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-800 hover:bg-rose-100"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Thử lại</span>
            </button>
          </div>
        ) : null}

        {/* Search & Filter Bar */}
        <ExamFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedSubject={selectedSubject}
          onSubjectChange={setSelectedSubject}
          subjects={subjects}
          lockFilter={lockFilter}
          onLockFilterChange={setLockFilter}
          onQuickOpenCode={onOpenByShortCode}
        />

        {/* Section Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-slate-800">
              Danh sách đề thi ({filteredItems.length})
            </h2>
          </div>

          <button
            type="button"
            onClick={onRefreshCatalog}
            disabled={loadingCatalog}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
            <span>Làm mới kho đề</span>
          </button>
        </div>

        {/* Exam Cards Grid */}
        {loadingCatalog && catalogItems.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <p className="text-sm font-bold text-slate-800">
              Không tìm thấy đề thi phù hợp với bộ lọc hiện tại
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Thử xóa bộ lọc, nhập mã đề 6 ký tự, hoặc sử dụng nút Import JSON / Tạo đề AI từ Ảnh & PDF.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const saved = loadExamSession(item.id);
              const hasProgress = Boolean(saved && !saved.submittedAt);
              return (
                <ExamCard
                  key={`${item.source}-${item.id}`}
                  item={item}
                  hasSavedProgress={hasProgress}
                  onSelect={onSelectExamItem}
                  onDeleteImported={item.source === 'imported' ? onDeleteImported : undefined}
                  onPublishImported={item.source === 'imported' ? onPublishImported : undefined}
                />
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
