import { IS_MOCK_MODE, apiError } from '../lib/api';
import { getOriginalFile } from '../services/documents/api';
import { triggerDownload } from '../utils/export';
import { formatConfidence } from '../utils/format';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Download, Save } from 'lucide-react';
import {
  useDocument,
  useUpdateDocumentText,
} from '../hooks/useQueries';
import { DOCUMENT_CATEGORY_LABELS, PROCESSING_METHOD_LABELS } from '../types';
import { formatBytes, formatCurrency, formatDateTime, formatLatency } from '../utils/format';
import { downloadJSON, downloadText } from '../utils/export';
import { DocumentCanvas } from '../components/document-viewer/DocumentCanvas';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SimulatedBadge,
  Skeleton,
  Textarea,
} from '../components/ui/primitives';

export function DocumentDetailPage() {
  const { id = '' } = useParams();
  const { data: doc, isLoading } = useDocument(id);
  const updateText = useUpdateDocumentText();
  const [draft, setDraft] = useState<{ id: string; text: string }>();
  const editedText = draft?.id === id ? draft.text : doc?.ocrResult.hybridText ?? '';
  const setEditedText = (text: string) => setDraft({ id, text });
  const [showBoxes, setShowBoxes] = useState(true);
  const [showPre, setShowPre] = useState(false);

  if (isLoading) return <Skeleton className="h-130 w-full" />;
  if (!doc) {
    return (
      <EmptyState
        icon={<ArrowLeft className="h-5 w-5" />}
        title="Document not found"
        description="This document may have been deleted from the workspace."
        action={<Link to="/app/documents"><Button size="sm">Back to Documents</Button></Link>}
      />
    );
  }

  const breakdown = doc.ocrResult.latencyBreakdown;

  return (
    <div>
      <PageHeader
        title={doc.name}
        description={`${DOCUMENT_CATEGORY_LABELS[doc.category]} · ${doc.format} · ${formatBytes(doc.fileSizeBytes)} · ${doc.pagesCount} page(s)`}
        badge={<SimulatedBadge />}
        actions={
          <>
            <Link to="/app/documents">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            </Link>
            {!IS_MOCK_MODE && <Button variant="outline" size="sm" onClick={async () => {
              try { triggerDownload(await getOriginalFile(id), doc.name); }
              catch (error) { toast.error(apiError(error)); }
            }}>Download original</Button>}
            <Button variant="outline" size="sm" onClick={() => downloadText(editedText, `${doc.name}.txt`)}>
              <Download className="h-3.5 w-3.5" />
              TXT
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadJSON(doc, `${doc.name}.json`)}>
              <Download className="h-3.5 w-3.5" />
              JSON
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <DocumentCanvas
            document={doc}
            showBoxes={showBoxes}
            onToggleBoxes={() => setShowBoxes((v) => !v)}
            showPreprocessed={showPre}
            onTogglePreprocessed={() => setShowPre((v) => !v)}
          />
        </div>

        <div className="space-y-4 lg:col-span-6">
          {/* Metadata */}
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold">Processing Summary</h2>
            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-(--fg-muted)">Method</dt>
                <dd className="mt-0.5 font-medium">{PROCESSING_METHOD_LABELS[doc.method]}</dd>
              </div>
              <div>
                <dt className="text-(--fg-muted)">Engine</dt>
                <dd className="mt-0.5 font-mono text-[11px]">{doc.ocrResult.engine}</dd>
              </div>
              <div>
                <dt className="text-(--fg-muted)">Est. Cost (sim)</dt>
                <dd className="mt-0.5 font-mono">{formatCurrency(doc.estimatedCostUsd)}</dd>
              </div>
              <div>
                <dt className="text-(--fg-muted)">Latency (sim)</dt>
                <dd className="mt-0.5 font-mono">{formatLatency(doc.processingTimeMs)}</dd>
              </div>
              <div>
                <dt className="text-(--fg-muted)">Model Confidence</dt>
                <dd className="mt-0.5 font-mono">{formatConfidence(doc.confidence)}</dd>
              </div>
              <div>
                <dt className="text-(--fg-muted)">Classification</dt>
                <dd className="mt-0.5">
                  <Badge variant="info">
                    {DOCUMENT_CATEGORY_LABELS[doc.category]} ({formatConfidence(doc.classificationConfidence)})
                  </Badge>
                </dd>
              </div>
            </dl>
            {doc.ocrResult.fallbackReason && (
              <p className="mt-3 rounded-md border border-brand/30 bg-amber-500/8 px-3 py-2 text-xs">
                <strong className="text-brand dark:text-amber-400">Fallback reason:</strong>{' '}
                {doc.ocrResult.fallbackReason}
              </p>
            )}
          </Card>

          {/* Side-by-side comparison */}
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold">Baseline vs Enhanced Recognition</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-[11px] font-medium text-(--fg-muted)">Baseline OCR</p>
                <pre className="whitespace-pre-wrap rounded-md border border-(--border) bg-(--bg-secondary) p-2.5 font-mono text-[11px]">
                  {doc.ocrResult.baselineText}
                </pre>
              </div>
              <div>
                <p className="mb-1 text-[11px] font-medium text-brand">Hybrid / Enhanced</p>
                <pre className="whitespace-pre-wrap rounded-md border border-brand/40 bg-amber-500/5 p-2.5 font-mono text-[11px]">
                  {doc.ocrResult.hybridText}
                </pre>
              </div>
            </div>
          </Card>

          {/* Manual Correction */}
          <Card className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Manual Correction</h2>
              <Button
                size="xs"
                onClick={async () => {
                  await updateText.mutateAsync({ id: doc.id, text: editedText });
                  toast.success('Manual correction saved');
                }}
              >
                <Save className="h-3 w-3" />
                Save Correction
              </Button>
            </div>
            <Textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="min-h-30 font-mono text-xs"
            />
          </Card>

          {/* Latency Breakdown */}
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold">Latency Breakdown</h2>
            <div className="space-y-1.5 text-xs">
              {Object.entries(breakdown).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="capitalize text-(--fg-muted)">
                    {k.replace(/Ms$/, '').replace(/([A-Z])/g, ' $1')}
                  </span>
                  <span className="font-mono tabular-nums">{v} ms</span>
                </div>
              ))}
            </div>
          </Card>

          {/* History */}
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold">Processing History</h2>
            <div className="space-y-2 text-xs">
              {doc.history.map((h) => (
                <div key={h.id} className="flex justify-between gap-2 border-b border-(--border) pb-1.5">
                  <div>
                    <span className="font-medium">{h.event}</span>
                    <span className="ml-2 text-(--fg-muted)">{h.detail}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-(--fg-muted)">
                    {formatDateTime(h.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
