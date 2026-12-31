import { formatConfidence } from '../utils/format';
import { toast } from 'sonner';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  useAnalytics,
  useClassification,
  useUpdateDocumentCategory,
} from '../hooks/useQueries';
import { DOCUMENT_CATEGORY_LABELS, type DocumentCategory } from '../types';
import { ChartCard } from '../components/charts/ChartCard';
import { CHART_COLORS, CHART_TOOLTIP_STYLE } from '../components/charts/chartTheme';
import {
  Badge,
  Card,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
} from '../components/ui/primitives';

export function ClassificationPage() {
  const { data: documents, isLoading } = useClassification();
  const { data: analytics } = useAnalytics();
  const updateCategory = useUpdateDocumentCategory();

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  const counts = Object.keys(DOCUMENT_CATEGORY_LABELS).map((cat) => ({
    name: DOCUMENT_CATEGORY_LABELS[cat as DocumentCategory],
    count: (documents ?? []).filter((d) => d.category === cat).length,
  }));

  const misclassified = (documents ?? []).filter(
    (d) => d.expectedCategory && d.expectedCategory !== d.category,
  );
  const cm = analytics?.confusionMatrix;

  return (
    <div>
      <PageHeader
        title="Document Classification"
        description="Category distribution, confusion matrix, misclassified samples, and manual category overrides."
        badge={<SimulatedBadge />}
      />

      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Classification Distribution" subtitle="Documents across 10 construction categories">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={counts} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <YAxis type="category" dataKey="name" width={135} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              <Bar dataKey="count" fill={CHART_COLORS.hybrid} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {cm && (
          <Card className="p-4 overflow-x-auto">
            <h3 className="text-sm font-semibold">Confusion Matrix</h3>
            <p className="mb-3 text-[11px] text-(--fg-muted)">Rows: ground truth · Columns: predicted category</p>
            <table className="w-full text-center font-mono text-[11px]">
              <thead>
                <tr>
                  <th className="p-1.5 text-left text-(--fg-muted)">Actual \\ Pred</th>
                  {cm.labels.map((l) => (
                    <th key={l} className="p-1.5 text-(--fg-muted)">{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cm.values.map((row, r) => (
                  <tr key={cm.labels[r]}>
                    <td className="p-1.5 text-left font-sans text-xs font-medium">{cm.labels[r]}</td>
                    {row.map((val, c) => {
                      const diag = r === c;
                      return (
                        <td
                          key={c}
                          className="p-2 rounded border border-(--bg)"
                          style={{
                            backgroundColor: diag
                              ? `rgba(22, 163, 74, ${Math.min(0.65, 0.15 + val / 60)})`
                              : val > 0
                                ? `rgba(220, 38, 38, ${Math.min(0.55, 0.12 + val / 5)})`
                                : 'var(--bg-secondary)',
                          }}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>

      {/* Misclassified & Manual Override Table */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-(--border) px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold">Category Review &amp; Manual Correction</h3>
            <p className="text-[11px] text-(--fg-muted)">
              {misclassified.length} document(s) currently disagree with expected ground-truth category
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-(--border) bg-(--bg-secondary) font-mono text-[11px] uppercase text-(--fg-muted)">
              <tr>
                <th className="px-4 py-2.5">Document</th>
                <th className="px-4 py-2.5">Confidence</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Assigned Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--border)">
              {(documents ?? []).map((doc) => {
                const mismatch = doc.expectedCategory && doc.expectedCategory !== doc.category;
                return (
                  <tr key={doc.id}>
                    <td className="px-4 py-2.5 font-medium">{doc.name}</td>
                    <td className="px-4 py-2.5 font-mono">{formatConfidence(doc.classificationConfidence)}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={mismatch ? 'error' : 'success'}>
                        {mismatch ? 'Mismatch' : 'Verified'}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <Select
                        className="h-8 text-xs"
                        value={doc.category}
                        onChange={async (e) => {
                          await updateCategory.mutateAsync({
                            id: doc.id,
                            category: e.target.value as DocumentCategory,
                          });
                          toast.success(`Updated category for ${doc.name}`);
                        }}
                      >
                        {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
