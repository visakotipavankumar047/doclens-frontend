export type DocumentCategory =
  | 'invoice'
  | 'construction_contract'
  | 'insurance_certificate'
  | 'tax_certificate'
  | 'safety_compliance'
  | 'delivery_note'
  | 'work_order'
  | 'subcontractor_registration'
  | 'technical_specification'
  | 'unknown';

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  invoice: 'Invoice',
  construction_contract: 'Construction Contract',
  insurance_certificate: 'Insurance Certificate',
  tax_certificate: 'Tax Certificate',
  safety_compliance: 'Safety Compliance',
  delivery_note: 'Delivery Note',
  work_order: 'Work Order',
  subcontractor_registration: 'Subcontractor Registration',
  technical_specification: 'Technical Specification',
  unknown: 'Unknown',
};

export type ProcessingMethod = 'traditional_ocr' | 'llm_vision' | 'hybrid';

export const PROCESSING_METHOD_LABELS: Record<ProcessingMethod, string> = {
  traditional_ocr: 'Traditional OCR',
  llm_vision: 'LLM Vision',
  hybrid: 'Hybrid OCR + LLM',
};

export type DocumentStatus =
  | 'processed'
  | 'processing'
  | 'queued'
  | 'needs_review'
  | 'failed';

export type FileFormat = 'PDF' | 'PNG' | 'JPEG' | 'TIFF';

export type DegradationType =
  | 'blur'
  | 'low_resolution'
  | 'poor_lighting'
  | 'rotation'
  | 'compression_artifacts'
  | 'crumpled_paper'
  | 'background_noise'
  | 'partial_obstruction';

export const DEGRADATION_LABELS: Record<DegradationType, string> = {
  blur: 'Blur',
  low_resolution: 'Low Resolution',
  poor_lighting: 'Poor Lighting',
  rotation: 'Rotation / Skew',
  compression_artifacts: 'Compression Artifacts',
  crumpled_paper: 'Crumpled Paper',
  background_noise: 'Background Noise',
  partial_obstruction: 'Partial Obstruction',
};

export interface OCRRegion {
  id: string;
  pageNumber: number;
  bbox: { x: number; y: number; width: number; height: number }; // percentage 0-100
  text: string;
  baselineText?: string;
  llmText?: string;
  confidence: number; // 0-1
  source: 'ocr' | 'llm_fallback' | 'manual';
  needsReview: boolean;
  label?: string;
  correctedAt?: string;
}

export interface ExtractedField {
  key: string;
  label: string;
  value: string;
  baselineValue?: string;
  confidence: number | null;
  source: 'ocr' | 'llm_fallback' | 'manual';
  valid: boolean;
  regionId?: string;
}

export interface OCRResult {
  method: ProcessingMethod;
  engine: string;
  fallbackModel?: string;
  fallbackTriggered: boolean;
  fallbackReason?: string;
  fallbackRegionsCount: number;
  rawText: string;
  baselineText: string;
  llmText: string;
  hybridText: string;
  confidence: number | null; // 0-1 model confidence, NOT measured accuracy
  latencyMs: number;
  latencyBreakdown: {
    validationMs: number;
    preprocessingMs: number;
    baselineOcrMs: number;
    confidenceEvalMs: number;
    llmFallbackMs: number;
    normalizationMs: number;
    classificationMs: number;
  };
  estimatedCostUsd: number | null;
  regions: OCRRegion[];
  fields: ExtractedField[];
}

export interface QualityMetrics {
  sharpness: number | null; // 0-100
  resolution: number | null; // 0-100
  contrast: number | null; // 0-100
  noise: number | null; // 0-100 (higher = noisier)
  rotationDeg: number | null;
  readability: number | null; // 0-100
  compressionArtifacts: number | null; // 0-100
  degradations: DegradationType[];
  recommendedStrategy: ProcessingMethod;
}

export interface DocumentPage {
  pageNumber: number;
  width: number;
  height: number;
  previewUrl?: string;
  preprocessedUrl?: string;
  regions: OCRRegion[];
}

