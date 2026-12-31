import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDocument, useDocuments } from '../hooks/useQueries';
import { PROCESSING_METHOD_LABELS } from '../types';
import { DocumentCanvas } from '../components/document-viewer/DocumentCanvas';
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

export function QualityPage() {
  const { data: documents, isLoading } = useDocuments();
  const [selectedId, setSelectedId] = useState('doc-ins-002');
  const [blur, setBlur] = useState(0);
  const [contrast, setContrast] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [showPre, setShowPre] = useState(false);

  const summary = documents?.find((d) => d.id === selectedId) ?? documents?.[0];
  const { data: detail } = useDocument(summary?.id || '');
  const doc = detail ?? summary;
  if (isLoading) return <Skeleton className="h-130 w-full" />;
  if (!doc || !documents) return <PageHeader title="Quality Analysis" description="Upload a document and run OCR to collect quality measurements." />;
  const q = doc.quality;

  const qualityBars = [
    { metric: 'Sharpness', score: q.sharpness },
    { metric: 'Resolution', score: q.resolution },
    { metric: 'Contrast', score: q.contrast },
    { metric: 'Readability', score: q.readability },
    { metric: 'Noise (inv)', score: q.noise == null ? null : Math.max(0, 100 - q.noise) },
    { metric: 'Compression', score: q.compressionArtifacts },
  ];

  const cssFilter = `blur(${blur}px) contrast(${contrast}%) brightness(${brightness}%)`;

  return (
    <div>
      <PageHeader
        title="Quality Analysis"
        description="Inspect image quality indicators, simulate degradation severity, and evaluate recommended processing strategies."
        badge={<SimulatedBadge />}
        actions={
          <Select value={doc.id} onChange={(e) => setSelectedId(e.target.value)}>
            {documents.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <DocumentCanvas
            document={doc}
            showBoxes
            showPreprocessed={showPre}
            onTogglePreprocessed={() => setShowPre((v) => !v)}
            degradationFilter={showPre ? undefined : cssFilter}
          />
        </div>

        <div className="space-y-4 lg:col-span-6">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Recommended Strategy</h2>
              <Badge variant="brand">{PROCESSING_METHOD_LABELS[q.recommendedStrategy]}</Badge>
            </div>
            <p className="mt-2 text-xs text-(--fg-muted)">
              Measured rotation skew: <strong className="font-mono">{q.rotationDeg?.toFixed(1) ?? "—"}°</strong> ·
              Detected degradations: {q.degradations.length > 0 ? q.degradations.join(', ') : 'none'}.
            </p>
          </Card>

          <Card className="space-y-3 p-4 text-xs">
            <h2 className="text-sm font-semibold">Interactive Degradation Simulator</h2>
            <div>
              <div className="mb-1 flex justify-between">
                <span className="text-(--fg-muted)">Blur</span>
                <span className="font-mono">{blur.toFixed(1)} px</span>
              </div>
              <input type="range" min={0} max={3} step={0.2} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full accent-brand" />
            </div>
            <div>
              <div className="mb-1 flex justify-between">
                <span className="text-(--fg-muted)">Contrast</span>
                <span className="font-mono">{contrast}%</span>
              </div>
              <input type="range" min={50} max={160} step={5} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-brand" />
            </div>
            <div>
              <div className="mb-1 flex justify-between">
                <span className="text-(--fg-muted)">Brightness</span>
                <span className="font-mono">{brightness}%</span>
              </div>
              <input type="range" min={60} max={135} step={5} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-brand" />
            </div>
          </Card>

          <ChartCard title="Quality Breakdown Scores (0–100)" subtitle="Higher score indicates cleaner OCR input" heightClass="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={qualityBars} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
                <YAxis type="category" dataKey="metric" width={95} tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="score" fill={CHART_COLORS.hybrid} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
