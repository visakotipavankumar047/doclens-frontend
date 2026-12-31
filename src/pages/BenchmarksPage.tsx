import { IS_MOCK_MODE } from '../lib/api';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ArrowRight, Loader2, Play } from 'lucide-react';
import { useBenchmarks, useDatasets, useRunBenchmark } from '../hooks/useQueries';
import { DEGRADATION_LABELS, DOCUMENT_CATEGORY_LABELS } from '../types';
import { formatCurrency, formatLatency, formatPercent, formatRelative } from '../utils/format';
import { ChartCard } from '../components/charts/ChartCard';
import { CHART_COLORS, CHART_TOOLTIP_STYLE } from '../components/charts/chartTheme';
import {
  Badge,
  Button,
  Card,
  InfoTooltip,
  Input,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
  Switch,
} from '../components/ui/primitives';

const schema = z.object({
  name: z.string().min(3, 'Enter an experiment name'),
  datasetId: z.string().min(1),
  baselineEngine: z.string().min(1),
  llmModel: z.string().min(1),
  language: z.enum(['en', 'de', 'auto']),
  split: z.enum(['validation', 'test']),
  confidenceThreshold: z.number().min(0.4).max(0.95),
  documentCount: z.number().int().min(1).max(25),
  maxBudgetUsd: z.number().min(0.05).max(50),
});

type FormValues = z.infer<typeof schema>;

