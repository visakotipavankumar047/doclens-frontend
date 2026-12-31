import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useAnalytics } from '../hooks/useQueries';
import { downloadCSV, downloadJSON } from '../utils/export';
import { ChartCard } from '../components/charts/ChartCard';
import { CHART_COLORS, CHART_TOOLTIP_STYLE } from '../components/charts/chartTheme';
import {
  Button,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
} from '../components/ui/primitives';

export function AnalyticsPage() {
  const { data, isLoading } = useAnalytics();
  const [range, setRange] = useState<'7d' | '14d'>('14d');

  if (isLoading || !data) return <Skeleton className="h-130 w-full" />;

  const trends = range === '7d' ? data.trends.slice(-7) : data.trends.slice(-14);

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Operational trends for throughput, latency percentiles, failure rates, human review load, and estimated spend."
        badge={<SimulatedBadge />}
        actions={
          <>
            <Select value={range} onChange={(e) => setRange(e.target.value as '7d' | '14d')}>
              <option value="7d">Last 7 days</option>
              <option value="14d">Last 14 days</option>
            </Select>
            <Button variant="outline" size="sm" onClick={() => downloadCSV(trends.map((row) => ({...row})), 'doclens-analytics.csv')}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadJSON(trends, 'doclens-analytics.json')}>
              <Download className="h-3.5 w-3.5" /> JSON
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Documents Processed & Cost Trend" subtitle="Daily throughput and estimated spend (USD)">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trends}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis yAxisId="docs" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis yAxisId="cost" orientation="right" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Area yAxisId="docs" type="monotone" dataKey="processed" name="Docs" stroke={CHART_COLORS.hybrid} fill={CHART_COLORS.hybrid} fillOpacity={0.14} />
              <Area yAxisId="cost" type="monotone" dataKey={(row) => row.estimatedCostUsd ?? row.costUsd}
                name="Estimated USD" stroke={CHART_COLORS.llm} fill={CHART_COLORS.llm} fillOpacity={0.1} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Average & P95 Latency (ms)" subtitle="Recorded processing times">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="avgLatencyMs" name="Avg Latency" stroke={CHART_COLORS.hybrid} strokeWidth={2} />
              <Line type="monotone" dataKey="p95LatencyMs" name="P95 Latency" stroke={CHART_COLORS.llm} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Failure Rate & Human Review Rate (%)" subtitle="Recorded reliability trends">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trends}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="failureRate" name="Failure %" fill={CHART_COLORS.error} />
              <Bar dataKey="reviewRate" name="Review %" fill={CHART_COLORS.warning} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Fallback Usage (%)" subtitle="Percentage of documents routed to Vision LLM">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="fallbackRate" name="Fallback %" stroke={CHART_COLORS.hybrid} strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
