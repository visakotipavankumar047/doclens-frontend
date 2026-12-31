import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from './lib/queryClient';
import { router } from './app/router';
import { WorkspaceAccess } from "./components/layout/WorkspaceAccess";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <WorkspaceAccess />
      <Toaster position="bottom-right" richColors closeButton />
    </QueryClientProvider>
  );
}
