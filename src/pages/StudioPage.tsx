import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Play,
  Save,
  UploadCloud,
} from 'lucide-react';
import {
  useCreateLocalDocument,
  useDocuments,
  useDocument,
  useReprocessDocument,
  useUpdateDocumentText,
} from '../hooks/useQueries';
import { useAppStore } from '../stores/useAppStore';
import {
  DOCUMENT_CATEGORY_LABELS,
  PROCESSING_METHOD_LABELS,
  type ProcessingMethod,
} from '../types';
import { validateUploadFile } from '../utils/metrics';
import { downloadJSON, downloadText } from '../utils/export';
import { IS_MOCK_MODE } from '../lib/api';
import { cancelJob } from '../services/studio/api';
import { formatConfidence, formatCurrency, formatLatency } from '../utils/format';
import { DocumentCanvas } from '../components/document-viewer/DocumentCanvas';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
  Switch,
  Textarea,
} from '../components/ui/primitives';

const LIVE_STAGES: Record<string, number> = {
  queued: 0, preprocessing: 1, baseline_ocr: 2, llm_fallback: 4, validating: 5, completed: 7,
};

const PIPELINE_STEPS = [
  'File validation',
  'Image preprocessing',
  'Baseline OCR',
  'Confidence evaluation',
  'LLM fallback where needed',
  'Result normalization',
  'Document classification',
];

type RightTab = 'text' | 'json' | 'fields' | 'confidence' | 'details' | 'compare';

