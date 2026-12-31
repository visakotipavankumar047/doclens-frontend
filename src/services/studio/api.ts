import { API_ENDPOINTS as paths, apiClient } from '../../lib/api';
import type { Document, ProcessingJob, ProcessingMethod } from '../../types';

export interface RecognitionOptions {
  confidenceThreshold?: number;
  enableFallback?: boolean;
  allowCloud?: boolean;
  language?: string;
}

export async function reprocessDocument(id: string, method?: ProcessingMethod, options?: RecognitionOptions) {
  let { data: job } = await apiClient.post<ProcessingJob>(paths.processDocument(id), { method, ...options });
  while (job.status === 'queued' || job.status === 'running') {
    try {
      job = (await apiClient.post<ProcessingJob>(paths.job(job.id) + '/advance')).data;
    } catch (error) {
      if (!isBusy(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      job = (await apiClient.get<ProcessingJob>(paths.job(job.id))).data;
    }
  }
  if (job.status !== 'completed') throw new Error(job.error || 'Recognition was cancelled.');
  return (await apiClient.get<Document>(paths.document(id))).data;
}

export async function cancelJob(id: string) {
  return (await apiClient.post<ProcessingJob>(paths.job(id) + '/cancel')).data;
}

export function isBusy(error: unknown) {
  return typeof error === 'object' && error !== null && 'response' in error &&
    (error.response as { data?: { error?: { code?: string } } } | undefined)?.data?.error?.code === 'job_busy';
}
