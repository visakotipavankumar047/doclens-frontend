import { API_ENDPOINTS as paths, apiClient } from '../../lib/api';

interface Trend {
  date: string;
  processed: number;
  traditionalAcc: number | null;
  hybridAcc: number | null;
  llmAcc?: number | null;
  avgLatencyMs: number | null;
  p95LatencyMs: number | null;
  fallbackRate: number | null;
  failureRate: number | null;
  reviewRate: number | null;
  costUsd?: number | null;
}

export interface Analytics {
  trends: Trend[];
  confusionMatrix: { labels: string[]; values: number[][] } | null;
}

export const analyticsApi = {
  async getAnalytics() {
    return (await apiClient.get<Analytics>(paths.analytics)).data;
  },
};