export function BenchmarksPage() {
  const { data: benchmarks, isLoading } = useBenchmarks();
  const { data: datasets } = useDatasets();
  const runBenchmark = useRunBenchmark();

  const [allowCloud, setAllowCloud] = useState(false);
  const [enableHybrid, setEnableHybrid] = useState(true);
  const [preprocessing, setPreprocessing] = useState({
    deskew: true,
    denoise: true,
    contrastEnhancement: true,
    binarization: false,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: 'OCR Threshold Experiment',
      datasetId: IS_MOCK_MODE ? 'ds-construction-v2' : '',
      baselineEngine: 'rapidocr',
      llmModel: 'openai-vision',
      language: 'auto',
      split: 'test',
      confidenceThreshold: 0.8,
      documentCount: 8,
      maxBudgetUsd: 1.0,
    },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      const run = await runBenchmark.mutateAsync({ ...values, enableHybrid, preprocessing, allowCloud });
      toast.success(`Benchmark "${run.name}" completed`);
    } catch {
      // The mutation displays the API error.
    }
  };

  if (isLoading) return <Skeleton className="h-150 w-full" />;

  const latest = benchmarks?.[0];

  const cerWerData = (latest?.metrics ?? []).map((m) => ({
    name: m.engineLabel,
    CER: Number((m.cer * 100).toFixed(2)),
    WER: Number((m.wer * 100).toFixed(2)),
  }));

  const costVsAcc = (latest?.metrics ?? []).map((m) => ({
    name: m.engineLabel,
    cost: m.costPerDocUsd == null ? null : Number((m.costPerDocUsd * 1000).toFixed(2)),
    accuracy: Number(m.characterAccuracy.toFixed(1)),
    latency: m.avgLatencyMs == null ? null : Math.round(m.avgLatencyMs),
  }));

  const categoryChart = (latest?.categoryBreakdown ?? []).map((c) => ({
    name: DOCUMENT_CATEGORY_LABELS[c.category].split(' ')[0],
    Traditional: c.traditional,
    LLM: c.llm,
    Hybrid: c.hybrid,
  }));

  const degradationChart = (latest?.degradationBreakdown ?? []).map((d) => ({
    name: DEGRADATION_LABELS[d.degradation].split(' ')[0],
    Traditional: d.traditional,
    LLM: d.llm,
    Hybrid: d.hybrid,
  }));

  return (
    <div>
      <PageHeader
        title="OCR Benchmark Laboratory"
        description="Compare Traditional OCR, Vision LLM, and Hybrid fallback using ground-truth CER and WER — never model confidence."
        badge={<SimulatedBadge label="Synthetic Demo Data" />}
      />

      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Experiment Config Form */}
        <Card className="p-4 xl:col-span-4">
          <h2 className="mb-3 text-sm font-semibold">Run New Benchmark</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block text-(--fg-muted)">Experiment Name</label>
              <Input {...register('name')} />
              {errors.name && <p className="mt-0.5 text-[11px] text-error">{errors.name.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-(--fg-muted)">Dataset</label>
              <Select className="w-full" {...register('datasetId')}>
                <option value="">Choose a dataset</option>
                {(datasets ?? []).map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.name} (v{ds.version})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-(--fg-muted)">Baseline OCR</label>
                <Select className="w-full" {...register('baselineEngine')}>
                  <option value="rapidocr">RapidOCR</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-(--fg-muted)">Vision LLM</label>
                <Select className="w-full" {...register('llmModel')}>
                  <option value="openai-vision">OpenAI Vision</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label>Dataset split
                <Select className="w-full" {...register('split')}>
                  <option value="test">Test</option><option value="validation">Validation</option>
                </Select>
              </label>
              <label>Language
                <Select className="w-full" {...register('language')}>
                  <option value="auto">Any language</option><option value="en">English</option><option value="de">German</option>
                </Select>
              </label>
            </div>
            {!IS_MOCK_MODE && <label className="flex items-center gap-2">
              <input type="checkbox" checked={allowCloud} onChange={(event) => setAllowCloud(event.target.checked)} />
              Authorize sending benchmark pages to OpenAI
            </label>}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-(--fg-muted)">Threshold</label>
                <Input type="number" step="0.05" {...register('confidenceThreshold', { valueAsNumber: true })} />
              </div>
              <div>
                <label className="mb-1 block text-(--fg-muted)">Docs</label>
                <Input type="number" {...register('documentCount', { valueAsNumber: true })} />
              </div>
              <div>
                <label className="mb-1 block text-(--fg-muted)">Max $</label>
                <Input type="number" step="0.1" {...register('maxBudgetUsd', { valueAsNumber: true })} />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-(--border) pt-2.5">
              <span>Enable Hybrid Fallback Pipeline</span>
              <Switch checked={enableHybrid} onCheckedChange={setEnableHybrid} label="Enable hybrid" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {(Object.keys(preprocessing) as Array<keyof typeof preprocessing>).map((k) => (
                <label key={k} className="flex items-center gap-1.5 text-(--fg-muted)">
                  <input
                    type="checkbox"
                    checked={preprocessing[k]}
                    onChange={(e) => setPreprocessing((p) => ({ ...p, [k]: e.target.checked }))}
                  />
                  {k.replace(/([A-Z])/g, ' $1')}
                </label>
              ))}
            </div>

            <Button type="submit" className="w-full" disabled={runBenchmark.isPending || !datasets?.length}>
              {runBenchmark.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              {runBenchmark.isPending ? 'Running benchmark…' : 'Run Benchmark'}
            </Button>
          </form>
        </Card>

        {/* Latest Run Aggregate Table */}
        <Card className="overflow-hidden xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--border) px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">{latest?.name}</h2>
              <p className="text-[11px] text-(--fg-muted)">
                {latest ? `Dataset ${latest.datasetName} · v${latest.datasetVersion}` : "Run an experiment to see measured results."}
              </p>
            </div>
            {latest && (
              <Link to={`/app/benchmarks/${latest.id}`}>
                <Button variant="outline" size="xs">
                  View Full Report <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-(--border) bg-(--bg-secondary) font-mono text-[10px] uppercase text-(--fg-muted)">
                <tr>
                  <th className="px-3 py-2.5">Pipeline</th>
                  <th className="px-3 py-2.5">
                    CER <InfoTooltip text="Character Error Rate: edit distance divided by ground-truth character count. Lower is better." />
                  </th>
                  <th className="px-3 py-2.5">
                    WER <InfoTooltip text="Word Error Rate: word-level edit distance divided by ground-truth word count. Lower is better." />
                  </th>
                  <th className="px-3 py-2.5">
                    Char Acc <InfoTooltip text="Measured as (1 − CER) × 100% against ground-truth transcription, not model confidence." />
                  </th>
                  <th className="px-3 py-2.5">Field Acc</th>
                  <th className="px-3 py-2.5">Avg / P95</th>
                  <th className="px-3 py-2.5">Cost / Doc</th>
                  <th className="px-3 py-2.5">Fallback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border) font-mono tabular-nums">
                {latest?.metrics.map((m) => (
                  <tr key={m.variant || m.method} className={m.method === 'hybrid' ? 'bg-amber-500/[0.04]' : ''}>
                    <td className="px-3 py-3 font-sans font-medium">
                      {m.engineLabel}
                    </td>
                    <td className="px-3 py-3">{(m.cer * 100).toFixed(2)}%</td>
                    <td className="px-3 py-3">{(m.wer * 100).toFixed(2)}%</td>
                    <td className="px-3 py-3 font-semibold">{formatPercent(m.characterAccuracy)}</td>
                    <td className="px-3 py-3">{formatPercent(m.fieldExtractionAccuracy)}</td>
                    <td className="px-3 py-3">
                      {formatLatency(m.avgLatencyMs)} / {formatLatency(m.p95LatencyMs)}
                    </td>
                    <td className="px-3 py-3">{formatCurrency(m.costPerDocUsd)}</td>
                    <td className="px-3 py-3">{formatPercent(m.fallbackRate, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Benchmark Visualizations */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="CER & WER Comparison (%)" subtitle="Lower is better — computed against ground truth">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cerWerData}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="CER" fill={CHART_COLORS.hybrid} radius={[4, 4, 0, 0]} />
              <Bar dataKey="WER" fill={CHART_COLORS.traditional} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Accuracy vs Processing Cost" subtitle="X: $ per 1,000 docs (sim) · Y: Char Accuracy %">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
              <XAxis type="number" dataKey="cost" name="$/1k docs" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis type="number" dataKey="accuracy" name="Accuracy %" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <ZAxis type="number" dataKey="latency" range={[120, 420]} name="Latency ms" />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter name="Pipelines" data={costVsAcc} fill={CHART_COLORS.hybrid} />
            </ScatterChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Performance by Document Category" subtitle="Measured character accuracy (%)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryChart}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--fg-muted)' }} />
              <YAxis domain={[40, 100]} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Traditional" fill={CHART_COLORS.traditional} />
              <Bar dataKey="Hybrid" fill={CHART_COLORS.hybrid} />
              <Bar dataKey="LLM" fill={CHART_COLORS.llm} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Performance by Degradation Type" subtitle="Measured character accuracy (%)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={degradationChart}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--fg-muted)' }} />
              <YAxis domain={[40, 100]} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Traditional" fill={CHART_COLORS.traditional} />
              <Bar dataKey="Hybrid" fill={CHART_COLORS.hybrid} />
              <Bar dataKey="LLM" fill={CHART_COLORS.llm} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Experiment History */}
      <Card className="overflow-hidden">
        <div className="border-b border-(--border) px-4 py-3">
          <h3 className="text-sm font-semibold">Experiment History</h3>
        </div>
        <div className="divide-y divide-(--border)">
          {(benchmarks ?? []).map((b) => {
            const h = b.metrics.find((m) => m.method === 'hybrid');
            return (
              <Link
                key={b.id}
                to={`/app/benchmarks/${b.id}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs hover:bg-(--bg-secondary)/50"
              >
                <div>
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-[11px] text-(--fg-muted)">
                    {b.datasetName} v{b.datasetVersion} · {b.results.length} docs · {formatRelative(b.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3 font-mono">
                  <Badge variant="brand">Hybrid {formatPercent(h?.characterAccuracy ?? 0)}</Badge>
                  <span className="text-(--fg-muted)">τ = {b.config.confidenceThreshold}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
