import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { doclensService } from '../services';
import type { RecognitionOptions } from '../services/studio/api';
import type {
  ApplicationSettings,
  BenchmarkConfig,
  DocumentCategory,
  ModelConfiguration,
  ProcessingMethod,
  ReviewItem,
} from '../types';

export const QUERY_KEYS = {
  documents: ['documents'] as const,
  document: (id: string) => ['documents', id] as const,
  classification: ['classification'] as const,
  benchmarks: ['benchmarks'] as const,
  benchmark: (id: string) => ['benchmarks', id] as const,
  datasets: ['datasets'] as const,
  dataset: (id: string) => ['datasets', id] as const,
  reviews: ['reviews'] as const,
  models: ['models'] as const,
  activity: ['activity'] as const,
  analytics: ['analytics'] as const,
  settings: ['settings'] as const,
};

export const useDocuments = () =>
  useQuery({ queryKey: QUERY_KEYS.documents, queryFn: doclensService.getDocuments });

export const useDocument = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.document(id),
    queryFn: () => doclensService.getDocumentById(id),
    enabled: Boolean(id),
  });

export const useClassification = () =>
  useQuery({ queryKey: QUERY_KEYS.classification, queryFn: doclensService.getClassification });

export const useCreateLocalDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: doclensService.createLocalDocument,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.classification });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.analytics });
    },
  });
};

export const useDeleteDocuments = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: doclensService.deleteDocuments,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.classification });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.analytics });
    },
  });
};

export const useReprocessDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      method,
      options,
    }: {
      id: string;
      method?: ProcessingMethod;
      options?: RecognitionOptions;
    }) => doclensService.reprocessDocument(id, method, options),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.document(vars.id) });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.classification });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.analytics });
    },
  });
};

export const useUpdateDocumentText = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) =>
      doclensService.updateDocumentText(id, text),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.document(vars.id) });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
    },
  });
};

export const useUpdateDocumentCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, category }: { id: string; category: DocumentCategory }) =>
      doclensService.updateDocumentCategory(id, category),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.document(vars.id) });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.classification });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
    },
  });
};

export const useBenchmarks = () =>
  useQuery({ queryKey: QUERY_KEYS.benchmarks, queryFn: doclensService.getBenchmarks });

export const useBenchmark = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.benchmark(id),
    queryFn: () => doclensService.getBenchmarkById(id),
    enabled: Boolean(id),
  });

export const useRunBenchmark = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (config: BenchmarkConfig) => doclensService.runBenchmark(config),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.benchmarks });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.analytics });
    },
  });
};

export const useDatasets = () =>
  useQuery({ queryKey: QUERY_KEYS.datasets, queryFn: doclensService.getDatasets });

export const useDataset = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.dataset(id),
    queryFn: () => doclensService.getDatasetById(id),
    enabled: Boolean(id),
  });

export const useCreateDataset = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: doclensService.createDataset,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.datasets }),
  });
};

export const useAddDatasetDocument = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      datasetId,
      documentId,
      split,
      sourceGroup,
    }: {
      datasetId: string;
      documentId: string;
      split: 'train' | 'validation' | 'test';
      sourceGroup?: string;
    }) => doclensService.addDatasetDocument(datasetId, documentId, split, sourceGroup),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.datasets });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.dataset(vars.datasetId) });
    },
  });
};

export const useUpdateGroundTruth = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      datasetId,
      docId,
      text,
      pageNumber,
      category,
      fields,
    }: {
      datasetId: string;
      docId: string;
      text: string;
      pageNumber?: number;
      category?: DocumentCategory;
      fields?: Record<string, string>;
    }) => doclensService.updateGroundTruth(datasetId, docId, text, pageNumber, category, fields),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.datasets });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.dataset(vars.datasetId) });
    },
  });
};

export const useReviews = () =>
  useQuery({ queryKey: QUERY_KEYS.reviews, queryFn: doclensService.getReviews });

export const useUpdateReview = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<Pick<ReviewItem, 'status' | 'currentText' | 'category' | 'reviewerNote' | 'manuallyCorrected'>>;
    }) => doclensService.updateReview(id, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.reviews });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.documents });
    },
  });
};

export const useModels = () =>
  useQuery({ queryKey: QUERY_KEYS.models, queryFn: doclensService.getModels });

export const useUpdateModel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<Pick<ModelConfiguration, 'confidenceThreshold' | 'fallbackPolicy' | 'isDefault'>>;
    }) => doclensService.updateModel(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.models }),
  });
};

export const useActivity = () =>
  useQuery({ queryKey: QUERY_KEYS.activity, queryFn: doclensService.getActivity });

export const useAnalytics = () =>
  useQuery({ queryKey: QUERY_KEYS.analytics, queryFn: doclensService.getAnalytics });

export const useSettings = () =>
  useQuery({ queryKey: QUERY_KEYS.settings, queryFn: doclensService.getSettings });

export const useSaveSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (next: ApplicationSettings) => doclensService.saveSettings(next),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.settings });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.activity });
    },
  });
};
