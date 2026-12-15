import type {
  ActiveExamSession,
  AzonamExam,
  CatalogViewMode,
  ExamCatalogItem,
  ThemeMode,
} from '../types/exam';

const SESSION_PREFIX = 'azonam:v1:session:';
const IMPORTED_EXAMS_KEY = 'azonam:v1:imported_exams';
const GEMINI_API_KEY_STORAGE = 'azonam:v1:gemini_api_key';
const GEMINI_MODEL_STORAGE = 'azonam:v1:gemini_model';
const UNLOCKED_CACHE_PREFIX = 'azonam:v1:unlocked_exam:';
const THEME_MODE_KEY = 'azonam:v1:theme';
const CATALOG_VIEW_KEY = 'azonam:v1:catalog_view';
const ADMIN_SESSION_PWD_KEY = 'azonam:v1:admin_session_pwd';

export function saveExamSession(session: ActiveExamSession): void {
  try {
    localStorage.setItem(`${SESSION_PREFIX}${session.examId}`, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadExamSession(examId: string): ActiveExamSession | null {
  try {
    const raw = localStorage.getItem(`${SESSION_PREFIX}${examId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveExamSession;
    if (parsed?.sessionVersion !== '1.0' || parsed.examId !== examId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearExamSession(examId: string): void {
  try {
    localStorage.removeItem(`${SESSION_PREFIX}${examId}`);
  } catch {
    // Ignore
  }
}

export interface StoredImportedExam {
  meta: ExamCatalogItem;
  exam: AzonamExam;
}

export function loadImportedExams(): StoredImportedExam[] {
  try {
    const raw = localStorage.getItem(IMPORTED_EXAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredImportedExam[]) : [];
  } catch {
    return [];
  }
}

export function saveImportedExam(exam: AzonamExam): ExamCatalogItem {
  const existing = loadImportedExams();
  const shortCode = generateLocalShortCode(exam.id);
  const meta: ExamCatalogItem = {
    id: exam.id,
    source: 'imported',
    shortCode,
    title: exam.title,
    subject: exam.subject,
    authorName: exam.author || 'Cá nhân (Offline)',
    timeLimitMinutes: exam.timeLimitMinutes,
    isLocked: false,
    questionCount: exam.questions.length,
    createdAt: new Date().toISOString(),
    ...(exam.category ? { category: exam.category } : {}),
    ...(exam.groupName ? { groupName: exam.groupName } : {}),
  };

  const filtered = existing.filter((item) => item.exam.id !== exam.id);
  filtered.unshift({ meta, exam });
  try {
    localStorage.setItem(IMPORTED_EXAMS_KEY, JSON.stringify(filtered.slice(0, 30)));
  } catch {
    // Ignore quota limits
  }
  return meta;
}

export function removeImportedExam(examId: string): void {
  const existing = loadImportedExams().filter((item) => item.exam.id !== examId);
  try {
    localStorage.setItem(IMPORTED_EXAMS_KEY, JSON.stringify(existing));
  } catch {
    // Ignore
  }
}

function generateLocalShortCode(seed: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let code = '';
  let val = Math.abs(hash);
  for (let i = 0; i < 6; i++) {
    code += chars[val % chars.length];
    val = Math.floor(val / chars.length) + (i + 7) * 13;
  }
  return code;
}

/**
 * Caches an unlocked cloud exam in `sessionStorage` so refreshing `/exam/:shortCode`
 * during an active session doesn't force re-typing the password, while closing the tab clears it.
 */
export function cacheUnlockedCloudExam(examKey: string, exam: AzonamExam): void {
  try {
    sessionStorage.setItem(`${UNLOCKED_CACHE_PREFIX}${examKey}`, JSON.stringify(exam));
  } catch {
    // Ignore
  }
}

export function getCachedUnlockedCloudExam(examKey: string): AzonamExam | null {
  try {
    const raw = sessionStorage.getItem(`${UNLOCKED_CACHE_PREFIX}${examKey}`);
    if (!raw) return null;
    return JSON.parse(raw) as AzonamExam;
  } catch {
    return null;
  }
}

export function getSavedGeminiApiKey(): string {
  try {
    return localStorage.getItem(GEMINI_API_KEY_STORAGE)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  try {
    if (!key.trim()) {
      localStorage.removeItem(GEMINI_API_KEY_STORAGE);
    } else {
      localStorage.setItem(GEMINI_API_KEY_STORAGE, key.trim());
    }
  } catch {
    // Ignore
  }
}

export function getSavedGeminiModel(): string {
  try {
    return (
      localStorage.getItem(GEMINI_MODEL_STORAGE)?.trim() ||
      import.meta.env.VITE_GEMINI_MODEL ||
      'gemini-2.5-flash'
    );
  } catch {
    return 'gemini-2.5-flash';
  }
}

export function saveGeminiModel(model: string): void {
  try {
    localStorage.setItem(GEMINI_MODEL_STORAGE, model.trim());
  } catch {
    // Ignore
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    return localStorage.getItem(THEME_MODE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_MODE_KEY, mode);
  } catch {
    // Ignore
  }
}

export function loadCatalogViewMode(): CatalogViewMode {
  try {
    return localStorage.getItem(CATALOG_VIEW_KEY) === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

export function saveCatalogViewMode(mode: CatalogViewMode): void {
  try {
    localStorage.setItem(CATALOG_VIEW_KEY, mode);
  } catch {
    // Ignore
  }
}

export function getSavedAdminSessionPassword(): string | null {
  try {
    const val = sessionStorage.getItem(ADMIN_SESSION_PWD_KEY);
    return val && val.length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function saveAdminSessionPassword(password: string): void {
  try {
    if (password.trim()) {
      sessionStorage.setItem(ADMIN_SESSION_PWD_KEY, password.trim());
    }
  } catch {
    // Ignore
  }
}

export function clearAdminSessionPassword(): void {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_PWD_KEY);
  } catch {
    // Ignore
  }
}

export function clearCachedUnlockedCloudExam(examId: string, shortCode?: string): void {
  try {
    sessionStorage.removeItem(`${UNLOCKED_CACHE_PREFIX}${examId}`);
    if (shortCode) {
      sessionStorage.removeItem(`${UNLOCKED_CACHE_PREFIX}${shortCode}`);
      sessionStorage.removeItem(`${UNLOCKED_CACHE_PREFIX}${shortCode.toUpperCase()}`);
    }
  } catch {
    // Ignore
  }
}
