import { useState } from 'react';
import { toast } from 'sonner';
import { Save, ShieldAlert } from 'lucide-react';
import { useSaveSettings, useSettings } from '../hooks/useQueries';
import { useAppStore } from '../stores/useAppStore';
import { API_BASE_URL, IS_MOCK_MODE } from '../lib/api';
import type { ApplicationSettings } from '../types';
import {
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Switch,
} from '../components/ui/primitives';

type Tab = 'general' | 'ocr' | 'ai' | 'storage' | 'developer';

export function SettingsPage() {
  const { data, isLoading } = useSettings();
  const saveSettings = useSaveSettings();
  const { setTheme } = useAppStore();
  const [tab, setTab] = useState<Tab>('general');
  const [edits, setDraft] = useState<ApplicationSettings | null>(null);
  const draft = edits ?? data;

  if (isLoading || !draft) return <Skeleton className="h-96 w-full" />;

  const handleSave = async () => {
    const saved = await saveSettings.mutateAsync(draft);
    setDraft(saved);
    setTheme(draft.general.defaultTheme);
    toast.success('Settings saved');
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Workspace preferences and OCR defaults."
        actions={
          <Button size="sm" onClick={handleSave} disabled={saveSettings.isPending}>
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-1 border-b border-(--border)">
        {(
          [
            ['general', 'General'],
            ['ocr', 'OCR Configuration'],
            ['ai', 'AI Configuration'],
            ['storage', 'Storage & Data'],
            ['developer', 'Developer'],
          ] as Array<[Tab, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`border-b-2 px-3 py-2 text-xs font-medium ${
              tab === k
                ? 'border-brand text-brand dark:text-amber-400'
                : 'border-transparent text-(--fg-muted) hover:text-(--fg)'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card className="max-w-2xl space-y-4 p-5 text-xs">
        {tab === 'general' && (
          <>
            <div>
              <label className="mb-1 block text-(--fg-muted)">Workspace Name</label>
              <Input
                value={draft.general.workspaceName}
                onChange={(e) =>
                  setDraft({ ...draft, general: { ...draft.general, workspaceName: e.target.value } })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-(--fg-muted)">Default Language</label>
                <Select
                  className="w-full"
                  value={draft.general.defaultLanguage}
                  onChange={(e) =>
                    setDraft({ ...draft, general: { ...draft.general, defaultLanguage: e.target.value } })
                  }
                >
                  <option value="en">English (en)</option>
                  <option value="de">German (de)</option>
                  <option value="fr">French (fr)</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-(--fg-muted)">Default Theme</label>
                <Select
                  className="w-full"
                  value={draft.general.defaultTheme}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      general: {
                        ...draft.general,
                        defaultTheme: e.target.value as 'light' | 'dark' | 'system',
                      },
                    })
                  }
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System</option>
                </Select>
              </div>
            </div>
          </>
        )}

        {tab === 'ocr' && (
          <>
            <div>
              <div className="mb-1 flex justify-between">
                <span className="text-(--fg-muted)">Default Confidence Threshold</span>
                <span className="font-mono">{draft.ocr.confidenceThreshold.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={0.95}
                step={0.05}
                value={draft.ocr.confidenceThreshold}
                onChange={(e) =>
                  setDraft({ ...draft, ocr: { ...draft.ocr, confidenceThreshold: Number(e.target.value) } })
                }
                className="w-full accent-brand"
              />
            </div>
            <div className="flex items-center justify-between">
              <span>Enable LLM Fallback by Default</span>
              <Switch
                checked={draft.ocr.enableFallback}
                onCheckedChange={(v) => setDraft({ ...draft, ocr: { ...draft.ocr, enableFallback: v } })}
                label="Enable fallback"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-(--border) pt-3">
              {(['deskew', 'denoise', 'contrastEnhancement', 'binarization'] as const).map((k) => (
                <label key={k} className="flex items-center gap-2 text-(--fg-muted)">
                  <input
                    type="checkbox"
                    checked={draft.ocr[k]}
                    onChange={(e) => setDraft({ ...draft, ocr: { ...draft.ocr, [k]: e.target.checked } })}
                  />
                  {k.replace(/([A-Z])/g, ' $1')}
                </label>
              ))}
            </div>
          </>
        )}

        {tab === 'ai' && (
          <>
            <div className="flex items-start gap-2.5 rounded-md border border-brand/40 bg-amber-500/8 p-3">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <div>
                <p className="font-semibold text-brand dark:text-amber-400">
                  OpenAI provider configuration
                </p>
                <p className="mt-0.5 text-[11px] text-(--fg-muted)">
                  {draft.ai.providerStatus === "configured" ? "Provider key configured on the backend." : "Provider key required on the backend."}
                </p>
              </div>
            </div>
            <label className="block">Workspace vision model
              <Input value={draft.ai.preferredModel} onChange={(event) =>
                setDraft({ ...draft, ai: { ...draft.ai, preferredModel: event.target.value } })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-(--fg-muted)">Max Tokens</label>
                <Input
                  type="number"
                  value={draft.ai.maxTokens}
                  onChange={(e) =>
                    setDraft({ ...draft, ai: { ...draft.ai, maxTokens: Number(e.target.value) } })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-(--fg-muted)">Monthly Budget Target (USD)</label>
                <Input
                  type="number"
                  value={draft.ai.monthlyBudgetUsd}
                  onChange={(e) =>
                    setDraft({ ...draft, ai: { ...draft.ai, monthlyBudgetUsd: Number(e.target.value) } })
                  }
                />
              </div>
            </div>
          </>
        )}

        {tab === 'storage' && (
          <>
            <div>
              <label className="mb-1 block text-(--fg-muted)">Retention Preference (days)</label>
              <Input
                type="number"
                value={draft.storage.retentionDays}
                onChange={(e) =>
                  setDraft({ ...draft, storage: { ...draft.storage, retentionDays: Number(e.target.value) } })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <span>Include confidence scores in exports</span>
              <Switch
                checked={draft.storage.includeConfidenceInExport}
                onCheckedChange={(v) =>
                  setDraft({ ...draft, storage: { ...draft.storage, includeConfidenceInExport: v } })
                }
                label="Include confidence"
              />
            </div>
          </>
        )}

        {tab === 'developer' && (
          <dl className="space-y-3">
            <div className="flex items-center justify-between border-b border-(--border) pb-2">
              <dt className="text-(--fg-muted)">Backend Connection</dt>
              <dd><Badge variant={IS_MOCK_MODE ? "warning" : "success"}>{IS_MOCK_MODE ? "Mock mode" : "Connected"}</Badge></dd>
            </div>
            <div className="flex items-center justify-between border-b border-(--border) pb-2">
              <dt className="text-(--fg-muted)">API Base URL</dt>
              <dd className="font-mono text-[11px]">{API_BASE_URL}</dd>
            </div>
            <div className="flex items-center justify-between border-b border-(--border) pb-2">
              <dt className="text-(--fg-muted)">VITE_MOCK_MODE</dt>
              <dd className="font-mono text-[11px]">{String(IS_MOCK_MODE)}</dd>
            </div>
            <p className="text-[11px] text-(--fg-muted)">
              API documentation <code className="font-mono">{API_BASE_URL}/docs</code>
            </p>
          </dl>
        )}
      </Card>
    </div>
  );
}
