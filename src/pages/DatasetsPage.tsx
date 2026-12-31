import { IS_MOCK_MODE } from '../lib/api';
import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, Save } from 'lucide-react';
import {
  useAddDatasetDocument,
  useCreateDataset,
  useDataset,
  useDocuments,
  useDatasets,
  useUpdateGroundTruth,
} from '../hooks/useQueries';
import { DEGRADATION_LABELS, DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from '../types';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  SimulatedBadge,
  Select,
  Skeleton,
  Textarea,
} from '../components/ui/primitives';

export function DatasetsPage() {
  const { data: datasets, isLoading } = useDatasets();
  const createDataset = useCreateDataset();
  const updateGT = useUpdateGroundTruth();
  const addDocument = useAddDatasetDocument();
  const { data: documents } = useDocuments();

  const [selectedId, setSelectedId] = useState<string>('ds-construction-v2');
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [gtDraft, setGtDraft] = useState('');
  const [newName, setNewName] = useState('');
  const [newDocumentId, setNewDocumentId] = useState('');
  const [split, setSplit] = useState<'train' | 'validation' | 'test'>('test');
  const [sourceGroup, setSourceGroup] = useState('');
  const [synthetic, setSynthetic] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [gtCategory, setGtCategory] = useState<DocumentCategory>('unknown');
  const [gtFields, setGtFields] = useState('');
  const summary = datasets?.find((d) => d.id === selectedId) ?? datasets?.[0];
  const { data: selected, isLoading: detailLoading } = useDataset(summary?.id || '');
  const activeDs = selected ?? summary;

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const ds = await createDataset.mutateAsync({
      name: newName.trim(),
      description: '',
      isSynthetic: synthetic,
      language: 'en',
    });
    setSelectedId(ds.id);
    setNewName('');
    toast.success(`Created dataset "${ds.name}"`);
  };

  return (
    <div>
      <PageHeader
        title="Datasets"
        description="Manage benchmark datasets, dataset splits, document variants, and versioned ground truth."
        badge={<SimulatedBadge label="Synthetic Data Only" />}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Dataset Sidebar */}
        <Card className="space-y-3 p-4 lg:col-span-4">
          <div className="flex gap-2">
            <Input
              placeholder="New dataset name…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Button size="sm" onClick={handleCreate}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
          {!IS_MOCK_MODE && <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={synthetic} onChange={(event) => setSynthetic(event.target.checked)} />
            Synthetic dataset
          </label>}
          <div className="space-y-2">
            {(datasets ?? []).map((ds) => (
              <button
                key={ds.id}
                type="button"
                onClick={() => setSelectedId(ds.id)}
                className={`w-full rounded-md border p-3 text-left text-xs transition-colors ${
                  activeDs?.id === ds.id
                    ? 'border-brand bg-amber-500/8'
                    : 'border-(--border) hover:bg-(--bg-secondary)'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{ds.name}</span>
                  <Badge variant="neutral">v{ds.version}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-(--fg-muted)">
                  {ds.documentCount} docs · {ds.language} · Train {ds.splits.train} / Val {ds.splits.validation} / Test {ds.splits.test}
                </p>
              </button>
            ))}
          </div>
        </Card>

        {/* Active Dataset View */}
        {detailLoading ? <Skeleton className="h-64 lg:col-span-8" /> : activeDs && (
          <div className="space-y-4 lg:col-span-8">
            <Card className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">{activeDs.name}</h2>
                  <p className="mt-0.5 text-xs text-(--fg-muted)">{activeDs.description}</p>
                </div>
                <Badge variant="brand">v{activeDs.version}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeDs.degradations.map((deg) => (
                  <Badge key={deg} variant="neutral">{DEGRADATION_LABELS[deg]}</Badge>
                ))}
              </div>
            </Card>

            {!IS_MOCK_MODE && <Card className="p-4">
              <h3 className="mb-2 text-sm font-semibold">Register workspace document</h3>
              <form className="flex flex-wrap items-center gap-2" onSubmit={async (event) => {
                event.preventDefault();
                try {
                  await addDocument.mutateAsync({ datasetId: activeDs.id, documentId: newDocumentId, split,
                    sourceGroup: sourceGroup.trim() || undefined });
                  setNewDocumentId('');
                  setSourceGroup('');
                  toast.success('Document registered');
                } catch { /* The mutation displays the API error. */ }
              }}>
                <Select aria-label="Workspace document" value={newDocumentId} onChange={(event) => setNewDocumentId(event.target.value)} required>
                  <option value="">Choose an uploaded document</option>
                  {(documents ?? []).filter((doc) => !activeDs.documents.some((item) => item.id === doc.id))
                    .map((doc) => <option key={doc.id} value={doc.id}>{doc.name}</option>)}
                </Select>
                <Select aria-label="Dataset split" value={split} onChange={(event) => setSplit(event.target.value as typeof split)}>
                  <option value="train">Train</option><option value="validation">Validation</option><option value="test">Test</option>
                </Select>
                <Input aria-label="Source group" placeholder="Shared source ID for variants" value={sourceGroup}
                  onChange={(event) => setSourceGroup(event.target.value)} />
                <Button type="submit" size="sm" disabled={addDocument.isPending}>Add document</Button>
              </form>
            </Card>}
            {/* Sample Pairs & Ground-Truth Editor */}
            <div className="space-y-3">
              {activeDs.documents.length === 0 ? (
                <Card className="p-6 text-center text-xs text-(--fg-muted)">
                  No documents added to this custom dataset yet.
                </Card>
              ) : (
                activeDs.documents.map((doc) => {
                  const isEditing = editingDocId === doc.id;
                  return (
                    <Card key={doc.id} className="p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono font-semibold">{doc.name}</p>
                          <p className="text-[11px] text-(--fg-muted)">
                            {DOCUMENT_CATEGORY_LABELS[doc.category]} · {doc.language} · Split:{' '}
                            <span className="font-mono uppercase">{doc.split}</span>
                          </p>
                        </div>
                        <Badge variant={doc.qualityLevel === 'severe' ? 'error' : 'warning'}>
                          Quality: {doc.qualityLevel}
                        </Badge>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="rounded bg-(--bg-secondary) p-2.5">
                          <p className="text-[10px] font-semibold uppercase text-(--fg-muted)">Original Summary</p>
                          <p className="mt-0.5">{doc.originalSummary}</p>
                        </div>
                        <div className="rounded border border-brand/25 bg-amber-500/5 p-2.5">
                          <p className="text-[10px] font-semibold uppercase text-brand">Degraded Pair</p>
                          <p className="mt-0.5">{doc.degradedSummary}</p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[11px] font-medium text-(--fg-muted)">
                            Ground-Truth Transcription
                          </span>
                          {isEditing ? (
                            <Button
                              size="xs"
                              onClick={async () => {
                                let fields: Record<string, string> | undefined;
                                try {
                                  fields = gtFields.trim() ? JSON.parse(gtFields) : undefined;
                                  if (fields && (typeof fields !== 'object' || Array.isArray(fields) ||
                                      Object.values(fields).some((value) => typeof value !== 'string'))) {
                                    throw new Error('invalid fields');
                                  }
                                } catch {
                                  toast.error('Enter ground-truth fields as a JSON object with string values.');
                                  return;
                                }
                                await updateGT.mutateAsync({
                                  datasetId: activeDs.id,
                                  docId: doc.id,
                                  text: gtDraft,
                                  pageNumber,
                                  category: gtCategory,
                                  fields,
                                });
                                setEditingDocId(null);
                                toast.success('Ground truth saved');
                              }}
                            >
                              <Save className="h-3 w-3" /> Save
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                setEditingDocId(doc.id);
                                setPageNumber(1);
                                const gt = doc.groundTruthPages?.find((truth) => truth.pageNumber === 1);
                                setGtDraft(gt?.text ?? (IS_MOCK_MODE ? doc.groundTruth.text : ''));
                                setGtCategory(gt?.category ?? doc.category);
                                setGtFields(gt?.fields ? JSON.stringify(gt.fields) : '');
                              }}
                            >
                              Edit Ground Truth
                            </Button>
                          )}
                        </div>
                        {isEditing ? (
                          <div className="space-y-2">
                            {!IS_MOCK_MODE && <div className="flex flex-wrap gap-2">
                              <Select aria-label="Ground truth page" value={pageNumber} onChange={(event) => {
                                const number = Number(event.target.value);
                                const gt = doc.groundTruthPages?.find((truth) => truth.pageNumber === number);
                                setPageNumber(number);
                                setGtDraft(gt?.text ?? '');
                                setGtCategory(gt?.category ?? doc.category);
                                setGtFields(gt?.fields ? JSON.stringify(gt.fields) : '');
                              }}>
                                {Array.from({ length: doc.pagesCount ?? 1 }, (_, index) => (
                                  <option key={index} value={index + 1}>Page {index + 1}</option>
                                ))}
                              </Select>
                              <Select aria-label="Ground truth category" value={gtCategory}
                                onChange={(event) => setGtCategory(event.target.value as DocumentCategory)}>
                                {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                              </Select>
                              <Input aria-label="Ground truth fields" placeholder='Fields JSON, e.g. {"total":"100.00"}'
                                value={gtFields} onChange={(event) => setGtFields(event.target.value)} />
                            </div>}
                            <Textarea
                            aria-label="Ground truth text"
                            value={gtDraft}
                            onChange={(e) => setGtDraft(e.target.value)}
                            className="font-mono text-[11px]"
                            />
                          </div>
                        ) : (
                          <p className="rounded border border-(--border) bg-(--bg-secondary)/50 p-2 font-mono text-[11px]">
                            {doc.groundTruth.text}
                          </p>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>

            {/* Version History */}
            <Card className="p-4">
              <h3 className="mb-2 text-sm font-semibold">Version History</h3>
              <div className="space-y-1.5 text-xs">
                {activeDs.versionHistory.map((v) => (
                  <div key={v.version} className="flex justify-between gap-2 border-b border-(--border) pb-1.5">
                    <span>
                      <strong className="font-mono">v{v.version}</strong> — {v.note}
                    </span>
                    <span className="font-mono text-[11px] text-(--fg-muted)">{v.date}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
