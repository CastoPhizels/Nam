import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CloudUpload,
  Code2,
  Eye,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { MathText } from '../common/MathText';
import {
  AVAILABLE_GEMINI_MODELS,
  generateExamFromFiles,
} from '../../services/geminiService';
import {
  getSavedGeminiApiKey,
  getSavedGeminiModel,
  saveGeminiApiKey,
  saveGeminiModel,
} from '../../lib/storage';
import { validateExamJson } from '../../schemas/examSchema';
import type { AzonamExam } from '../../types/exam';

interface AiGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPracticeLocally: (exam: AzonamExam) => void;
  onRequestPublishCloud: (exam: AzonamExam) => void;
}

export const AiGeneratorModal: React.FC<AiGeneratorModalProps> = ({
  isOpen,
  onClose,
  onPracticeLocally,
  onRequestPublishCloud,
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [extraInstruction, setExtraInstruction] = useState('');
  const [personalKey, setPersonalKey] = useState(() => getSavedGeminiApiKey());
  const [selectedModel, setSelectedModel] = useState(() => getSavedGeminiModel());
  const [showKeyConfig, setShowKeyConfig] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preview & Quick Edit State
  const [draftExam, setDraftExam] = useState<AzonamExam | null>(null);
  const [editMode, setEditMode] = useState<'visual' | 'json'>('visual');
  const [rawJsonDraft, setRawJsonDraft] = useState('');
  const [jsonEditErrors, setJsonEditErrors] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasEnvKey = Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim());

  const handleAddFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files ?? []);
    if (incoming.length === 0) return;
    setFiles((prev) => [...prev, ...incoming]);
    setError(null);
  };

  const handleGenerate = async () => {
    saveGeminiApiKey(personalKey);
    saveGeminiModel(selectedModel);
    setGenerating(true);
    setError(null);
    try {
      const generated = await generateExamFromFiles({
        files,
        extraInstruction,
        customApiKey: personalKey,
        modelOverride: selectedModel,
      });
      setDraftExam(generated);
      setRawJsonDraft(JSON.stringify(generated, null, 2));
      setJsonEditErrors([]);
      setEditMode('visual');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo đề từ tệp đã chọn.');
    } finally {
      setGenerating(false);
    }
  };

  const handleMetaChange = (patch: Partial<Pick<AzonamExam, 'title' | 'subject' | 'timeLimitMinutes'>>) => {
    if (!draftExam) return;
    const updated: AzonamExam = { ...draftExam, ...patch };
    setDraftExam(updated);
    setRawJsonDraft(JSON.stringify(updated, null, 2));
  };

  const handleJsonDraftChange = (val: string) => {
    setRawJsonDraft(val);
    const res = validateExamJson(val);
    if (res.success && res.data) {
      setDraftExam(res.data);
      setJsonEditErrors([]);
    } else {
      setJsonEditErrors(res.errors);
    }
  };

  const countFlipped = draftExam
    ? draftExam.questions.reduce((acc, q) => {
        if (q.type !== 'true_false') return acc;
        return acc + q.statements.filter((s) => s.flipped !== null).length;
      }, 0)
    : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tạo Đề thi AI từ Ảnh chụp hoặc PDF"
      subtitle="Trích xuất chuẩn LaTeX, tự giải đáp án và sinh biến thể đảo từ khóa Đúng/Sai chống học vẹt."
      maxWidthClass="max-w-4xl"
    >
      {!draftExam ? (
        <div className="space-y-5">
          {/* API Key & Model Config Bar */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <KeyRound className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>
                  Nguồn API Key:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {personalKey.trim()
                      ? 'Đang dùng Key cá nhân (localStorage)'
                      : hasEnvKey
                        ? 'Đang dùng VITE_GEMINI_API_KEY mặc định'
                        : 'Chưa có API Key'}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyConfig((v) => !v)}
                className="cursor-pointer text-xs font-bold text-teal-700 underline decoration-teal-300 underline-offset-4 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                {showKeyConfig ? 'Ẩn thiết lập API Key & Model' : 'Thiết lập API Key cá nhân / Model'}
              </button>
            </div>

            {showKeyConfig ? (
              <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-3.5 sm:grid-cols-2 dark:border-slate-800">
                <div>
                  <label htmlFor="personal-gemini-key" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Gemini API Key cá nhân (lưu ở localStorage)
                  </label>
                  <input
                    id="personal-gemini-key"
                    type="password"
                    value={personalKey}
                    onChange={(e) => {
                      setPersonalKey(e.target.value);
                      saveGeminiApiKey(e.target.value);
                    }}
                    placeholder="Để trống nếu dùng VITE_GEMINI_API_KEY mặc định..."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label htmlFor="gemini-model-select" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Model Gemini trích xuất
                  </label>
                  <select
                    id="gemini-model-select"
                    value={selectedModel}
                    onChange={(e) => {
                      setSelectedModel(e.target.value);
                      saveGeminiModel(e.target.value);
                    }}
                    className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {AVAILABLE_GEMINI_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : null}
          </div>

          {/* File Dropzone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-10 text-center transition-colors hover:border-teal-500 hover:bg-teal-50/30 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-teal-500 dark:hover:bg-teal-950/20"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
              <Upload className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">
              Chọn 1 hoặc nhiều ảnh đề chụp (PNG, JPG, WEBP) hoặc tệp PDF
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Gemini Structured Output sẽ tự nhận diện 3 dạng câu hỏi, chuyển công thức sang LaTeX và tạo bản đảo từ khóa Đúng/Sai.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
              onChange={handleAddFiles}
              className="hidden"
            />
          </div>

          {/* Selected Files List */}
          {files.length > 0 ? (
            <div className="space-y-2">
              <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Tệp đã chọn ({files.length}):
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {files.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/80"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf') ? (
                        <FileText className="h-4 w-4 shrink-0 text-rose-600" />
                      ) : (
                        <ImageIcon className="h-4 w-4 shrink-0 text-teal-600" />
                      )}
                      <span className="truncate font-medium text-slate-800 dark:text-slate-100">{f.name}</span>
                      <span className="shrink-0 text-slate-400">
                        ({Math.max(1, Math.round(f.size / 1024))} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Xóa tệp ${f.name}`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Extra teacher instruction */}
          <div>
            <label htmlFor="ai-extra-note" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Yêu cầu bổ sung cho AI (tùy chọn)
            </label>
            <input
              id="ai-extra-note"
              type="text"
              value={extraInstruction}
              onChange={(e) => setExtraInstruction(e.target.value)}
              placeholder="VD: Đặt thời gian 50 phút, môn Vật lý 12, giải thích thật chi tiết các câu Đúng/Sai..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="whitespace-pre-line">{error}</span>
            </div>
          ) : null}

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={generating}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={generating || files.length === 0}
              onClick={handleGenerate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Đang phân tích & sinh biến thể chống học vẹt...</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  <span>Phân tích & Tạo đề ngay</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* STEP 2: PREVIEW & QUICK EDIT */
        <div className="space-y-5">
          {/* Quick Edit Metadata */}
          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-800/60 dark:bg-teal-950/30">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-teal-900 dark:text-teal-200">
                <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>
                  Trích xuất thành công {draftExam.questions.length} câu hỏi ({countFlipped} ý Đúng/Sai đã sinh bản đảo từ khóa)
                </span>
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setEditMode('visual')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    editMode === 'visual' ? 'bg-teal-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Xem trực quan
                </button>
                <button
                  type="button"
                  onClick={() => setEditMode('json')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    editMode === 'json' ? 'bg-teal-600 text-white' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Chỉnh JSON
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_160px_130px]">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">Tên đề thi</label>
                <input
                  type="text"
                  value={draftExam.title}
                  onChange={(e) => handleMetaChange({ title: e.target.value })}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">Môn học</label>
                <input
                  type="text"
                  value={draftExam.subject}
                  onChange={(e) => handleMetaChange({ subject: e.target.value })}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">Thời gian (phút)</label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={draftExam.timeLimitMinutes}
                  onChange={(e) =>
                    handleMetaChange({
                      timeLimitMinutes: Math.max(1, Math.min(300, Number(e.target.value) || 45)),
                    })
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {editMode === 'visual' ? (
            <div className="max-h-[45vh] space-y-3 overflow-y-auto pr-1">
              {draftExam.questions.map((q, idx) => (
                <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-teal-700 dark:text-teal-400">
                      Câu {idx + 1} ·{' '}
                      {q.type === 'mcq'
                        ? `Trắc nghiệm (Đáp án: ${q.correctOptionId})`
                        : q.type === 'true_false'
                          ? 'Đúng/Sai 4 ý'
                          : `Trả lời ngắn (Đáp số: ${q.acceptedAnswers.join(' | ')})`}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm text-slate-900 dark:text-slate-100">
                    <MathText text={q.prompt} />
                  </div>

                  {q.type === 'mcq' ? (
                    <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {q.options.map((o) => (
                        <div
                          key={o.id}
                          className={`rounded-lg border px-2.5 py-1.5 ${
                            o.id === q.correctOptionId
                              ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                              : 'border-slate-100 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300'
                          }`}
                        >
                          <strong>{o.id}.</strong> <MathText text={o.text} />
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {q.type === 'true_false' ? (
                    <div className="mt-2.5 space-y-1.5">
                      {q.statements.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                        >
                          <div>
                            <strong>{s.id}) [Gốc - {s.original.isTrue ? 'Đúng' : 'Sai'}]:</strong>{' '}
                            <MathText text={s.original.text} />
                          </div>
                          {s.flipped ? (
                            <div className="mt-1 text-amber-900 dark:text-amber-200">
                              <strong className="text-amber-700 dark:text-amber-400">
                                ↳ [Bản đảo - {s.flipped.isTrue ? 'Đúng' : 'Sai'}]:
                              </strong>{' '}
                              <MathText
                                text={s.flipped.text}
                                highlight={s.flipped.highlight}
                                correction={s.flipped.correction}
                              />
                            </div>
                          ) : (
                            <div className="mt-1 text-[11px] text-slate-400">
                              ↳ Giữ nguyên bản gốc (flipped: null)
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div>
              <textarea
                rows={13}
                value={rawJsonDraft}
                onChange={(e) => handleJsonDraftChange(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-emerald-300 focus:border-teal-500 focus:outline-none dark:border-slate-700"
              />
              {jsonEditErrors.length > 0 ? (
                <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
                  <p className="font-bold">Lỗi JSON Schema:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {jsonEditErrors.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}

          {/* Actions Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setDraftExam(null)}
              className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              ← Chọn lại tệp khác
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={jsonEditErrors.length > 0}
                onClick={() => onPracticeLocally(draftExam)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-800 transition-colors hover:bg-teal-100 disabled:opacity-40 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/60"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Lưu & Làm thử ngay</span>
              </button>

              <button
                type="button"
                disabled={jsonEditErrors.length > 0}
                onClick={() => onRequestPublishCloud(draftExam)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-700 disabled:opacity-40"
              >
                <CloudUpload className="h-4 w-4" />
                <span>Đăng lên kho đề chung</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
