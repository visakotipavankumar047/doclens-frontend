import { API_ENDPOINTS as paths, apiClient, getAll, optional } from '../../lib/api';
import type { Dataset, DocumentCategory } from '../../types';

const dataset = (id: string) => paths.datasets + '/' + id;

export const datasetsApi = {
  getDatasets: () => getAll<Dataset>(paths.datasets),
  getDatasetById: (id: string) => optional<Dataset>(dataset(id)),
  async createDataset(input: { name: string; description: string; language: string; isSynthetic?: boolean }) {
    return (await apiClient.post<Dataset>(paths.datasets, input)).data;
  },
  async addDatasetDocument(datasetId: string, documentId: string, split: 'train' | 'validation' | 'test', sourceGroup?: string) {
    return (await apiClient.post<Dataset>(dataset(datasetId) + '/documents', { documentId, split, sourceGroup })).data;
  },
  async updateGroundTruth(datasetId: string, documentId: string, text: string, pageNumber = 1, category?: DocumentCategory,
    fields?: Record<string, string>) {
    return (await apiClient.post<Dataset>(dataset(datasetId) + '/ground-truth', { documentId, text, pageNumber, category, fields })).data;
  },
};
