import { createElement, lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { Skeleton } from '../components/ui/primitives';

const homePage = lazy(() => import('../pages/HomePage').then((m) => ({ default: m.HomePage })));
const dashboardPage = lazy(() => import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const studioPage = lazy(() => import('../pages/StudioPage').then((m) => ({ default: m.StudioPage })));
const documentsPage = lazy(() => import('../pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage })));
const documentDetailPage = lazy(() => import('../pages/DocumentDetailPage').then((m) => ({ default: m.DocumentDetailPage })));
const classificationPage = lazy(() => import('../pages/ClassificationPage').then((m) => ({ default: m.ClassificationPage })));
const reviewQueuePage = lazy(() => import('../pages/ReviewQueuePage').then((m) => ({ default: m.ReviewQueuePage })));
const benchmarksPage = lazy(() => import('../pages/BenchmarksPage').then((m) => ({ default: m.BenchmarksPage })));
const benchmarkDetailPage = lazy(() => import('../pages/BenchmarkDetailPage').then((m) => ({ default: m.BenchmarkDetailPage })));
const datasetsPage = lazy(() => import('../pages/DatasetsPage').then((m) => ({ default: m.DatasetsPage })));
const modelsPage = lazy(() => import('../pages/ModelsPage').then((m) => ({ default: m.ModelsPage })));
const qualityPage = lazy(() => import('../pages/QualityPage').then((m) => ({ default: m.QualityPage })));
const analyticsPage = lazy(() => import('../pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const activityPage = lazy(() => import('../pages/ActivityPage').then((m) => ({ default: m.ActivityPage })));
const settingsPage = lazy(() => import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const helpPage = lazy(() => import('../pages/HelpPage').then((m) => ({ default: m.HelpPage })));

const pageLoader = (
  <div className="space-y-4 p-4">
    <Skeleton className="h-10 w-64" />
    <Skeleton className="h-64 w-full" />
  </div>
);

function withSuspense(node: React.ReactNode) {
  return <Suspense fallback={pageLoader}>{node}</Suspense>;
}

export const router = createBrowserRouter([
  { path: '/', element: withSuspense(createElement(homePage)) },
  {
    path: '/app',
    element: <AppShell />,
    children: [
      { index: true, element: withSuspense(createElement(dashboardPage)) },
      { path: 'studio', element: withSuspense(createElement(studioPage)) },
      { path: 'documents', element: withSuspense(createElement(documentsPage)) },
      { path: 'documents/:id', element: withSuspense(createElement(documentDetailPage)) },
      { path: 'classification', element: withSuspense(createElement(classificationPage)) },
      { path: 'review', element: withSuspense(createElement(reviewQueuePage)) },
      { path: 'benchmarks', element: withSuspense(createElement(benchmarksPage)) },
      { path: 'benchmarks/:id', element: withSuspense(createElement(benchmarkDetailPage)) },
      { path: 'datasets', element: withSuspense(createElement(datasetsPage)) },
      { path: 'models', element: withSuspense(createElement(modelsPage)) },
      { path: 'quality', element: withSuspense(createElement(qualityPage)) },
      { path: 'analytics', element: withSuspense(createElement(analyticsPage)) },
      { path: 'activity', element: withSuspense(createElement(activityPage)) },
      { path: 'settings', element: withSuspense(createElement(settingsPage)) },
      { path: 'help', element: withSuspense(createElement(helpPage)) },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