export interface Document {
  id: string;
  name: string;
  category: DocumentCategory;
  expectedCategory?: DocumentCategory;
  classificationConfidence: number | null;
  format: FileFormat;
  fileSizeBytes: number;
  pagesCount: number;
  language: string;
  confidence: number | null; // 0-1
  method: ProcessingMethod;
  processingTimeMs: number;
  estimatedCostUsd: number | null;
  status: DocumentStatus;
  uploadedAt: string;
  processedAt?: string;
  issuer?: string;
  documentNumber?: string;
  previewUrl?: string;
  degradations: DegradationType[];
  quality: QualityMetrics;
  ocrResult: OCRResult;
  pages: DocumentPage[];
  history: Array<{
    id: string;
    timestamp: string;
    event: string;
    actor: string;
    detail: string;
  }>;
  isUploadedLocal?: boolean;
  activeJob?: ProcessingJob | null;
}

export interface ProcessingJob {
  id: string;
  documentId: string;
  documentName: string;
  stage:
    | 'queued'
    | 'cancelled'
    | 'validating'
    | 'validation'
    | 'preprocessing'
    | 'baseline_ocr'
    | 'confidence_eval'
    | 'llm_fallback'
    | 'normalization'
    | 'classification'
    | 'completed'
    | 'failed';
  progress: number;
  method: ProcessingMethod;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  startedAt: string;
  completedAt?: string;
  latencyMs: number;
  error?: string;
}

export interface ModelConfiguration {
  id: string;
  name: string;
  provider: string;
  method: ProcessingMethod;
  description: string;
  supportedLanguages: string[];
  avgLatencyMs: number | null;
  simulatedAccuracy?: number;
  measuredAccuracy?: number | null; // 0-100 synthetic demo figure
  estimatedCostPerDocUsd: number | null;
  status: 'configured' | 'mock_only' | 'not_configured';
  confidenceThreshold: number;
  fallbackPolicy: 'always' | 'low_confidence' | 'invalid_fields' | 'disabled';
  maxTokens?: number;
  isDefault?: boolean;
  notes: string;
}

export interface GroundTruth {
  documentId: string;
  text: string;
  fields: Record<string, string>;
  category: DocumentCategory;
  updatedAt: string;
  updatedBy: string;
}

export interface DatasetDocument {
  id: string;
  datasetId: string;
  name: string;
  category: DocumentCategory;
  language: string;
  qualityLevel: 'high' | 'medium' | 'poor' | 'severe';
  degradations: DegradationType[];
  split: 'train' | 'validation' | 'test';
  groundTruth: GroundTruth;
  pagesCount?: number;
  groundTruthPages?: Array<{ pageNumber: number; text: string; category?: DocumentCategory; fields?: Record<string, string> }>;
  originalSummary: string;
  degradedSummary: string;
}

export interface Dataset {
  id: string;
  name: string;
  version: string;
  description: string;
  language: string;
  createdAt: string;
  updatedAt: string;
  documentCount: number;
  hasGroundTruth: boolean;
  isSynthetic: boolean;
  splits: { train: number; validation: number; test: number };
  degradations: DegradationType[];
  versionHistory: Array<{
    version: string;
    date: string;
    note: string;
    documentCount: number;
  }>;
  documents: DatasetDocument[];
}

export interface BenchmarkConfig {
  name: string;
  datasetId: string;
  baselineEngine: string;
  llmModel: string;
  enableHybrid: boolean;
  language: string;
  confidenceThreshold: number;
  preprocessing: {
    deskew: boolean;
    denoise: boolean;
    contrastEnhancement: boolean;
    binarization: boolean;
  };
  documentCount: number;
  maxBudgetUsd: number;
  split?: 'validation' | 'test';
  allowCloud?: boolean;
}

export interface BenchmarkMethodMetrics {
  method: ProcessingMethod;
  engineLabel: string;
  variant?: string;
  cer: number; // 0-1
  wer: number; // 0-1
  characterAccuracy: number; // 0-100
  fieldExtractionAccuracy: number | null; // 0-100
  classificationAccuracy: number | null; // 0-100
  avgLatencyMs: number | null;
  p50LatencyMs: number;
  p95LatencyMs: number;
  costPerDocUsd: number | null;
  totalCostUsd: number | null;
  failureRate: number; // 0-100
  fallbackRate: number; // 0-100
}

