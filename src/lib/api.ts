import axios from 'axios';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://doclens-backend.vercel.app'
).replace(/\/+$/, '');

export const IS_MOCK_MODE = false;

export const ACCESS_REQUIRED = 'doclens:access-required';

let accessKey = '';

export function setAccessKey(key: string) {
  accessKey = key.trim();
}

export const API_ENDPOINTS = {
  health: '/api/v1/health',
  documents: '/api/v1/documents',
  document: (id: string) => `/api/v1/documents/${id}`,
  processDocument: (id: string) => `/api/v1/documents/${id}/process`,
  classification: '/api/v1/classification',
  job: (id: string) => `/api/v1/jobs/${id}`,
  datasets: '/api/v1/datasets',
  benchmarks: '/api/v1/benchmarks',
  benchmark: (id: string) => `/api/v1/benchmarks/${id}`,
  models: '/api/v1/models',
  analytics: '/api/v1/analytics',
  reviews: '/api/v1/reviews',
  review: (id: string) => `/api/v1/reviews/${id}`,
  activity: '/api/v1/activity',
  settings: '/api/v1/settings',
} as const;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  if (accessKey) {
    config.headers.Authorization = `Bearer ${accessKey}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      window.dispatchEvent(new Event(ACCESS_REQUIRED));
    }
    return Promise.reject(error);
  },
);

export function apiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: { message?: string }; detail?: string } | undefined;
    return data?.error?.message || data?.detail || error.message || 'Request failed';
  }
  if (error instanceof Error) return error.message;
  return 'Unexpected error';
}

export async function getAll<T>(url: string, params?: Record<string, unknown>): Promise<T[]> {
  const { data } = await apiClient.get<{ items: T[]; total: number } | T[]>(url, {
    params: { limit: 100, offset: 0, ...params },
  });
  return Array.isArray(data) ? data : (data.items ?? []);
}

export async function optional<T>(url: string): Promise<T | null> {
  try {
    const { data } = await apiClient.get<T>(url);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}
