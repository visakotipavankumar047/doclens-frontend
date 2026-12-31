import { formatConfidence } from '../utils/format';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  FileText,
  FlaskConical,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import { useAnalytics, useBenchmarks, useDocuments, useReviews } from '../hooks/useQueries';
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from '../types';
import { formatCurrency, formatLatency, formatPercent, formatRelative } from '../utils/format';
import { ChartCard } from '../components/charts/ChartCard';
import { CHART_COLORS, CHART_TOOLTIP_STYLE } from '../components/charts/chartTheme';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
  StatCard,
} from '../components/ui/primitives';

export function DashboardPage() {
  const { data: documents, isLoading } = useDocuments();
  const { data: analytics } = useAnalytics();
  const { data: benchmarks } = useBenchmarks();
  const { data: reviews } = useReviews();

  const [dateRange, setDateRange] = useState<'7d' | '14d' | '30d'>('14d');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filteredDocs = useMemo(() => {
    if (!documents) return [];
    if (categoryFilter === 'all') return documents;
    return documents.filter((d) => d.category === categoryFilter);
  }, [documents, categoryFilter]);

  const trends = useMemo(() => {
    if (!analytics?.trends) return [];
    if (dateRange === '7d') return analytics.trends.slice(-7);
    return analytics.trends.slice(dateRange === '14d' ? -14 : -30);
  }, [analytics, dateRange]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    filteredDocs.forEach((d) => {
      map.set(d.category, (map.get(d.category) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([cat, count]) => ({
      name: DOCUMENT_CATEGORY_LABELS[cat as DocumentCategory] || cat,
      count,
    }));
  }, [filteredDocs]);

  const confidenceDist = useMemo(() => {
    const bins = [
      { range: '0–50%', count: 0 },
      { range: '50–70%', count: 0 },
      { range: '70–85%', count: 0 },
      { range: '85–100%', count: 0 },
    ];
    filteredDocs.forEach((d) => {
      if (d.confidence == null) return;
      if (d.confidence < 0.5) bins[0].count++;
      else if (d.confidence < 0.7) bins[1].count++;
      else if (d.confidence < 0.85) bins[2].count++;
      else bins[3].count++;
    });
    return bins;
  }, [filteredDocs]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  const processedDocs = filteredDocs.filter((doc) => doc.processedAt || doc.status === "processed");
  const totalDocs = processedDocs.length;
  const fallbackDocs = filteredDocs.filter((d) => d.ocrResult.fallbackTriggered).length;
  const avgLatency =
    totalDocs ? processedDocs.reduce((s, d) => s + d.processingTimeMs, 0) / totalDocs : null;
  const totalCost = processedDocs.some((doc) => doc.estimatedCostUsd == null) ? null
    : processedDocs.reduce((s, d) => s + (d.estimatedCostUsd ?? 0), 0);
  const pendingReviewCount =
    reviews?.filter((r) => r.status === 'pending').length ?? 0;
  const attentionDocs = filteredDocs.filter(
    (d) => d.status === 'needs_review' || d.status === 'failed' || (d.confidence != null && d.confidence < 0.7),
  );
  const hybridMetric = benchmarks?.[0]?.metrics.find((m) => m.method === 'hybrid');

  return (
    <div>
      <PageHeader
        title="Operations Dashboard"
        description="OCR processing overview, fallback routing rates, and recent benchmark activity."
        badge={<SimulatedBadge />}
        actions={
          <>
            <Select
              aria-label="Date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '7d' | '14d' | '30d')}
            >
              <option value="7d">Last 7 days</option>
              <option value="14d">Last 14 days</option>
              <option value="30d">Last 30 days</option>
            </Select>
            <Select
              aria-label="Category filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
            <Link to="/app/studio">
              <Button size="sm">
                <ScanLine className="h-3.5 w-3.5" />
                Open Studio
              </Button>
            </Link>
          </>
        }
      />

      {/* KPI Row */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Documents Processed"
          value={String(totalDocs)}
          icon={<FileText className="h-4 w-4" />}
        />
        <StatCard
          label="Hybrid Character Accuracy"
          value={formatPercent(hybridMetric?.characterAccuracy)}
          icon={<Sparkles className="h-4 w-4" />}
        />
        <StatCard
          label="Avg Processing Time"
          value={formatLatency(avgLatency)}
          delta="hybrid"
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="LLM Fallback Rate"
          value={formatPercent((fallbackDocs / (totalDocs || 1)) * 100, 0)}
          delta={`${fallbackDocs} docs`}
          icon={<FlaskConical className="h-4 w-4" />}
        />
        <StatCard
          label="Est. Processing Cost"
          value={formatCurrency(totalCost, 3)}
          icon={<DollarSign className="h-4 w-4" />}
        />
        <StatCard
          label="Awaiting Review"
          value={String(pendingReviewCount)}
          delta={pendingReviewCount > 0 ? 'action needed' : 'clear'}
          deltaTone={pendingReviewCount > 0 ? 'negative' : 'positive'}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
      </div>

      {/* Charts Grid */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="OCR Processing Volume"
          subtitle="Documents processed over time"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trends}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="processed"
                name="Documents"
                stroke={CHART_COLORS.hybrid}
                fill={CHART_COLORS.hybrid}
                fillOpacity={0.14}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Traditional OCR vs Hybrid Accuracy"
          subtitle="Ground-truth character accuracy comparison (%)"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Line
                type="monotone"
                dataKey="traditionalAcc"
                name="Traditional OCR"
                stroke={CHART_COLORS.traditional}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="hybridAcc"
                name="Hybrid OCR + LLM"
                stroke={CHART_COLORS.hybrid}
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Model Confidence Distribution"
          subtitle="Self-reported confidence (distinct from ground-truth accuracy)"
          heightClass="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={confidenceDist}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Documents" fill={CHART_COLORS.llm} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Fallback Activation Rate (%)"
          subtitle="Share of documents invoking selective LLM recovery"
          heightClass="h-56"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trends}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="fallbackRate"
                name="Fallback Rate %"
                stroke={CHART_COLORS.warning}
                fill={CHART_COLORS.warning}
                fillOpacity={0.18}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Lower operational row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Category Breakdown */}
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-semibold">Document Category Breakdown</h3>
          <div className="space-y-2.5">
            {categoryBreakdown.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="truncate text-(--fg)">{item.name}</span>
                  <span className="font-mono text-(--fg-muted)">{item.count}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-(--bg-secondary)">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${Math.min(100, (item.count / (totalDocs || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Attention Queue */}
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Needs Attention</h3>
            <Link to="/app/review" className="text-xs text-brand hover:underline">
              Review queue
            </Link>
          </div>
          <div className="space-y-2">
            {attentionDocs.length === 0 ? (
              <p className="text-xs text-(--fg-muted)">No low-confidence or failed documents in this filter.</p>
            ) : (
              attentionDocs.slice(0, 4).map((doc) => (
                <Link
                  key={doc.id}
                  to={`/app/documents/${doc.id}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-(--border) p-2.5 text-xs hover:bg-(--bg-secondary)"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{doc.name}</p>
                    <p className="text-[11px] text-(--fg-muted)">
                      {DOCUMENT_CATEGORY_LABELS[doc.category]} · conf {formatConfidence(doc.confidence)}
                    </p>
                  </div>
                  <Badge variant={doc.status === 'failed' ? 'error' : 'warning'}>
                    {doc.status === 'failed' ? 'Failed' : 'Review'}
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </Card>

        {/* Recent Benchmarks & Jobs */}
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Recent Benchmarks</h3>
            <Link to="/app/benchmarks" className="inline-flex items-center gap-1 text-xs text-brand hover:underline">
              All runs <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {benchmarks?.slice(0, 3).map((b) => {
              const h = b.metrics.find((m) => m.method === 'hybrid');
              return (
                <Link
                  key={b.id}
                  to={`/app/benchmarks/${b.id}`}
                  className="block rounded-md border border-(--border) p-2.5 text-xs hover:bg-(--bg-secondary)"
                >
                  <p className="font-medium">{b.name}</p>
                  <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-(--fg-muted)">
                    <span>{formatPercent(h?.characterAccuracy ?? 0)} acc (sim)</span>
                    <span>{formatRelative(b.createdAt)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
