import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiError } from './api';

function displayError(error: unknown) {
  const message = apiError(error);
  toast.error(message, { id: message });
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: displayError }),
  mutationCache: new MutationCache({ onError: displayError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});
