import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { HomePage } from './pages/HomePage';
import { ExamRoomPage } from './pages/ExamRoomPage';
import { ImportJsonModal } from './components/home/ImportJsonModal';
import { UnlockPasswordModal } from './components/home/UnlockPasswordModal';
import { ExamSetupModal } from './components/exam/ExamSetupModal';
import { AiGeneratorModal } from './components/home/AiGeneratorModal';
import { PublishExamModal } from './components/home/PublishExamModal';
import { AdminDeleteExamModal } from './components/home/AdminDeleteExamModal';
import { fetchLocalExamByFile, fetchLocalExamCatalog } from './services/localExamService';
import {
  fetchCloudExamMetaByCode,
  fetchPublicCloudExams,
  unlockCloudExam,
} from './services/supabaseService';
import { createExamSession } from './lib/examEngine';
import { collectExistingGroupNames } from './lib/examGrouping';
import {
  cacheUnlockedCloudExam,
  clearAdminSessionPassword,
  clearExamSession,
  getCachedUnlockedCloudExam,
  loadExamSession,
  loadImportedExams,
  loadThemeMode,
  removeImportedExam,
  saveExamSession,
  saveImportedExam,
  saveThemeMode,
} from './lib/storage';
import type {
  ActiveExamSession,
  AzonamExam,
  ExamCatalogItem,
  ExamSessionConfig,
  ThemeMode,
} from './types/exam';

function parseShortCodeFromPathname(pathname: string): string | null {
  const match = pathname.match(/^\/exam\/([A-Za-z0-9_-]+)\/?$/);
  return match ? match[1].toUpperCase() : null;
}

