import { API_BASE_URL, apiClient } from '../../lib/api';
import type { ApplicationSettings } from '../../types';

const path = '/api/v1/settings';

export const settingsApi = {
  async getSettings() {
    const { data } = await apiClient.get<ApplicationSettings>(path);
    return { ...data, developer: { mockMode: false, apiBaseUrl: API_BASE_URL } };
  },
  async saveSettings(settings: ApplicationSettings) {
    return (await apiClient.patch<ApplicationSettings>(path, settings)).data;
  },
};
