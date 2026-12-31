import { API_ENDPOINTS as paths, apiClient, getAll, optional } from '../../lib/api';
import type { Document, ProcessingMethod } from '../../types';

export interface UploadDocument {
  name: string;
  size: number;
  previewUrl?: string;
  file?: File;
  method?: ProcessingMethod;
  language?: string;
}

export const documentsApi = {
  getDocuments: () => getAll<Document>(paths.documents),
  getDocumentById: (id: string) => optional<Document>(paths.document(id)),
  async createLocalDocument({ file, language }: UploadDocument): Promise<Document> {
    if (!file) throw new Error('Choose a file to upload.');
    const body = new FormData();
    body.set('file', file);
    body.set('language', language || 'en');
    return (await apiClient.post<Document>(paths.documents, body)).data;
  },
  async deleteDocuments(ids: string[]) {
    for (const id of ids) await apiClient.delete(paths.document(id));
  },
  async updateDocumentText(id: string, text: string) {
    return (await apiClient.patch<Document>(paths.document(id) + '/text', { text })).data;
  },
};

export async function getPagePreview(id: string, page: number, preprocessed: boolean, signal: AbortSignal) {
  return (await apiClient.get<Blob>(paths.document(id) + '/preview/' + page, {
    params: { preprocessed }, responseType: 'blob', signal,
  })).data;
}

export async function getOriginalFile(id: string) {
  return (await apiClient.get<Blob>(paths.document(id) + '/file', { responseType: 'blob' })).data;
}
