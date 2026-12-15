import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardPaste, CloudUpload, FileUp, Play } from 'lucide-react';
import { Modal } from '../common/Modal';
import { validateExamJson } from '../../schemas/examSchema';
import type { AzonamExam } from '../../types/exam';

interface ImportJsonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (exam: AzonamExam, startImmediately: boolean) => void;
  onPublishToCloud: (exam: AzonamExam) => void;
}

export const ImportJsonModal: React.FC<ImportJsonModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
  onPublishToCloud,
}) => {
  const [tab, setTab] = useState<'upload' | 'paste'>('paste');
  const [rawJson, setRawJson] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [validatedExam, setValidatedExam] = useState<AzonamExam | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const runValidation = (content: string) => {
    setRawJson(content);
    if (!content.trim()) {
      setErrors([]);
      setValidatedExam(null);
      return;
    }
    const res = validateExamJson(content);
    if (res.success && res.data) {
      setErrors([]);
      setValidatedExam(res.data);
    } else {
      setValidatedExam(null);
      setErrors(res.errors);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setTab('paste');
    runValidation(text);
  };

  const handleLoadSample = async () => {
    try {
      const res = await fetch('/data/sample-exam.json');
      const text = await res.text();
      setTab('paste');
      runValidation(text);
    } catch {
      setErrors(['Không thể nạp file mẫu /data/sample-exam.json.']);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Nhập Đề thi JSON (Kho chung & Luyện nhanh)"
      subtitle="Kiểm tra chặt chẽ theo chuẩn Azonam Quiz Schema 1.1 (tương thích 1.0), đăng lên kho chung hoặc luyện ngay."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Mode Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setTab('paste')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'paste'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              Dán trực tiếp JSON
            </button>
            <button
              type="button"
              onClick={() => setTab('upload')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'upload'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <FileUp className="h-3.5 w-3.5" />
              Import file .json
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="cursor-pointer text-xs font-semibold text-teal-700 underline decoration-teal-300 underline-offset-4 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
          >
            Nạp thử JSON mẫu chuẩn
          </button>
        </div>

        {tab === 'upload' ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center transition-colors hover:border-teal-500 hover:bg-teal-50/30 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-teal-500 dark:hover:bg-teal-950/20"
          >
            <FileUp className="h-10 w-10 text-teal-600 dark:text-teal-400" />
            <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
              Nhấn để chọn tệp đề thi <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs dark:bg-slate-800">.json</code> từ máy tính
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Hỗ trợ chuẩn Azonam Schema 1.1 (Trắc nghiệm 4 lựa chọn, Đúng/Sai đảo từ khóa, Trả lời ngắn)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="json-paste-area" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Nội dung JSON đề thi
            </label>
            <textarea
              id="json-paste-area"
              rows={11}
              value={rawJson}
              onChange={(e) => runValidation(e.target.value)}
              placeholder='{"id": "de-on-tap-01", "title": "...", "subject": "Toán học", "timeLimitMinutes": 45, "questions": [...]}'
              className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300 placeholder:text-slate-600 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none dark:border-slate-700"
            />
          </div>
        )}

        {/* Validation Feedback */}
        {errors.length > 0 ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <div className="flex items-center gap-2 font-bold text-rose-800 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>Phát hiện {errors.length} lỗi định dạng Schema JSON:</span>
            </div>
            <ul className="mt-2 max-h-40 list-disc space-y-1 overflow-y-auto pl-5">
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {validatedExam ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100">
            <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>JSON hợp lệ! Đã sẵn sàng nạp vào phòng thi:</span>
            </div>
            <div className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-3">
              <div>
                <span className="text-emerald-700 dark:text-emerald-300">Tên đề:</span>{' '}
                <strong className="font-semibold">{validatedExam.title}</strong>
              </div>
              <div>
                <span className="text-emerald-700 dark:text-emerald-300">Môn:</span>{' '}
                <strong className="font-semibold">{validatedExam.subject}</strong>
              </div>
              <div>
                <span className="text-emerald-700 dark:text-emerald-300">Quy mô:</span>{' '}
                <strong className="font-semibold">
                  {validatedExam.questions.length} câu · {validatedExam.timeLimitMinutes} phút
                </strong>
              </div>
            </div>
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={!validatedExam}
            onClick={() => {
              if (!validatedExam) return;
              onImportSuccess(validatedExam, true);
              onClose();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 transition-colors hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/60"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Lưu & Luyện ngay</span>
          </button>
          <button
            type="button"
            disabled={!validatedExam}
            onClick={() => {
              if (!validatedExam) return;
              onPublishToCloud(validatedExam);
              onClose();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CloudUpload className="h-4 w-4" />
            <span>Đăng lên kho đề chung</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