export interface BenchmarkResult {
  documentId: string;
  documentName: string;
  category: DocumentCategory;
  degradations: DegradationType[];
  groundTruthText: string;
  baselineText: string;
  llmText: string;
  hybridText: string;
  preprocessedText?: string;
  preprocessedCer?: number | null;
  baselineCer: number | null;
  llmCer: number | null;
  hybridCer: number | null;
  baselineWer: number | null;
  llmWer: number | null;
  hybridWer: number | null;
  baselineLatencyMs: number | null;
  llmLatencyMs: number | null;
  hybridLatencyMs: number | null;
  baselineCostUsd: number | null;
  llmCostUsd: number | null;
  hybridCostUsd: number | null;
  fallbackTriggered: boolean;
  failed: boolean;
  errorNote?: string;
}

export interface BenchmarkRun {
  id: string;
  name: string;
  datasetId: string;
  datasetName: string;
  datasetVersion: string;
  hasGroundTruth: boolean;
  isSynthetic: boolean;
  createdAt: string;
  durationSec: number;
  status: 'completed' | 'running' | 'failed';
  progress?: number;
  config: BenchmarkConfig;
  metrics: BenchmarkMethodMetrics[];
  results: BenchmarkResult[];
  categoryBreakdown: Array<{
    category: DocumentCategory;
    traditional: number | null;
    llm: number | null;
    hybrid: number | null;
    count: number;
  }>;
  degradationBreakdown: Array<{
    degradation: DegradationType;
    traditional: number | null;
    llm: number | null;
    hybrid: number | null;
    count: number;
  }>;
}

export type ReviewReason =
  | 'low_confidence'
  | 'invalid_field'
  | 'unrecognized_region'
  | 'ocr_llm_conflict'
  | 'uncertain_classification';

export interface ReviewItem {
  id: string;
  documentId: string;
  documentName: string;
  category: DocumentCategory;
  suggestedCategory: DocumentCategory;
  pageNumber: number;
  regionId?: string;
  fieldLabel: string;
  reason: ReviewReason;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'approved' | 'rejected' | 'corrected';
  ocrText: string;
  llmText: string;
  currentText: string;
  confidence: number | null;
  bbox: { x: number; y: number; width: number; height: number } | null;
  createdAt: string;
  reviewedAt?: string;
  reviewerNote?: string;
  manuallyCorrected: boolean;
}

export type ActivityEventType =
  | 'document_uploaded'
  | 'ocr_initiated'
  | 'preprocessing_completed'
  | 'fallback_triggered'
  | 'recognition_completed'
  | 'classification_completed'
  | 'manual_correction'
  | 'benchmark_completed'
  | 'processing_failed'
  | 'settings_updated';

export interface ActivityEvent {
  id: string;
  timestamp: string;
  type: ActivityEventType;
  severity: 'info' | 'success' | 'warning' | 'error';
  source: string;
  executionId: string;
  message: string;
  documentId?: string;
  metadata: Record<string, string | number | boolean>;
}

export interface ApplicationSettings {
  general: {
    workspaceName: string;
    defaultLanguage: string;
    defaultTheme: 'light' | 'dark' | 'system';
    showDemoBanner: boolean;
  };
  ocr: {
    defaultEngine: string;
    confidenceThreshold: number;
    enableFallback: boolean;
    fallbackStrategy: 'low_confidence' | 'invalid_fields' | 'always';
    deskew: boolean;
    denoise: boolean;
    contrastEnhancement: boolean;
    binarization: boolean;
  };
  ai: {
    providerStatus: 'not_configured_backend_pending' | 'not_configured' | 'configured';
    preferredModel: string;
    maxTokens: number;
    maxCostPerDocUsd: number;
    monthlyBudgetUsd: number;
  };
  storage: {
    retentionDays: number;
    defaultExportFormat: 'json' | 'csv';
    includeConfidenceInExport: boolean;
  };
  developer: {
    mockMode: boolean;
    apiBaseUrl: string;
  };
}
