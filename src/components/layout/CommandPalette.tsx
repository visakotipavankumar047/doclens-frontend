import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  Database,
  FileText,
  FlaskConical,
  FolderKanban,
  Gauge,
  HelpCircle,
  LayoutDashboard,
  Moon,
  ScanSearch,
  Search,
  Settings,
  Sun,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { useDocuments } from '../../hooks/useQueries';

const NAV_COMMANDS = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard, group: 'Navigation' },
  { label: 'OCR Studio', to: '/app/studio', icon: ScanSearch, group: 'Navigation' },
  { label: 'Documents', to: '/app/documents', icon: FileText, group: 'Navigation' },
  { label: 'Document Classification', to: '/app/classification', icon: FolderKanban, group: 'Navigation' },
  { label: 'Review Queue', to: '/app/review', icon: Search, group: 'Navigation' },
  { label: 'Benchmarks', to: '/app/benchmarks', icon: FlaskConical, group: 'Navigation' },
  { label: 'Datasets', to: '/app/datasets', icon: Database, group: 'Navigation' },
  { label: 'Model Comparison', to: '/app/models', icon: Cpu, group: 'Navigation' },
  { label: 'Quality Analysis', to: '/app/quality', icon: Gauge, group: 'Navigation' },
  { label: 'Analytics', to: '/app/analytics', icon: BarChart3, group: 'Navigation' },
  { label: 'Activity Logs', to: '/app/activity', icon: Activity, group: 'Navigation' },
  { label: 'Settings', to: '/app/settings', icon: Settings, group: 'Navigation' },
  { label: 'Help & Documentation', to: '/app/help', icon: HelpCircle, group: 'Navigation' },
  { label: 'Marketing Homepage', to: '/', icon: BookOpen, group: 'Navigation' },
];

export function CommandPalette() {
  const navigate = useNavigate();
  const { commandOpen, setCommandOpen, toggleTheme, setUploadModalOpen } = useAppStore();
  const { data: documents } = useDocuments();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!useAppStore.getState().commandOpen);
      } else if (e.key === 'Escape' && useAppStore.getState().commandOpen) {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen]);

  if (!commandOpen) return null;

  const run = (fn: () => void) => {
    setCommandOpen(false);
    fn();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-[12vh] backdrop-blur-[1px]"
      onClick={() => setCommandOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-lg border border-(--border) bg-(--bg-surface) shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="DocLens command menu" className="w-full">
          <div className="flex items-center border-b border-(--border) px-3">
            <Search className="h-4 w-4 text-(--fg-muted)" />
            <Command.Input
              autoFocus
              placeholder="Jump to a page, document, or action..."
              className="h-11 w-full bg-transparent px-2.5 text-sm text-(--fg) outline-none placeholder:text-(--fg-muted)"
            />
            <kbd className="rounded border border-(--border) bg-(--bg-secondary) px-1.5 py-0.5 font-mono text-[10px] text-(--fg-muted)">
              ESC
            </kbd>
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-1.5">
            <Command.Empty className="py-8 text-center text-xs text-(--fg-muted)">
              No matching commands found.
            </Command.Empty>
            <Command.Group heading="Quick Actions" className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-(--fg-muted)">
              <Command.Item
                onSelect={() => run(() => setUploadModalOpen(true))}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-(--fg) aria-selected:bg-(--bg-secondary)"
              >
                <Upload className="h-4 w-4 text-brand" />
                Upload Document
              </Command.Item>
              <Command.Item
                onSelect={() => run(toggleTheme)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-(--fg) aria-selected:bg-(--bg-secondary)"
              >
                <Sun className="h-4 w-4 dark:hidden" />
                <Moon className="hidden h-4 w-4 dark:block" />
                Toggle Light / Dark Theme
              </Command.Item>
            </Command.Group>
            <Command.Group heading="Pages" className="mt-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-(--fg-muted)">
              {NAV_COMMANDS.map((item) => {
                const Icon = item.icon;
                return (
                  <Command.Item
                    key={item.to}
                    value={`${item.label} ${item.to}`}
                    onSelect={() => run(() => navigate(item.to))}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-(--fg) aria-selected:bg-(--bg-secondary)"
                  >
                    <Icon className="h-4 w-4 text-(--fg-muted)" />
                    {item.label}
                  </Command.Item>
                );
              })}
            </Command.Group>
            {documents && documents.length > 0 && (
              <Command.Group heading="Recent Documents" className="mt-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-(--fg-muted)">
                {documents.slice(0, 5).map((doc) => (
                  <Command.Item
                    key={doc.id}
                    value={`${doc.name} ${doc.id} ${doc.category}`}
                    onSelect={() => run(() => navigate(`/app/documents/${doc.id}`))}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs text-(--fg) aria-selected:bg-(--bg-secondary)"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-(--fg-muted)" />
                      <span className="truncate">{doc.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-(--fg-muted)">
                      {doc.format}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
