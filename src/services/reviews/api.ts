import { API_ENDPOINTS as paths, apiClient, getAll } from '../../lib/api';
import type { ReviewItem } from '../../types';

export type ReviewPatch = Partial<Pick<ReviewItem, 'status' | 'currentText' | 'category' | 'reviewerNote' | 'manuallyCorrected'>>;

export const reviewsApi = {
  getReviews: () => getAll<ReviewItem>(paths.reviews),
  async updateReview(id: string, patch: ReviewPatch) {
    return (await apiClient.patch<ReviewItem>(paths.review(id), patch)).data;
  },
};
