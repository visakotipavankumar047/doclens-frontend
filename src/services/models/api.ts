import { API_ENDPOINTS as paths, apiClient } from '../../lib/api';
import type { ModelConfiguration } from '../../types';

export const modelsApi = {
  async getModels() {
    return (await apiClient.get<ModelConfiguration[]>(paths.models)).data;
  },
  async updateModel(id: string, patch: Partial<Pick<ModelConfiguration, 'confidenceThreshold' | 'fallbackPolicy' | 'isDefault'>>) {
    return (await apiClient.patch<ModelConfiguration>(paths.models + '/' + id, patch)).data;
  },
};
