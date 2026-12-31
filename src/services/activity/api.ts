import { API_ENDPOINTS as paths, getAll } from '../../lib/api';
import type { ActivityEvent } from '../../types';

export const activityApi = { getActivity: () => getAll<ActivityEvent>(paths.activity) };
