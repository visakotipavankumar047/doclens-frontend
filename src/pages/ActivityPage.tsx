import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { useActivity } from '../hooks/useQueries';
import { formatDateTime } from '../utils/format';
import {
  Badge,
  Card,
  Input,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
} from '../components/ui/primitives';

export function ActivityPage() {
  const { data: events, isLoading } = useActivity();
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return (events ?? []).filter((ev) => {
      if (severity !== 'all' && ev.severity !== severity) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          ev.message.toLowerCase().includes(q) ||
          ev.source.toLowerCase().includes(q) ||
          ev.executionId.toLowerCase().includes(q) ||
          ev.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [events, severity, search]);

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  return (
    <div>
      <PageHeader
        title="Activity Logs"
        description="Searchable technical event stream for uploads, preprocessing, fallbacks, corrections, and benchmarks."
        badge={<SimulatedBadge />}
      />

      <Card className="mb-4 flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-55 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-(--fg-muted)" />
          <Input
            placeholder="Search message, source, or execution ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="all">All severities</option>
          <option value="info">Info</option>
          <option value="success">Success</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
        </Select>
      </Card>

      <Card className="divide-y divide-(--border) overflow-hidden">
        {filtered.map((ev) => {
          const open = expandedId === ev.id;
          return (
            <div key={ev.id} className="text-xs">
              <button
                type="button"
                onClick={() => setExpandedId(open ? null : ev.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-(--bg-secondary)/50"
              >
                {open ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-(--fg-muted)" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-(--fg-muted)" />}
                <span className="hidden w-36 shrink-0 font-mono text-[11px] text-(--fg-muted) sm:inline">
                  {formatDateTime(ev.timestamp)}
                </span>
                <Badge
                  variant={
                    ev.severity === 'error'
                      ? 'error'
                      : ev.severity === 'warning'
                        ? 'warning'
                        : ev.severity === 'success'
                          ? 'success'
                          : 'info'
                  }
                >
                  {ev.severity}
                </Badge>
                <span className="min-w-0 flex-1 truncate font-medium">{ev.message}</span>
                <span className="hidden font-mono text-[10px] text-(--fg-muted) md:inline">
                  {ev.executionId}
                </span>
              </button>
              {open && (
                <div className="border-t border-(--border) bg-(--bg-secondary)/40 px-10 py-3 font-mono text-[11px]">
                  <p className="mb-1 text-(--fg-muted)">
                    type: {ev.type} · source: {ev.source} · executionId: {ev.executionId}
                  </p>
                  <pre className="overflow-x-auto">{JSON.stringify(ev.metadata, null, 2)}</pre>
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}
