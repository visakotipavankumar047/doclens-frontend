import { toast } from 'sonner';
import { useModels, useUpdateModel } from '../hooks/useQueries';
import { PROCESSING_METHOD_LABELS, type ModelConfiguration } from '../types';
import { formatCurrency, formatLatency, formatPercent } from '../utils/format';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  Select,
  SimulatedBadge,
  Skeleton,
} from '../components/ui/primitives';

export function ModelsPage() {
  const { data: models, isLoading } = useModels();
  const updateModel = useUpdateModel();

  if (isLoading) return <Skeleton className="h-96 w-full" />;

  return (
    <div>
      <PageHeader
        title="Model Comparison"
        description="Configure thresholds and fallback policies, and compare measured model results."
        badge={<SimulatedBadge label="Not Real Provider Pricing" />}
      />

      <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {(models ?? []).map((model) => (
          <Card key={model.id} className={`p-5 ${model.isDefault ? 'border-brand/50' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold">{model.name}</h2>
                  {model.isDefault && <Badge variant="brand">Default</Badge>}
                </div>
                <p className="text-xs text-(--fg-muted)">{model.provider}</p>
              </div>
              <Badge
                variant={
                  model.status === 'configured'
                    ? 'success'
                    : model.status === 'mock_only'
                      ? 'info'
                      : 'neutral'
                }
              >
                {model.status.replace('_', ' ')}
              </Badge>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-(--fg-muted)">{model.description}</p>

            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-md bg-(--bg-secondary) p-3 font-mono text-[11px]">
              <div>
                <dt className="text-(--fg-muted)">Latency (sim)</dt>
                <dd className="font-semibold">{formatLatency(model.avgLatencyMs)}</dd>
              </div>
              <div>
                <dt className="text-(--fg-muted)">Acc (sim)</dt>
                <dd className="font-semibold">{formatPercent(model.measuredAccuracy ?? model.simulatedAccuracy)}</dd>
              </div>
              <div>
                <dt className="text-(--fg-muted)">Est. Cost</dt>
                <dd className="font-semibold">{formatCurrency(model.estimatedCostPerDocUsd)}</dd>
              </div>
            </dl>

            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between">
                  <span className="text-(--fg-muted)">Confidence Threshold</span>
                  <span className="font-mono">{model.confidenceThreshold.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={0.95}
                  step={0.05}
                  value={model.confidenceThreshold}
                  onChange={async (e) => {
                    await updateModel.mutateAsync({
                      id: model.id,
                      patch: { confidenceThreshold: Number(e.target.value) },
                    });
                  }}
                  className="w-full accent-brand"
                />
              </div>
              <div>
                <label className="mb-1 block text-(--fg-muted)">Fallback Policy</label>
                <Select
                  className="h-8 w-full text-xs"
                  value={model.fallbackPolicy}
                  onChange={async (e) => {
                    await updateModel.mutateAsync({
                      id: model.id,
                      patch: {
                        fallbackPolicy: e.target.value as ModelConfiguration['fallbackPolicy'],
                      },
                    });
                    toast.success(`Updated fallback policy for ${model.name}`);
                  }}
                >
                  <option value="low_confidence">Low confidence only</option>
                  <option value="invalid_fields">Invalid fields</option>
                  <option value="always">Always</option>
                  <option value="disabled">Disabled</option>
                </Select>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-(--border) pt-3">
              <p className="text-[11px] text-(--fg-muted)">
                Languages: {model.supportedLanguages.join(', ')}
              </p>
              {!model.isDefault && (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={async () => {
                    await updateModel.mutateAsync({ id: model.id, patch: { isDefault: true } });
                    toast.success(`${model.name} set as default`);
                  }}
                >
                  Set Default
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Comparison Matrix */}
      <Card className="overflow-x-auto">
        <div className="border-b border-(--border) px-4 py-3">
          <h3 className="text-sm font-semibold">Engine Comparison Matrix</h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-(--border) bg-(--bg-secondary) font-mono text-[11px] uppercase text-(--fg-muted)">
            <tr>
              <th className="px-4 py-2.5">Engine</th>
              <th className="px-4 py-2.5">Approach</th>
              <th className="px-4 py-2.5">Threshold</th>
              <th className="px-4 py-2.5">Fallback Policy</th>
              <th className="px-4 py-2.5">Sim Accuracy</th>
              <th className="px-4 py-2.5">Sim Latency</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-(--border) font-mono">
            {(models ?? []).map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-2.5 font-sans font-medium">{m.name}</td>
                <td className="px-4 py-2.5 font-sans">{PROCESSING_METHOD_LABELS[m.method]}</td>
                <td className="px-4 py-2.5">{m.confidenceThreshold.toFixed(2)}</td>
                <td className="px-4 py-2.5">{m.fallbackPolicy}</td>
                <td className="px-4 py-2.5">{formatPercent(m.measuredAccuracy ?? m.simulatedAccuracy)}</td>
                <td className="px-4 py-2.5">{formatLatency(m.avgLatencyMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
