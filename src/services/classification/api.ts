import { API_ENDPOINTS as paths, apiClient, getAll } from '../../lib/api';
import type { Document, DocumentCategory } from '../../types';

export const classificationApi = {
  getClassification: () => getAll<Document>('/api/v1/classification'),
  async updateDocumentCategory(id: string, category: DocumentCategory) {
    return (await apiClient.patch<Document>(paths.document(id) + '/classification', { category })).data;
  },
};
