import { API_ENDPOINTS as paths, apiClient, getAll, optional } from '../../lib/api';
import type { BenchmarkConfig, BenchmarkRun } from '../../types';
import { isBusy } from '../studio/api';

export const benchmarksApi = {
  getBenchmarks: () => getAll<BenchmarkRun>(paths.benchmarks),
  getBenchmarkById: (id: string) => optional<BenchmarkRun>(paths.benchmark(id)),
  async runBenchmark(config: BenchmarkConfig) {
    const { data: run } = await apiClient.post<BenchmarkRun>(paths.benchmarks, config);
    return resumeBenchmark(run.id);
  },
};

export async function resumeBenchmark(id: string) {
  const path = paths.benchmark(id);
  let { data: run } = await apiClient.get<BenchmarkRun>(path);
  while (run.status === 'running') {
    try {
      run = (await apiClient.post<BenchmarkRun>(path + '/advance')).data;
    } catch (error) {
      if (!isBusy(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      run = (await apiClient.get<BenchmarkRun>(path)).data;
    }
  }
  return (await apiClient.get<BenchmarkRun>(path)).data;
}

export async function getBenchmarkExport(id: string, format: 'csv' | 'json') {
  return (await apiClient.get<Blob>(paths.benchmark(id) + '/export', {
    params: { format }, responseType: 'blob',
  })).data;
}