export const App: React.FC = () => {
  const [cloudItems, setCloudItems] = useState<ExamCatalogItem[]>([]);
  const [localItems, setLocalItems] = useState<ExamCatalogItem[]>([]);
  const [importedEntries, setImportedEntries] = useState(() => loadImportedExams());
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [cloudStatus, setCloudStatus] = useState<{
    schemaNotInitialized: boolean;
    errorMessage: string | null;
  }>({ schemaNotInitialized: false, errorMessage: null });

  // Modals & Active Exam States
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [cloudExamToDelete, setCloudExamToDelete] = useState<ExamCatalogItem | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [examToPublish, setExamToPublish] = useState<AzonamExam | null>(null);
  const [lockedExamPrompt, setLockedExamPrompt] = useState<ExamCatalogItem | null>(null);
  const [setupTarget, setSetupTarget] = useState<{
    exam: AzonamExam;
    shortCode?: string;
  } | null>(null);

  const [activeRoom, setActiveRoom] = useState<{
    exam: AzonamExam;
    session: ActiveExamSession;
    shortCode?: string;
  } | null>(null);

  const [globalError, setGlobalError] = useState<string | null>(null);
  const [toastSuccess, setToastSuccess] = useState<string | null>(null);
  const [resolvingRoute, setResolvingRoute] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveThemeMode(theme);
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleToggleAdminMode = useCallback(() => {
    setIsAdminMode((prev) => {
      const next = !prev;
      if (!next) {
        clearAdminSessionPassword();
      }
      return next;
    });
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    const [localRes, cloudRes] = await Promise.allSettled([
      fetchLocalExamCatalog(),
      fetchPublicCloudExams(),
    ]);

    if (localRes.status === 'fulfilled') {
      setLocalItems(localRes.value);
    }
    if (cloudRes.status === 'fulfilled') {
      setCloudItems(cloudRes.value.items);
      setCloudStatus({
        schemaNotInitialized: cloudRes.value.schemaNotInitialized,
        errorMessage: cloudRes.value.errorMessage,
      });
    }
    setImportedEntries(loadImportedExams());
    setLoadingCatalog(false);
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const allCatalogItems = useMemo(
    () => [...importedEntries.map((e) => e.meta), ...cloudItems, ...localItems],
    [cloudItems, importedEntries, localItems]
  );

  const existingGroups = useMemo(
    () => collectExistingGroupNames(allCatalogItems),
    [allCatalogItems]
  );

  const navigateUrl = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
  };

  const openExamSetupOrResume = useCallback((exam: AzonamExam, shortCode?: string) => {
    setGlobalError(null);
    setSetupTarget({ exam, shortCode });
  }, []);

  const handleSelectCatalogItem = useCallback(
    async (item: ExamCatalogItem) => {
      setGlobalError(null);
      try {
        if (item.source === 'imported') {
          const found = loadImportedExams().find((x) => x.exam.id === item.id);
          if (!found) throw new Error('Không tìm thấy dữ liệu đề đã nhập trong bộ nhớ trình duyệt.');
          openExamSetupOrResume(found.exam, item.shortCode);
          return;
        }

        if (item.source === 'local') {
          if (!item.localFile) throw new Error('Thiếu đường dẫn file đề mẫu.');
          setResolvingRoute(true);
          const exam = await fetchLocalExamByFile(item.localFile);
          setResolvingRoute(false);
          navigateUrl(`/exam/${item.shortCode}`);
          openExamSetupOrResume(exam, item.shortCode);
          return;
        }

        // Cloud exam
        const cached =
          getCachedUnlockedCloudExam(item.id) || getCachedUnlockedCloudExam(item.shortCode);
        if (cached) {
          navigateUrl(`/exam/${item.shortCode}`);
          openExamSetupOrResume(cached, item.shortCode);
          return;
        }

        if (item.isLocked) {
          navigateUrl(`/exam/${item.shortCode}`);
          setLockedExamPrompt(item);
          return;
        }

        setResolvingRoute(true);
        const unlocked = await unlockCloudExam(item.id, null);
        cacheUnlockedCloudExam(item.id, unlocked);
        cacheUnlockedCloudExam(item.shortCode, unlocked);
        setResolvingRoute(false);
        navigateUrl(`/exam/${item.shortCode}`);
        openExamSetupOrResume(unlocked, item.shortCode);
      } catch (err) {
        setResolvingRoute(false);
        setGlobalError(err instanceof Error ? err.message : 'Không thể tải đề thi.');
      }
    },
    [openExamSetupOrResume]
  );

  const handleOpenByShortCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return;
      setGlobalError(null);

      // 1. Search loaded catalog (imported, cloud, local)
      const localMatch = [
        ...loadImportedExams().map((e) => e.meta),
        ...cloudItems,
        ...localItems,
      ].find((i) => i.shortCode.toUpperCase() === code);

      if (localMatch) {
        await handleSelectCatalogItem(localMatch);
        return;
      }

      // 2. Query Supabase directly by short_code
      setResolvingRoute(true);
      try {
        const localCatalog = await fetchLocalExamCatalog().catch(() => []);
        const foundInLocal = localCatalog.find((i) => i.shortCode.toUpperCase() === code);
        if (foundInLocal) {
          setResolvingRoute(false);
          await handleSelectCatalogItem(foundInLocal);
          return;
        }

        const cloudMeta = await fetchCloudExamMetaByCode(code);
        setResolvingRoute(false);
        if (!cloudMeta) {
          setGlobalError(`Không tìm thấy đề thi nào có mã #${code}.`);
          return;
        }
        await handleSelectCatalogItem(cloudMeta);
      } catch (err) {
        setResolvingRoute(false);
        setGlobalError(err instanceof Error ? err.message : `Lỗi khi mở mã đề #${code}.`);
      }
    },
    [cloudItems, handleSelectCatalogItem, localItems]
  );

  // Handle direct link `/exam/:shortCode` on initial page load & browser Back/Forward
  useEffect(() => {
    const checkInitialRoute = () => {
      const code = parseShortCodeFromPathname(window.location.pathname);
      if (code) {
        handleOpenByShortCode(code);
      } else {
        setActiveRoom(null);
        setSetupTarget(null);
      }
    };

    checkInitialRoute();
    window.addEventListener('popstate', checkInitialRoute);
    return () => window.removeEventListener('popstate', checkInitialRoute);
    // Run once after mount for deep link handling
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartNewSession = (config: ExamSessionConfig) => {
    if (!setupTarget) return;
    clearExamSession(setupTarget.exam.id);
    const nextSession = createExamSession(setupTarget.exam, config, setupTarget.shortCode);
    saveExamSession(nextSession);
    setActiveRoom({
      exam: setupTarget.exam,
      session: nextSession,
      shortCode: setupTarget.shortCode,
    });
    setSetupTarget(null);
  };

  const handleResumeSession = () => {
    if (!setupTarget) return;
    const saved = loadExamSession(setupTarget.exam.id);
    if (!saved) return;
    setActiveRoom({
      exam: setupTarget.exam,
      session: saved,
      shortCode: setupTarget.shortCode,
    });
    setSetupTarget(null);
  };

  const handleBackHome = () => {
    setActiveRoom(null);
    setSetupTarget(null);
    navigateUrl('/');
    setImportedEntries(loadImportedExams());
  };

  return (
    <>
      {/* Global Error Toast */}
      {globalError ? (
        <div
          role="alert"
          className="fixed top-4 right-4 z-50 flex max-w-md items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900 shadow-lg dark:border-rose-900/60 dark:bg-rose-950 dark:text-rose-100"
        >
          <span>{globalError}</span>
          <button
            type="button"
            onClick={() => setGlobalError(null)}
            className="cursor-pointer rounded-md px-2 py-1 text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900"
          >
            Đóng
          </button>
        </div>
      ) : null}

      {/* Global Success Toast */}
      {toastSuccess ? (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-950 shadow-lg dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{toastSuccess}</span>
        </div>
      ) : null}

      {/* Deep-link loading overlay */}
      {resolvingRoute ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5 text-sm font-bold text-slate-800 shadow-xl dark:border dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600 dark:text-teal-400" />
            <span>Đang tải đề thi...</span>
          </div>
        </div>
      ) : null}

      {activeRoom ? (
        <ExamRoomPage
          exam={activeRoom.exam}
          initialSession={activeRoom.session}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onBackHome={handleBackHome}
          onRequestRetake={() =>
            setSetupTarget({ exam: activeRoom.exam, shortCode: activeRoom.shortCode })
          }
        />
      ) : (
        <HomePage
          catalogItems={allCatalogItems}
          loadingCatalog={loadingCatalog}
          cloudStatus={cloudStatus}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isAdminMode={isAdminMode}
          onToggleAdminMode={handleToggleAdminMode}
          onRefreshCatalog={refreshCatalog}
          onSelectExamItem={handleSelectCatalogItem}
          onOpenByShortCode={handleOpenByShortCode}
          onOpenImportModal={() => setImportModalOpen(true)}
          onOpenAiGeneratorModal={() => setAiModalOpen(true)}
          onDeleteImported={(examId) => {
            removeImportedExam(examId);
            clearExamSession(examId);
            setImportedEntries(loadImportedExams());
          }}
          onPublishImported={(examId) => {
            const found = loadImportedExams().find((e) => e.exam.id === examId);
            if (found) setExamToPublish(found.exam);
          }}
          onRequestAdminDeleteCloud={(item) => setCloudExamToDelete(item)}
        />
      )}

      {/* Import / Paste JSON Modal */}
      <ImportJsonModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImportSuccess={(exam, startImmediately) => {
          const meta = saveImportedExam(exam);
          setImportedEntries(loadImportedExams());
          if (startImmediately) {
            openExamSetupOrResume(exam, meta.shortCode);
          }
        }}
        onPublishToCloud={(exam) => {
          saveImportedExam(exam);
          setImportedEntries(loadImportedExams());
          setImportModalOpen(false);
          setExamToPublish(exam);
        }}
      />

      {/* AI Generator Modal (Stage 3) */}
      <AiGeneratorModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onPracticeLocally={(exam) => {
          const meta = saveImportedExam(exam);
          setImportedEntries(loadImportedExams());
          setAiModalOpen(false);
          openExamSetupOrResume(exam, meta.shortCode);
        }}
        onRequestPublishCloud={(exam) => {
          saveImportedExam(exam);
          setImportedEntries(loadImportedExams());
          setAiModalOpen(false);
          setExamToPublish(exam);
        }}
      />

      {/* Publish to Cloud Modal (Stage 3) */}
      <PublishExamModal
        exam={examToPublish}
        existingGroups={existingGroups}
        onClose={() => setExamToPublish(null)}
        onPublished={() => {
          refreshCatalog();
        }}
      />

      {/* Admin Delete Cloud Exam Modal */}
      <AdminDeleteExamModal
        examMeta={cloudExamToDelete}
        onClose={() => setCloudExamToDelete(null)}
        onDeleted={(deletedItem) => {
          setCloudExamToDelete(null);
          setCloudItems((prev) => prev.filter((item) => item.id !== deletedItem.id));
          setToastSuccess(`Đã xóa đề #${deletedItem.shortCode} khỏi Kho đề chung.`);
          setTimeout(() => setToastSuccess(null), 4000);
          refreshCatalog();
        }}
      />

      {/* Unlock Password-Protected Cloud Exam Modal */}
      <UnlockPasswordModal
        examMeta={lockedExamPrompt}
        onClose={() => {
          setLockedExamPrompt(null);
          if (!activeRoom) navigateUrl('/');
        }}
        onUnlocked={(exam, meta) => {
          setLockedExamPrompt(null);
          openExamSetupOrResume(exam, meta.shortCode);
        }}
      />

      {/* Exam Room Setup Modal */}
      <ExamSetupModal
        exam={setupTarget?.exam ?? null}
        existingSession={setupTarget ? loadExamSession(setupTarget.exam.id) : null}
        isOpen={Boolean(setupTarget)}
        onClose={() => {
          setSetupTarget(null);
          if (!activeRoom) navigateUrl('/');
        }}
        onStartNew={handleStartNewSession}
        onResumeExisting={handleResumeSession}
      />
    </>
  );
};

export default App;
