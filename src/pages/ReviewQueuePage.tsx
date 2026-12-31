import { formatConfidence } from '../utils/format';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, SkipForward, X } from 'lucide-react';
import { useReviews, useUpdateReview } from '../hooks/useQueries';
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from '../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
} from '../components/ui/primitives';

export function ReviewQueuePage() {
  const { data: reviews, isLoading } = useReviews();
  const updateReview = useUpdateReview();

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [draft, setDraft] = useState<{ id: string; text: string; category: DocumentCategory }>();

  const items = reviews ?? [];
  const active = items[selectedIdx] ?? items[0];

  const editText = active && draft?.id === active.id ? draft.text : active?.currentText ?? '';
  const editCat = active && draft?.id === active.id ? draft.category : active?.category ?? 'unknown';
  const setEditText = (text: string) => active && setDraft({ id: active.id, text, category: editCat });
  const setEditCat = (category: DocumentCategory) => active && setDraft({ id: active.id, text: editText, category });

  const handleAction = useCallback(
    async (status: 'approved' | 'rejected' | 'corrected') => {
      if (!active) return;
      const manuallyCorrected = status === 'corrected' || editText !== active.llmText;
      await updateReview.mutateAsync({
        id: active.id,
        patch: {
          status: manuallyCorrected && status === 'approved' ? 'corrected' : status,
          currentText: editText,
          category: editCat,
          manuallyCorrected,
        },
      });
      toast.success(`Item marked as ${status}`);
      if (selectedIdx < items.length - 1) setSelectedIdx((i) => i + 1);
    },
    [active, editCat, editText, items.length, selectedIdx, updateReview],
  );

  // Keyboard shortcuts: A approve, R reject, S skip, J/K navigate
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === 'a') handleAction('approved');
      else if (k === 'r') handleAction('rejected');
      else if (k === 's' || k === 'j') setSelectedIdx((i) => Math.min(items.length - 1, i + 1));
      else if (k === 'k') setSelectedIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAction, items.length]);

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (!active) {
    return (
      <div>
        <PageHeader title="Review Queue" description="Review flagged transcriptions and classifications." />
        <EmptyState
        icon={<Check className="h-5 w-5" />}
        title="Review queue is empty"
        description="No documents currently need review."
        />
      </div>
    );
  }

  const pendingCount = items.filter((r) => r.status === 'pending').length;

  return (
    <div>
      <PageHeader
        title="Review Queue"
        description="Human-in-the-loop verification for low-confidence text, OCR/LLM conflicts, and uncertain classifications."
        badge={<SimulatedBadge label={`${pendingCount} Pending`} />}
        actions={
          <div className="hidden items-center gap-1.5 font-mono text-[11px] text-(--fg-muted) sm:flex">
            <kbd className="rounded border border-(--border) px-1.5 py-0.5">A</kbd> Approve
            <kbd className="ml-2 rounded border border-(--border) px-1.5 py-0.5">R</kbd> Reject
            <kbd className="ml-2 rounded border border-(--border) px-1.5 py-0.5">S/J</kbd> Next
            <kbd className="ml-2 rounded border border-(--border) px-1.5 py-0.5">K</kbd> Prev
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Queue List */}
        <Card className="divide-y divide-(--border) overflow-hidden lg:col-span-4">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`flex w-full items-start justify-between gap-2 p-3.5 text-left text-xs transition-colors ${
                idx === selectedIdx ? 'bg-amber-500/10' : 'hover:bg-(--bg-secondary)'
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.fieldLabel}</p>
                <p className="truncate text-[11px] text-(--fg-muted)">{item.documentName}</p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <Badge variant={item.priority === 'high' ? 'error' : 'warning'}>
                    {item.priority}
                  </Badge>
                  <Badge variant="neutral">{item.reason.replace(/_/g, ' ')}</Badge>
                </div>
              </div>
              <Badge
                variant={
                  item.status === 'pending'
                    ? 'neutral'
                    : item.status === 'rejected'
                      ? 'error'
                      : 'success'
                }
              >
                {item.manuallyCorrected ? 'Edited' : item.status}
              </Badge>
            </button>
          ))}
        </Card>

        {/* Active Review Workbench */}
        <Card className="space-y-4 p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-(--border) pb-3">
            <div>
              <h2 className="text-base font-semibold">{active.fieldLabel}</h2>
              <p className="text-xs text-(--fg-muted)">
                {active.documentName} · Page {active.pageNumber} · Confidence{' '}
                <span className="font-mono">{formatConfidence(active.confidence)}</span>
              </p>
            </div>
            <Badge variant={active.status === 'pending' ? 'warning' : 'success'}>
              {active.manuallyCorrected ? 'Manually Corrected' : active.status}
            </Badge>
          </div>

          {/* Crop Preview Mock */}
          <div className="rounded-md border border-[#D4D1C8] bg-[#F5F2EB] p-4 text-charcoal">
            <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted">
              {active.bbox ? `Source region (${active.bbox.width}% × ${active.bbox.height}%)` : `Page ${active.pageNumber} transcription`}
            </p>
            <p className="font-mono text-base font-semibold blur-[0.4px]">
              {active.ocrText}
            </p>
          </div>

          {/* Alternative predictions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setEditText(active.ocrText)}
              className="rounded-md border border-(--border) p-3 text-left text-xs hover:border-brand"
            >
              <p className="text-[11px] font-medium text-(--fg-muted)">Baseline OCR Prediction</p>
              <p className="mt-1 font-mono font-medium">{active.ocrText}</p>
            </button>
            <button
              type="button"
              onClick={() => setEditText(active.llmText)}
              className="rounded-md border border-brand/40 bg-amber-500/5 p-3 text-left text-xs hover:border-brand"
            >
              <p className="text-[11px] font-medium text-brand dark:text-amber-400">
                Vision LLM Suggestion
              </p>
              <p className="mt-1 font-mono font-medium">{active.llmText}</p>
            </button>
          </div>

          {/* Correction inputs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-(--fg-muted)">
                Final Verified Value (Manual edits tracked separately)
              </label>
              <Input
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="font-mono"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-(--fg-muted)">
                Document Category
              </label>
              <Select
                className="w-full"
                value={editCat}
                onChange={(e) => setEditCat(e.target.value as DocumentCategory)}
              >
                {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--border) pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedIdx((i) => Math.min(items.length - 1, i + 1))}
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip (S)
            </Button>
            <div className="flex gap-2">
              <Button variant="danger" size="sm" onClick={() => handleAction('rejected')}>
                <X className="h-3.5 w-3.5" />
                Reject (R)
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleAction('corrected')}>
                Save Edit
              </Button>
              <Button size="sm" onClick={() => handleAction('approved')}>
                <Check className="h-3.5 w-3.5" />
                Approve (A)
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
