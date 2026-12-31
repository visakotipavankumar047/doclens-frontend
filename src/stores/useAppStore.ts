import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  commandOpen: boolean;
  uploadModalOpen: boolean;
  activeDocumentId: string;
  showBoundingBoxes: boolean;
  showPreprocessed: boolean;
  unreadNotifications: number;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setUploadModalOpen: (open: boolean) => void;
  setActiveDocumentId: (id: string) => void;
  setShowBoundingBoxes: (show: boolean) => void;
  setShowPreprocessed: (show: boolean) => void;
  clearNotifications: () => void;
}

export function applyThemeToDom(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.classList.toggle('dark', isDark);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      commandOpen: false,
      uploadModalOpen: false,
      activeDocumentId: 'doc-inv-001',
      showBoundingBoxes: true,
      showPreprocessed: false,
      unreadNotifications: 3,
      setTheme: (theme) => {
        applyThemeToDom(theme);
        set({ theme });
      },
      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
        applyThemeToDom(next);
        set({ theme: next });
      },
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setUploadModalOpen: (uploadModalOpen) => set({ uploadModalOpen }),
      setActiveDocumentId: (activeDocumentId) => set({ activeDocumentId }),
      setShowBoundingBoxes: (showBoundingBoxes) => set({ showBoundingBoxes }),
      setShowPreprocessed: (showPreprocessed) => set({ showPreprocessed }),
      clearNotifications: () => set({ unreadNotifications: 0 }),
    }),
    {
      name: 'doclens-store',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        showBoundingBoxes: s.showBoundingBoxes,
        activeDocumentId: s.activeDocumentId,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) applyThemeToDom(state.theme);
      },
    },
  ),
);
