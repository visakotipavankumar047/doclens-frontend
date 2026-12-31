import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FileText,
  FlaskConical,
  FolderKanban,
  Gauge,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Moon,
  ScanSearch,
  Search,
  Settings,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useAppStore } from '../stores/useAppStore';
import { useActivity, useReviews } from '../hooks/useQueries';
import { cn } from '../utils/cn';
import { DocLensLogo } from '../components/ui/DocLensLogo';
import { Button, SimulatedBadge } from '../components/ui/primitives';
import { CommandPalette } from '../components/layout/CommandPalette';
import { UploadModal } from '../components/layout/UploadModal';

interface NavGroup {
  label: string;
  items: Array<{ label: string; to: string; icon: React.ComponentType<{ className?: string }>; end?: boolean }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: '/app', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Document Intelligence',
    items: [
      { label: 'OCR Studio', to: '/app/studio', icon: ScanSearch },
      { label: 'Documents', to: '/app/documents', icon: FileText },
      { label: 'Classification', to: '/app/classification', icon: FolderKanban },
      { label: 'Review Queue', to: '/app/review', icon: Search },
    ],
  },
  {
    label: 'Experimentation',
    items: [
      { label: 'Benchmarks', to: '/app/benchmarks', icon: FlaskConical },
      { label: 'Datasets', to: '/app/datasets', icon: Database },
      { label: 'Model Comparison', to: '/app/models', icon: Cpu },
      { label: 'Quality Analysis', to: '/app/quality', icon: Gauge },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { label: 'Analytics', to: '/app/analytics', icon: BarChart3 },
      { label: 'Activity Logs', to: '/app/activity', icon: Activity },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Settings', to: '/app/settings', icon: Settings },
      { label: 'Help & Docs', to: '/app/help', icon: HelpCircle },
    ],
  },
];

const SEGMENT_LABELS: Record<string, string> = {
  app: 'Workspace',
  studio: 'OCR Studio',
  documents: 'Documents',
  classification: 'Classification',
  review: 'Review Queue',
  benchmarks: 'Benchmarks',
  datasets: 'Datasets',
  models: 'Model Comparison',
  quality: 'Quality Analysis',
  analytics: 'Analytics',
  activity: 'Activity Logs',
  settings: 'Settings',
  help: 'Help & Docs',
};

