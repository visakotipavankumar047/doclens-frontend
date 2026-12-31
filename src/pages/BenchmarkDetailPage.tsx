import { useState } from 'react';
import { toast } from 'sonner';
import { IS_MOCK_MODE, apiError } from '../lib/api';
import { getBenchmarkExport, resumeBenchmark } from '../services/benchmarks/api';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { useBenchmark } from '../hooks/useQueries';
import { DOCUMENT_CATEGORY_LABELS } from '../types';
import { downloadCSV, downloadJSON, triggerDownload } from '../utils/export';
import { formatCurrency, formatLatency, formatPercent } from '../utils/format';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SimulatedBadge,
  Skeleton,
} from '../components/ui/primitives';

export function BenchmarkDetailPage() {
  const { id = '' } = useParams();
  const { data: run, isLoading, refetch } = useBenchmark(id);

  const [resuming, setResuming] = useState(false);

  if (isLoading) return <Skeleton className="h-130 w-full" />;
  if (!run) {
    return (
      <EmptyState
        icon={<ArrowLeft className="h-5 w-5" />}
        title="Benchmark not found"
        description="This benchmark run could not be found."
        action={<Link to="/app/benchmarks"><Button size="sm">Back to Benchmarks</Button></Link>}
      />
    );
  }

  const csvRows = run.results.map((r) => ({
    document: r.documentName,
    category: r.category,
    baseline_cer: r.baselineCer?.toFixed(4),
    hybrid_cer: r.hybridCer?.toFixed(4),
    llm_cer: r.llmCer?.toFixed(4),
    baseline_wer: r.baselineWer?.toFixed(4),
    hybrid_wer: r.hybridWer?.toFixed(4),
    hybrid_latency_ms: r.hybridLatencyMs,
    hybrid_cost_usd: r.hybridCostUsd,
    fallback_triggered: r.fallbackTriggered,
  }));

  const exportFile = async (format: 'csv' | 'json') => {
    try {
      if (!IS_MOCK_MODE) triggerDownload(await getBenchmarkExport(run.id, format), `${run.id}.${format}`);
      else if (format === 'csv') downloadCSV(csvRows, `${run.id}.csv`);
      else downloadJSON(run, `${run.id}.json`);
    } catch (error) {
      toast.error(apiError(error));
    }
  };
  return (
    <div>
      <PageHeader
        title={run.name}
        description={`Dataset ${run.datasetName} (v${run.datasetVersion}) · ${run.results.length} docs · τ = ${run.config.confidenceThreshold}`}
        badge={run.isSynthetic ? <Badge variant="neutral">Synthetic dataset</Badge> : <SimulatedBadge />}
        actions={
          <>
            <Link to="/app/benchmarks">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => exportFile('csv')}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportFile('json')}>
              <Download className="h-3.5 w-3.5" /> Export JSON
            </Button>
          </>
        }
      />

      {run.status === 'running' && !IS_MOCK_MODE && <Card className="mb-4 flex items-center justify-between p-4">
        <span>{run.progress ?? 0}% evaluated</span>
        <Button disabled={resuming} onClick={async () => {
          setResuming(true);
          try { await resumeBenchmark(id); await refetch(); }
          catch (error) { toast.error(apiError(error)); }
          finally { setResuming(false); }
        }}>{resuming ? 'Evaluating…' : 'Resume benchmark'}</Button>
      </Card>}
      {/* Summary Cards */}
      <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
        {run.metrics.map((m) => (
          <Card key={m.variant || m.method} className={`p-4 ${m.method === 'hybrid' ? 'border-brand/50' : ''}`}>
            <p className="text-xs font-semibold text-(--fg)">{m.engineLabel}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div>
                <span className="text-(--fg-muted)">Char Acc</span>
                <p className="text-base font-semibold">{formatPercent(m.characterAccuracy)}</p>
              </div>
              <div>
                <span className="text-(--fg-muted)">CER / WER</span>
                <p className="text-sm font-medium">{(m.cer * 100).toFixed(1)}% / {(m.wer * 100).toFixed(1)}%</p>
              </div>
              <div>
                <span className="text-(--fg-muted)">Avg / P95</span>
                <p>{formatLatency(m.avgLatencyMs)} / {formatLatency(m.p95LatencyMs)}</p>
              </div>
              <div>
                <span className="text-(--fg-muted)">Total Cost</span>
                <p>{formatCurrency(m.totalCostUsd, 3)}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Per-Document Ground-Truth vs Baseline vs Enhanced */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Per-Document Comparisons (Ground Truth vs OCR vs Hybrid)</h2>
        {run.results.map((r) => (
          <Card key={r.documentId} className="p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">{r.documentName}</p>
                <p className="text-[11px] text-(--fg-muted)">
                  {DOCUMENT_CATEGORY_LABELS[r.category]} · {r.degradations.join(', ') || 'clean scan'}
                </p>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <Badge variant={(r.baselineCer ?? 0) > 0.05 ? 'error' : 'success'}>
                  Base CER {formatPercent(r.baselineCer == null ? null : r.baselineCer * 100)}
                </Badge>
                <Badge variant="brand">
                  Hybrid CER {formatPercent(r.hybridCer == null ? null : r.hybridCer * 100)}
                </Badge>
                {r.failed && <Badge variant="error">{r.errorNote || "Recognition failed"}</Badge>}
                {r.fallbackTriggered && <Badge variant="info">Fallback</Badge>}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 text-[11px] md:grid-cols-3">
              <div className="rounded border border-emerald-500/25 bg-emerald-500/5 p-2.5">
                <p className="mb-1 font-semibold text-[#15803D] dark:text-emerald-400">Ground Truth</p>
                <p className="font-mono leading-relaxed">{r.groundTruthText}</p>
              </div>
              <div className="rounded border border-(--border) bg-(--bg-secondary) p-2.5">
                <p className="mb-1 font-semibold text-(--fg-muted)">Baseline OCR</p>
                <p className="font-mono leading-relaxed">{r.baselineText}</p>
              </div>
              <div className="rounded border border-brand/35 bg-amber-500/5 p-2.5">
                <p className="mb-1 font-semibold text-brand dark:text-amber-400">LLM-Enhanced / Hybrid</p>
                <p className="font-mono leading-relaxed">{r.hybridText || r.llmText || "—"}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
