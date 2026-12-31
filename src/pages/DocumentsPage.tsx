import { formatConfidence } from '../utils/format';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowUpDown,
  Eye,
  Grid,
  List,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  useDeleteDocuments,
  useDocument,
  useDocuments,
  useReprocessDocument,
} from '../hooks/useQueries';
import { useDebounce } from '../hooks/useDebounce';
import {
  DOCUMENT_CATEGORY_LABELS,
  PROCESSING_METHOD_LABELS,
  type Document,
} from '../types';
import { formatDate, formatLatency } from '../utils/format';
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

export function DocumentsPage() {
  const navigate = useNavigate();
  const { data: documents, isLoading } = useDocuments();
  const deleteDocs = useDeleteDocuments();
  const reprocess = useReprocessDocument();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [sortBy, setSortBy] = useState<'date' | 'confidence' | 'latency'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [drawerDoc, setDrawerDoc] = useState<Document | null>(null);
  const { data: drawerDetail, isLoading: drawerLoading } = useDocument(drawerDoc?.id || '');
  const pageSize = 8;

  const filtered = useMemo(() => {
    const list = (documents ?? []).filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (methodFilter !== 'all' && d.method !== methodFilter) return false;
      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase();
        return (
          d.name.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q) ||
          (d.issuer?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
    return list.sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortBy === 'confidence') return ((a.confidence ?? -1) - (b.confidence ?? -1)) * mul;
      if (sortBy === 'latency') return (a.processingTimeMs - b.processingTimeMs) * mul;
      return (new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()) * mul;
    });
  }, [documents, debouncedSearch, statusFilter, categoryFilter, methodFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (col: 'date' | 'confidence' | 'latency') => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    await deleteDocs.mutateAsync(selectedIds);
    toast.success(`Deleted ${selectedIds.length} document(s)`);
    setSelectedIds([]);
  };

  const handleBulkReprocess = async () => {
    for (const id of selectedIds) {
      await reprocess.mutateAsync({ id, method: 'hybrid' });
    }
    toast.success(`Reprocessed ${selectedIds.length} document(s)`);
    setSelectedIds([]);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Search, preview, and reprocess workspace documents."
        badge={<SimulatedBadge />}
        actions={
          <div className="flex items-center gap-1 rounded-md border border-(--border) bg-(--bg-surface) p-0.5">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="xs"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
            >
              <List className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="xs"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <Grid className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card className="mb-4 flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-55 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-(--fg-muted)" />
          <Input
            placeholder="Search by name, ID, or issuer…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="all">All statuses</option>
          <option value="processed">Processed</option>
          <option value="needs_review">Needs Review</option>
          <option value="failed">Failed</option>
        </Select>
        <Select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}>
          <option value="all">All categories</option>
          {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </Select>
        <Select value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }}>
          <option value="all">All methods</option>
          <option value="traditional_ocr">Traditional OCR</option>
          <option value="llm_vision">LLM Vision</option>
          <option value="hybrid">Hybrid OCR + LLM</option>
        </Select>
      </Card>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand/40 bg-amber-500/8 px-3 py-2 text-xs">
          <span className="font-medium">{selectedIds.length} document(s) selected</span>
          <div className="flex gap-2">
            <Button variant="outline" size="xs" onClick={handleBulkReprocess}>
              <RefreshCw className="h-3 w-3" />
              Bulk Reprocess (Hybrid)
            </Button>
            <Button variant="danger" size="xs" onClick={handleBulkDelete}>
              <Trash2 className="h-3 w-3" />
              Delete Selected
            </Button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No documents match your filters"
          description="Try clearing the search query or changing the status/category filters."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setCategoryFilter('all');
                setMethodFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-(--border) bg-(--bg-secondary) font-mono text-[11px] uppercase tracking-wider text-(--fg-muted)">
                <tr>
                  <th className="w-9 px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all on page"
                      checked={paginated.length > 0 && paginated.every((d) => selectedIds.includes(d.id))}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? paginated.map((d) => d.id) : [])
                      }
                    />
                  </th>
                  <th className="px-3 py-2.5">Document</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Format</th>
                  <th className="px-3 py-2.5">Pages</th>
                  <th className="px-3 py-2.5">
                    <button type="button" className="inline-flex items-center gap-1" onClick={() => toggleSort('confidence')}>
                      Conf <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-3 py-2.5">
                    <button type="button" className="inline-flex items-center gap-1" onClick={() => toggleSort('latency')}>
                      Time <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">
                    <button type="button" className="inline-flex items-center gap-1" onClick={() => toggleSort('date')}>
                      Uploaded <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--border)">
                {paginated.map((doc) => (
                  <tr key={doc.id} className="hover:bg-(--bg-secondary)/50">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${doc.name}`}
                        checked={selectedIds.includes(doc.id)}
                        onChange={() => toggleSelect(doc.id)}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <Link
                        to={`/app/documents/${doc.id}`}
                        className="font-medium text-(--fg) hover:text-brand"
                      >
                        {doc.name}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-(--fg-muted)">
                      {DOCUMENT_CATEGORY_LABELS[doc.category]}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">{doc.format}</td>
                    <td className="px-3 py-2.5 font-mono tabular-nums">{doc.pagesCount}</td>
                    <td className="px-3 py-2.5 font-mono tabular-nums">
                      {formatConfidence(doc.confidence)}
                    </td>
                    <td className="px-3 py-2.5">{PROCESSING_METHOD_LABELS[doc.method]}</td>
                    <td className="px-3 py-2.5 font-mono tabular-nums">
                      {formatLatency(doc.processingTimeMs)}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge
                        variant={
                          doc.status === 'processed'
                            ? 'success'
                            : doc.status === 'failed'
                              ? 'error'
                              : 'warning'
                        }
                      >
                        {doc.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-(--fg-muted)">
                      {formatDate(doc.uploadedAt)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDrawerDoc(doc)}
                          title="Quick preview"
                          aria-label={`Preview ${doc.name}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={async () => {
                            await reprocess.mutateAsync({ id: doc.id, method: 'hybrid' });
                            toast.success(`Reprocessed ${doc.name}`);
                          }}
                          title="Reprocess document"
                          aria-label={`Reprocess ${doc.name}`}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-(--border) px-4 py-2.5 text-xs text-(--fg-muted)">
            <span>
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}
            </span>
            <div className="flex gap-1.5">
              <Button variant="outline" size="xs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <span className="px-2 py-1 font-mono">
                {page}/{totalPages}
              </span>
              <Button variant="outline" size="xs" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {paginated.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge variant={doc.status === 'processed' ? 'success' : doc.status === 'failed' ? 'error' : 'warning'}>
                    {doc.status.replace('_', ' ')}
                  </Badge>
                  <span className="font-mono text-[10px] text-(--fg-muted)">{doc.format}</span>
                </div>
                <Link to={`/app/documents/${doc.id}`} className="mt-2.5 block truncate text-sm font-semibold hover:text-brand">
                  {doc.name}
                </Link>
                <p className="mt-0.5 text-xs text-(--fg-muted)">
                  {DOCUMENT_CATEGORY_LABELS[doc.category]}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-(--border) pt-2.5 font-mono text-[11px] text-(--fg-muted)">
                <span>{formatConfidence(doc.confidence)} conf</span>
                <span>{formatLatency(doc.processingTimeMs)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Preview Drawer */}
      {drawerDoc && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          onClick={() => setDrawerDoc(null)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-(--border) bg-(--bg-surface) p-5 shadow-xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-(--border) pb-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{drawerDoc.name}</p>
                <p className="text-xs text-(--fg-muted)">
                  {DOCUMENT_CATEGORY_LABELS[drawerDoc.category]} · {drawerDoc.format}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setDrawerDoc(null)} aria-label="Close drawer">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <pre className="mt-4 whitespace-pre-wrap rounded-md border border-(--border) bg-(--bg-secondary) p-3 font-mono text-[11px] leading-relaxed">
              {drawerLoading ? "Loading transcription…" : drawerDetail?.ocrResult.hybridText || "No transcription available."}
            </pre>
            <div className="mt-4 flex gap-2">
              <Button className="flex-1" size="sm" onClick={() => navigate(`/app/documents/${drawerDoc.id}`)}>
                Open Full Details
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDrawerDoc(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
