import { activityApi } from './activity/api';
import { analyticsApi } from './analytics/api';
import { benchmarksApi } from './benchmarks/api';
import { classificationApi } from './classification/api';
import { datasetsApi } from './datasets/api';
import { documentsApi } from './documents/api';
import { modelsApi } from './models/api';
import { reviewsApi } from './reviews/api';
import { settingsApi } from './settings/api';
import { reprocessDocument } from './studio/api';

export const doclensService = {
  ...activityApi,
  ...analyticsApi,
  ...benchmarksApi,
  ...classificationApi,
  ...datasetsApi,
  ...documentsApi,
  ...modelsApi,
  ...reviewsApi,
  ...settingsApi,
  reprocessDocument,
};