export function StudioPage() {
  const { data: documents, isLoading } = useDocuments();
  const createDoc = useCreateLocalDocument();
  const reprocess = useReprocessDocument();
  const updateText = useUpdateDocumentText();
  const {
    activeDocumentId,
    setActiveDocumentId,
    setUploadModalOpen,
    showBoundingBoxes,
    setShowBoundingBoxes,
    showPreprocessed,
    setShowPreprocessed,
  } = useAppStore();

  const summary = documents?.find((d) => d.id === activeDocumentId) ?? documents?.[0];
  const { data: selectedDocument, refetch } = useDocument(summary?.id || '');
  const activeDoc = selectedDocument ?? summary;

  const [methodChoice, setMethodChoice] = useState<{ id: string; method: ProcessingMethod }>();
  const method = activeDoc && methodChoice?.id === activeDoc.id ? methodChoice.method
    : activeDoc?.processedAt ? activeDoc.method : 'hybrid';
  const [language, setLanguage] = useState('en');
  const [threshold, setThreshold] = useState(0.8);
  const [enableFallback, setEnableFallback] = useState(true);
  const [authorizedId, setAuthorizedId] = useState<string>();
  const allowCloud = Boolean(activeDoc && authorizedId === activeDoc.id);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>('text');
  const [draft, setDraft] = useState<{ id: string; text: string }>();
  const editableText = activeDoc && draft?.id === activeDoc.id ? draft.text : activeDoc?.ocrResult.hybridText ?? '';
  const [isRunning, setIsRunning] = useState(false);
  const [completedStageIdx, setCompletedStageIdx] = useState(PIPELINE_STEPS.length - 1);

  const onDrop = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      const check = validateUploadFile(file);
      if (!check.valid) {
        toast.error(check.error || 'Invalid file');
        return;
      }
      const previewUrl = IS_MOCK_MODE ? URL.createObjectURL(file) : undefined;
      try {
      const doc = await createDoc.mutateAsync({
        file,
        name: file.name,
        size: file.size,
        previewUrl,
        method,
        language,
      });
      setActiveDocumentId(doc.id);
      toast.success(`Uploaded ${file.name}`);
      } catch {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
      }
    },
    [createDoc, language, method, setActiveDocumentId],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/tiff': ['.tif', '.tiff'],
    },
  });

  const handleRunRecognition = async () => {
    if (!activeDoc || isRunning) return;
    setIsRunning(true);
    setCompletedStageIdx(-1);
    try {
      if (IS_MOCK_MODE) {
        for (let i = 0; i < PIPELINE_STEPS.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 140));
          setCompletedStageIdx(i);
        }
      }
      await reprocess.mutateAsync({
        id: activeDoc.id, method,
        options: { language, confidenceThreshold: threshold, enableFallback, allowCloud },
      });
      setCompletedStageIdx(PIPELINE_STEPS.length - 1);
      setDraft(undefined);
      toast.success(`${PROCESSING_METHOD_LABELS[method]} completed`);
    } catch {
      await refetch();
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveText = async () => {
    if (!activeDoc) return;
    await updateText.mutateAsync({ id: activeDoc.id, text: editableText });
    toast.success('Manual text edits saved');
  };

  const handleCopy = async (text: string, label: string) => {
    await navigator.clipboard?.writeText(text);
    toast.success(`${label} copied`);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Skeleton className="h-145 lg:col-span-3" />
          <Skeleton className="h-145 lg:col-span-5" />
          <Skeleton className="h-145 lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (!activeDoc) {
    return <div className="space-y-4">
      <PageHeader title="OCR Studio" description="Upload a document to run recognition." />
      <Button onClick={() => setUploadModalOpen(true)}><UploadCloud className="h-4 w-4" /> Upload document</Button>
    </div>;
  }

  const selectedRegion = activeDoc.ocrResult.regions.find(
    (r) => r.id === selectedRegionId,
  );

  return (
    <div className="flex flex-col">
      <PageHeader
        title="OCR Studio"
        description="Inspect recognition, preprocessing, and baseline versus hybrid output."
        badge={<SimulatedBadge label="Simulated Processing" />}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadText(editableText, `${activeDoc.name}.txt`)}
            >
              <Download className="h-3.5 w-3.5" />
              Export TXT
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadJSON(activeDoc.ocrResult, `${activeDoc.name}.json`)}
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT PANEL */}
        <Card className="flex flex-col gap-4 p-3.5 lg:col-span-3">
          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`cursor-pointer rounded-md border border-dashed p-3 text-center transition-colors ${
              isDragActive
                ? 'border-brand bg-amber-500/10'
                : 'border-(--border-strong) bg-(--bg-secondary)/50 hover:border-brand'
            }`}
          >
            <input {...getInputProps()} />
            <UploadCloud className="mx-auto mb-1.5 h-5 w-5 text-brand" />
            <p className="text-xs font-medium">Drop or select document</p>
            <p className="font-mono text-[10px] text-(--fg-muted)">PDF · PNG · JPEG · TIFF</p>
          </div>

          {/* Document switcher / thumbnails */}
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-(--fg-muted)">
              Documents ({documents?.length ?? 0})
            </p>
            <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {documents?.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveDocumentId(doc.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                    doc.id === activeDoc.id
                      ? 'border-brand bg-amber-500/8'
                      : 'border-(--border) hover:bg-(--bg-secondary)'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{doc.name}</p>
                    <p className="font-mono text-[10px] text-(--fg-muted)">
                      {doc.format} · {doc.pagesCount}p · {formatConfidence(doc.confidence)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-3 border-t border-(--border) pt-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-(--fg-muted)">
                Processing Model
              </label>
              <Select
                className="w-full"
                value={method}
                onChange={(e) => setMethodChoice({ id: activeDoc.id, method: e.target.value as ProcessingMethod })}
              >
                <option value="hybrid">Hybrid OCR + LLM Fallback</option>
                <option value="traditional_ocr">Traditional OCR (RapidOCR)</option>
                <option value="llm_vision">Vision LLM Only (Sim)</option>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-(--fg-muted)">
                Language
              </label>
              <Select
                className="w-full"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">English (en)</option>
                <option value="de">German (de)</option>
                <option value="fr">French (fr)</option>
                <option value="es">Spanish (es)</option>
              </Select>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="text-(--fg-muted)">Confidence Threshold</span>
                <span className="font-mono font-medium">{threshold.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={0.95}
                step={0.05}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-brand"
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span>Intelligent LLM fallback</span>
              <Switch
                checked={enableFallback}
                onCheckedChange={setEnableFallback}
                label="Enable intelligent LLM fallback"
              />
            </div>

            {!IS_MOCK_MODE && method !== 'traditional_ocr' && (
              <label className="flex gap-2 text-xs">
                <input type="checkbox" checked={allowCloud} onChange={(event) => setAuthorizedId(event.target.checked ? activeDoc.id : undefined)} />
                I authorize sending this document to OpenAI for OCR.
              </label>
            )}
            {activeDoc.activeJob && <div className="flex items-center justify-between text-xs">
              <span>{activeDoc.activeJob.stage.replaceAll('_', ' ')} · {activeDoc.activeJob.progress}%</span>
              <Button variant="outline" size="xs" onClick={async () => {
                if (!activeDoc.activeJob) return;
                try {
                  await cancelJob(activeDoc.activeJob.id);
                  await refetch();
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : 'Could not cancel job');
                }
              }}>Cancel</Button>
            </div>}
            <Button className="w-full" onClick={handleRunRecognition} disabled={isRunning || (!IS_MOCK_MODE && method === 'llm_vision' && !allowCloud)}>
              {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              {isRunning ? 'Running pipeline…' : 'Run Recognition'}
            </Button>
          </div>

          {/* 7-Stage Pipeline Status */}
          <div className="border-t border-(--border) pt-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-(--fg-muted)">
              Pipeline Stages
            </p>
            <ol className="space-y-1.5 text-[11px]">
              {PIPELINE_STEPS.map((step, i) => {
                const liveStage = activeDoc.activeJob ? LIVE_STAGES[activeDoc.activeJob.stage] ?? 0
                  : activeDoc.status === 'processed' || activeDoc.status === 'needs_review' ? PIPELINE_STEPS.length : -1;
                const done = IS_MOCK_MODE ? i <= completedStageIdx : i < liveStage;
                const active = IS_MOCK_MODE ? isRunning && i === completedStageIdx + 1
                  : Boolean(activeDoc.activeJob) && i === liveStage;
                return (
                  <li key={step} className="flex items-center gap-2">
                    {active ? (
                      <Loader2 className="h-3 w-3 animate-spin text-brand" />
                    ) : (
                      <CheckCircle2
                        className={`h-3 w-3 ${done ? 'text-success' : 'text-(--border-strong)'}`}
                      />
                    )}
                    <span className={done ? 'text-(--fg)' : 'text-(--fg-muted)'}>
                      {i + 1}. {step}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </Card>

        {/* CENTER PANEL — Document Viewer */}
        <div className="lg:col-span-5">
          <DocumentCanvas
            document={activeDoc}
            selectedRegionId={selectedRegionId}
            onSelectRegion={(id) => {
              setSelectedRegionId(id);
              setRightTab('text');
            }}
            showBoxes={showBoundingBoxes}
            onToggleBoxes={() => setShowBoundingBoxes(!showBoundingBoxes)}
            showPreprocessed={showPreprocessed}
            onTogglePreprocessed={() => setShowPreprocessed(!showPreprocessed)}
          />
        </div>

        {/* RIGHT PANEL — Tabbed Results */}
        <Card className="flex flex-col overflow-hidden lg:col-span-4">
          <div className="flex overflow-x-auto border-b border-(--border) bg-(--bg-secondary)/50 px-2 pt-2">
            {(
              [
                ['text', 'Text'],
                ['fields', 'Fields'],
                ['json', 'JSON'],
                ['confidence', 'Confidence'],
                ['compare', 'Compare'],
                ['details', 'Details'],
              ] as Array<[RightTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRightTab(key)}
                className={`whitespace-nowrap border-b-2 px-2.5 pb-2 text-xs font-medium transition-colors ${
                  rightTab === key
                    ? 'border-brand text-brand dark:text-amber-400'
                    : 'border-transparent text-(--fg-muted) hover:text-(--fg)'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 text-xs">
            {rightTab === 'text' && (
              <div className="space-y-3">
                {selectedRegion && (
                  <div className="rounded-md border border-brand/40 bg-amber-500/8 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-brand dark:text-amber-400">
                        Selected: {selectedRegion.label || selectedRegion.id}
                      </span>
                      <Badge variant={selectedRegion.source === 'llm_fallback' ? 'brand' : 'success'}>
                        {selectedRegion.source === 'llm_fallback' ? 'LLM Fallback' : 'OCR'} · {Math.round(selectedRegion.confidence * 100)}%
                      </Badge>
                    </div>
                    <p className="mt-1 font-mono text-[11px]">{selectedRegion.text}</p>
                    {selectedRegion.baselineText && selectedRegion.baselineText !== selectedRegion.text && (
                      <p className="mt-1 font-mono text-[10px] text-error line-through">
                        Baseline OCR: {selectedRegion.baselineText}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="font-medium text-(--fg-muted)">Editable Extracted Text</span>
                  <div className="flex gap-1.5">
                    <Button variant="ghost" size="xs" onClick={() => handleCopy(editableText, 'Text')}>
                      <Copy className="h-3 w-3" />
                      Copy
                    </Button>
                    <Button size="xs" onClick={handleSaveText}>
                      <Save className="h-3 w-3" />
                      Save
                    </Button>
                  </div>
                </div>
                <Textarea
                  value={editableText}
                  onChange={(e) => setDraft({ id: activeDoc.id, text: e.target.value })}
                  className="min-h-75 font-mono text-xs leading-relaxed"
                />
              </div>
            )}

            {rightTab === 'fields' && (
              <div className="space-y-2">
                {activeDoc.ocrResult.fields.length === 0 ? (
                  <p className="text-(--fg-muted)">No structured fields extracted for this document.</p>
                ) : (
                  activeDoc.ocrResult.fields.map((field) => (
                    <div
                      key={field.key}
                      onClick={() => field.regionId && setSelectedRegionId(field.regionId)}
                      className={`cursor-pointer rounded-md border p-2.5 transition-colors ${
                        selectedRegionId === field.regionId
                          ? 'border-brand bg-amber-500/8'
                          : 'border-(--border) hover:bg-(--bg-secondary)'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-(--fg-muted)">
                          {field.label}
                        </span>
                        <Badge variant={field.source === 'llm_fallback' ? 'brand' : field.valid ? 'success' : 'error'}>
                          {field.source === 'llm_fallback' ? 'LLM' : 'OCR'} · {formatConfidence(field.confidence)}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-xs font-medium">{field.value}</p>
                      {field.baselineValue && field.baselineValue !== field.value && (
                        <p className="mt-0.5 font-mono text-[10px] text-error line-through">
                          Baseline: {field.baselineValue}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {rightTab === 'json' && (
              <div className="space-y-2">
                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => handleCopy(JSON.stringify(activeDoc.ocrResult.fields, null, 2), 'JSON')}
                  >
                    <Copy className="h-3 w-3" />
                    Copy JSON
                  </Button>
                </div>
                <pre className="overflow-x-auto rounded-md border border-(--border) bg-(--bg-secondary) p-3 font-mono text-[11px] leading-relaxed">
                  {JSON.stringify(
                    {
                      document_id: activeDoc.id,
                      category: activeDoc.category,
                      simulated: IS_MOCK_MODE,
                      confidence: activeDoc.confidence,
                      method: activeDoc.method,
                      fields: Object.fromEntries(
                        activeDoc.ocrResult.fields.map((f) => [f.key, f.value]),
                      ),
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>
            )}

            {rightTab === 'confidence' && (
              <div className="space-y-3">
                <p className="rounded-md bg-(--bg-secondary) p-2 text-[11px] text-(--fg-muted)">
                  Confidence scores reflect model certainty, not ground-truth accuracy.
                </p>
                {activeDoc.ocrResult.regions.map((r) => (
                  <div key={r.id} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-medium">{r.label || r.id}</span>
                      <span className="font-mono">{Math.round(r.confidence * 100)}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-(--bg-secondary)">
                      <div
                        className={`h-full rounded-full ${
                          r.source === 'llm_fallback'
                            ? 'bg-brand'
                            : r.confidence >= 0.8
                              ? 'bg-success'
                              : 'bg-error'
                        }`}
                        style={{ width: `${Math.round(r.confidence * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {rightTab === 'compare' && (
              <div className="space-y-3">
                <div>
                  <p className="mb-1 text-[11px] font-semibold text-(--fg-muted)">Baseline OCR</p>
                  <pre className="whitespace-pre-wrap rounded-md border border-(--border) bg-(--bg-secondary) p-2.5 font-mono text-[11px]">
                    {activeDoc.ocrResult.baselineText}
                  </pre>
                </div>
                <div>
                  <p className="mb-1 text-[11px] font-semibold text-info">Vision LLM Output</p>
                  <pre className="whitespace-pre-wrap rounded-md border border-blue-500/30 bg-blue-500/5 p-2.5 font-mono text-[11px]">
                    {activeDoc.ocrResult.llmText}
                  </pre>
                </div>
                <div>
                  <p className="mb-1 text-[11px] font-semibold text-brand">Hybrid Merged Output</p>
                  <pre className="whitespace-pre-wrap rounded-md border border-brand/40 bg-amber-500/5 p-2.5 font-mono text-[11px]">
                    {activeDoc.ocrResult.hybridText}
                  </pre>
                </div>
              </div>
            )}

            {rightTab === 'details' && (
              <dl className="space-y-2">
                {[
                  ['Document ID', activeDoc.id],
                  ['Category', DOCUMENT_CATEGORY_LABELS[activeDoc.category]],
                  ['OCR Engine', activeDoc.ocrResult.engine],
                  ['Method', PROCESSING_METHOD_LABELS[activeDoc.method]],
                  ['Fallback Triggered', activeDoc.ocrResult.fallbackTriggered ? 'Yes' : 'No'],
                  ['Fallback Reason', activeDoc.ocrResult.fallbackReason || '—'],
                  ['Total Latency (sim)', formatLatency(activeDoc.ocrResult.latencyMs)],
                  ['Est. Cost (sim)', formatCurrency(activeDoc.ocrResult.estimatedCostUsd)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-(--border) pb-1.5">
                    <dt className="text-(--fg-muted)">{k}</dt>
                    <dd className="text-right font-mono text-[11px]">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