export function AppShell() {
  const { data: recentActivity } = useActivity();
  const location = useLocation();
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    setCommandOpen,
    setUploadModalOpen,
    theme,
    toggleTheme,
    unreadNotifications,
    clearNotifications,
  } = useAppStore();
  const { data: reviews } = useReviews();
  const pendingReviews = reviews?.filter((r) => r.status === 'pending').length ?? 0;

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const segments = location.pathname.split('/').filter(Boolean);

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-(--border) px-3',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        <Link to="/" className="flex items-center gap-2 overflow-hidden" title="Back to DocLens Homepage">
          <DocLensLogo compact={collapsed} />
        </Link>
        <button
          type="button"
          className="rounded p-1 text-(--fg-muted) hover:bg-(--bg-secondary) lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4" aria-label="Workspace navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-(--fg-muted)">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenuOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors',
                          collapsed && 'justify-center px-0',
                          isActive
                            ? 'bg-amber-500/12 text-brand dark:text-amber-400'
                            : 'text-(--fg-muted) hover:bg-(--bg-secondary) hover:text-(--fg)',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <>
                          <span className="truncate">{item.label}</span>
                          {item.to === '/app/review' && pendingReviews > 0 && (
                            <span className="ml-auto rounded bg-brand/15 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-brand dark:text-amber-300">
                              {pendingReviews}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-(--border) p-2 space-y-2">
        <button
          type="button"
          onClick={toggleSidebar}
          className={cn(
            'hidden w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-(--fg-muted) hover:bg-(--bg-secondary) hover:text-(--fg) lg:flex',
            collapsed && 'justify-center px-0',
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed && <span>Collapse</span>}
        </button>

        <div
          className={cn(
            'flex items-center gap-2.5 rounded-md border border-(--border) bg-(--bg-secondary)/60 p-2',
            collapsed && 'justify-center p-1.5',
          )}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-charcoal text-[11px] font-semibold text-warm-white dark:bg-warning">
            MP
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-(--fg)">Maya Patel</p>
              <p className="truncate font-mono text-[10px] text-(--fg-muted)">Demo Workspace</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-(--bg) text-(--fg)">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'sticky top-0 hidden h-screen shrink-0 border-r border-(--border) bg-(--bg-surface) transition-[width] duration-200 lg:block',
          sidebarCollapsed ? 'w-16' : 'w-60',
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 h-full w-64 border-r border-(--border) bg-(--bg-surface)">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-(--border) bg-(--bg-surface)/95 px-4 backdrop-blur">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-(--fg-muted) hover:bg-(--bg-secondary) lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs sm:flex">
              {segments.map((seg, i) => {
                const path = '/' + segments.slice(0, i + 1).join('/');
                const isLast = i === segments.length - 1;
                const label = SEGMENT_LABELS[seg] || (seg.length > 16 ? `${seg.slice(0, 14)}…` : seg);
                return (
                  <span key={path} className="flex items-center gap-1.5">
                    {i > 0 && <span className="text-(--fg-muted)">/</span>}
                    {isLast ? (
                      <span className="font-medium text-(--fg)">{label}</span>
                    ) : (
                      <Link to={path} className="text-(--fg-muted) hover:text-(--fg)">
                        {label}
                      </Link>
                    )}
                  </span>
                );
              })}
            </nav>

            <div className="hidden xl:block">
              <SimulatedBadge label="Live API Connected" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search / Command palette trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-8 items-center gap-2 rounded-md border border-(--border) bg-(--bg-secondary) px-2.5 text-xs text-(--fg-muted) hover:border-(--border-strong) hover:text-(--fg)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search or jump...</span>
              <kbd className="hidden rounded border border-(--border) bg-(--bg-surface) px-1 font-mono text-[10px] md:inline">
                ⌘K
              </kbd>
            </button>

            <Button size="sm" onClick={() => setUploadModalOpen(true)}>
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Upload</span>
            </Button>

            {/* Notifications */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand" />
                )}
              </Button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-lg border border-(--border) bg-(--bg-surface) p-3 shadow-lg">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold">Notifications</span>
                    <button
                      type="button"
                      className="text-[11px] text-brand hover:underline"
                      onClick={() => {
                        clearNotifications();
                        setNotifOpen(false);
                      }}
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {(recentActivity ?? []).slice(0, 4).map((event) => (
                      <div key={event.id} className="rounded-md bg-(--bg-secondary) p-2">
                        <p className="font-medium">{event.message}</p>
                        <p className="mt-0.5 text-[11px] text-(--fg-muted)">{event.source}</p>
                      </div>
                    ))}
                    {!recentActivity?.length && <p className="text-(--fg-muted)">No recent activity.</p>}
                  </div>
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label="Toggle theme"
            >
              <Sun className="h-4 w-4 dark:hidden" />
              <Moon className="hidden h-4 w-4 dark:block" />
            </Button>

            {/* Profile menu */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                aria-label="User profile"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
              >
                <User className="h-4 w-4" />
              </Button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-lg border border-(--border) bg-(--bg-surface) p-1.5 shadow-lg text-xs">
                  <div className="border-b border-(--border) px-2 py-1.5 mb-1">
                    <p className="font-medium">Maya Patel</p>
                    <p className="text-[11px] text-(--fg-muted)">OCR Engineer (Demo)</p>
                  </div>
                  <Link
                    to="/app/settings"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded px-2 py-1.5 hover:bg-(--bg-secondary)"
                  >
                    Workspace Settings
                  </Link>
                  <Link
                    to="/app/help"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded px-2 py-1.5 hover:bg-(--bg-secondary)"
                  >
                    Documentation
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded px-2 py-1.5 text-brand hover:bg-(--bg-secondary)"
                  >
                    Public Homepage
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="mx-auto w-full max-w-400 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <CommandPalette />
      <UploadModal />
    </div>
  );
}
