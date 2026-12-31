<p align="center">
  <img src="./src/assets/logo.png" alt="DocLens Logo" width="320" />
</p>

<h1 align="center">DocLens</h1>

<p align="center">
  Intelligent document recognition, hybrid OCR with confidence-gated LLM fallback, and ground-truth OCR benchmarking for challenging construction documents.
</p>

<p align="center">
  <strong>Backend API:</strong> <a href="https://doclens-backend.vercel.app">https://doclens-backend.vercel.app</a> ·
  <strong>Control Center:</strong> <a href="https://doclens-backend.vercel.app/">/</a> ·
  <strong>Swagger Docs:</strong> <a href="https://doclens-backend.vercel.app/docs">/docs</a>
</p>

---

## 1. Project Architecture

DocLens combines **fast, low-cost traditional OCR** (`RapidOCR` / ONNX) with **selective vision-language model fallback** (`OpenAI Vision`). Clean text is extracted cheaply by OCR; only low-confidence regions or failing fields are escalated to the VLM.

```mermaid
flowchart LR
  U["Browser / User"] --> FE["Frontend\nReact 19 · Vite · TypeScript\nTailwind v4 · TanStack Query · Zustand"]
  FE -->|"HTTPS / REST (/api/v1/*)"| BE["Backend\nFastAPI · Pydantic v2\nRequest-ID Middleware · JSON Logs"]
  BE --> DB[("Neon PostgreSQL\nSQLAlchemy 2.0 · Alembic")]
  BE --> PRE["Preprocessing\nOpenCV · Pillow · pypdfium2"]
  PRE --> OCR["Baseline OCR\nRapidOCR (ONNX Runtime)"]
  OCR --> GATE{"Confidence Gate\nconf < τ ?"}
  GATE -->|"No (high conf)"| NORM["Normalize & Classify"]
  GATE -->|"Yes (low conf / invalid)"| VLM["LLM Fallback\nOpenAI Vision API"]
  VLM --> NORM
  NORM --> DB
```

---

## 2. Program Structure

### Frontend (`frontend/`)

```text
frontend/
├── index.html                  # Entry HTML + theme bootstrap script (prevents flash)
├── .env / .env.example         # VITE_API_BASE_URL=https://doclens-backend.vercel.app
├── package.json                # React 19, Vite 8, Tailwind v4, TanStack, Recharts, GSAP
└── src/
    ├── app/router.tsx          # Lazy-loaded React Router routes
    ├── assets/logo.png         # DocLens brand mark + wordmark
    ├── components/
    │   ├── charts/             # Recharts theme helper & chart card wrapper
    │   ├── document-viewer/    # DocumentCanvas (zoom, rotate, PDF.js, bbox overlay)
    │   ├── layout/             # CommandPalette (⌘K), UploadModal, WorkspaceAccess
    │   └── ui/                 # Shared primitives (Button, Badge, Card, DocLensLogo)
    ├── hooks/
    │   ├── useQueries.ts       # TanStack Query hooks & cache invalidation
    │   └── useDebounce.ts      # Debounced search hook
    ├── layouts/AppShell.tsx    # Collapsible sidebar, topbar, breadcrumbs, theme toggle
    ├── lib/
    │   ├── api.ts              # Axios client, interceptors, apiError, getAll, optional
    │   ├── pdf.ts              # Lazy PDF.js page-to-canvas renderer
    │   └── queryClient.ts      # TanStack Query client configuration
    ├── pages/                  # Route pages (Home, Dashboard, Studio, Benchmarks, etc.)
    ├── services/               # Typed API modules per domain (no mock imports)
    │   ├── index.ts            # Unified doclensService export
    │   ├── documents/api.ts    # Upload, list, detail, delete, text edit, previews
    │   ├── studio/api.ts       # Job execution & polling loop (/advance + retry)
    │   ├── classification/     # Category list & manual overrides
    │   ├── datasets/api.ts     # Dataset CRUD, membership, ground-truth editing
    │   ├── benchmarks/api.ts   # Run, advance, export CSV/JSON
    │   ├── reviews/api.ts      # Human-in-the-loop review queue
    │   ├── models/api.ts       # Threshold & fallback policy configuration
    │   ├── analytics/api.ts    # Trends, latency percentiles, confusion matrix
    │   ├── activity/api.ts     # Technical event log stream
    │   └── settings/api.ts     # Workspace settings persistence
    ├── stores/useAppStore.ts   # Zustand persisted UI state (theme, sidebar, viewer prefs)
    ├── types/index.ts          # Domain TypeScript interfaces
    ├── utils/
    │   ├── metrics.ts          # Levenshtein distance, CER, WER, percentile, file validator
    │   ├── export.ts           # CSV (papaparse), JSON, TXT download helpers
    │   ├── format.ts           # Date, byte, latency, currency formatting
    │   └── cn.ts               # clsx + tailwind-merge helper
    └── tests/core.test.ts      # Node test suite (CER/WER, percentiles, validation, export)
```

### Backend (`backend/`)

```text
backend/
├── alembic.ini                 # Alembic config (script_location = %(here)s/migrations)
├── pyproject.toml / uv.lock    # Python 3.12+ deps managed with uv
├── requirements.txt            # Locked runtime export for deployment
├── vercel.json / .vercelignore # Vercel FastAPI deployment config
├── migrations/                 # Alembic env.py + versioned schema migrations (0001, 0002)
├── tests/                      # pytest suite (API, models, OpenAI contract, workspace)
└── app/
    ├── main.py                 # FastAPI factory, lifespan, CORS, X-Request-ID, Control Center
    ├── core/
    │   ├── config.py           # Pydantic Settings + env validation (CORS, thresholds, DB)
    │   ├── constants.py        # APP_VERSION, API_V1_PREFIX, REQUEST_ID_HEADER
    │   ├── exceptions.py       # Centralized AppError / HTTP / 422 / 500 JSON handlers
    │   ├── logging.py          # Structured JSON logging correlated via contextvars
    │   └── security.py         # Auth dependency hook
    ├── db/
    │   ├── base.py             # SQLAlchemy 2.0 DeclarativeBase + UUID/Timestamp mixins
    │   └── session.py          # Lazy engine (NullPool on Vercel/prod, psycopg v3 driver)
    ├── models/                 # ORM models (Document, Page, Job, OCRResult, Region, Field,
    │                           #   Dataset, GroundTruth, BenchmarkRun/Result, Review, Activity)
    ├── schemas/                # Pydantic v2 request/response contracts (camelCase views)
    ├── repositories/           # Shared DB query/listing/activity recording helpers
    ├── services/
    │   ├── ocr/                # OCREngine protocol, RapidOCR, OpenAI Vision, HybridEngine
    │   ├── preprocessing/      # Image quality & preprocessing pipeline
    │   ├── classification/     # Rule-based + LLM suggestion document categorization
    │   ├── benchmarking/       # CER/WER & percentile computation
    │   └── documents/          # View serializers & page helpers
    ├── static/                 # Backend Control Center HTML/CSS/JS served at GET /
    └── api/v1/
        ├── router.py           # Versioned /api/v1 router
        └── endpoints/          # health, documents, processing, jobs, results, classification,
                                #   datasets, benchmarks, models, reviews, analytics, activity,
                                #   settings, system
```

---

## 3. Database Relationships

```mermaid
erDiagram
  DOCUMENTS ||--o{ DOCUMENT_PAGES : "1 : N"
  DOCUMENTS ||--o{ PROCESSING_JOBS : "1 : N"
  DOCUMENTS ||--o{ DATASET_DOCUMENTS : "1 : N"
  DOCUMENTS ||--o{ REVIEW_ITEMS : "1 : N"
  DOCUMENTS ||--o{ ACTIVITY_EVENTS : "1 : N"
  DOCUMENT_PAGES ||--o{ OCR_RESULTS : "1 : N"
  DOCUMENT_PAGES ||--o{ GROUND_TRUTHS : "1 : N"
  PROCESSING_JOBS ||--o{ OCR_RESULTS : "1 : N"
  OCR_RESULTS ||--o{ OCR_REGIONS : "1 : N"
  OCR_RESULTS ||--o{ EXTRACTED_FIELDS : "1 : N"
  DATASETS ||--o{ DATASET_DOCUMENTS : "1 : N"
  DATASETS ||--o{ BENCHMARK_RUNS : "1 : N"
  BENCHMARK_RUNS ||--o{ BENCHMARK_RESULTS : "1 : N"
  GROUND_TRUTHS ||--o{ BENCHMARK_RESULTS : "1 : N"
  OCR_REGIONS ||--o{ REVIEW_ITEMS : "0..1 : N"
```

- **Unique constraints** prevent duplicate file hashes (`documents.file_hash`), duplicate page numbers per doc (`document_id, page_number`), duplicate dataset memberships (`dataset_id, document_id`), and duplicate ground-truth versions per page (`page_id, version`).
- **Cascade rules**: deleting a `Document` cascades to its pages, OCR results, regions, jobs, memberships, and reviews; `BenchmarkRun` and `GroundTruth` use `RESTRICT` on parent deletes to preserve experiment reproducibility.

---

## 4. Routes

### Frontend Routes (`src/app/router.tsx`, all lazy-loaded)

| Path | Page | Purpose |
|---|---|---|
| `/` | `HomePage` | Marketing homepage with GSAP scroll reveals & interactive hero scanner |
| `/app` | `DashboardPage` | KPIs, volume trends, OCR vs Hybrid accuracy, attention queue |
| `/app/studio` | `StudioPage` | 3-panel OCR workspace: upload/config, viewer + bboxes, tabbed outputs |
| `/app/documents` | `DocumentsPage` | Search, sort, filter, paginate, bulk reprocess/delete, preview drawer |
| `/app/documents/:id` | `DocumentDetailPage` | Metadata, baseline vs hybrid diff, manual correction, latency breakdown |
| `/app/classification` | `ClassificationPage` | Category distribution, confusion matrix, manual reclassification |
| `/app/review` | `ReviewQueuePage` | Human-in-the-loop queue with keyboard shortcuts (`A`, `R`, `S`/`J`, `K`) |
| `/app/benchmarks` | `BenchmarksPage` | Configure & run experiments, CER/WER & cost/accuracy charts |
| `/app/benchmarks/:id` | `BenchmarkDetailPage` | Per-document ground truth vs baseline vs hybrid, CSV/JSON export |
| `/app/datasets` | `DatasetsPage` | Dataset versions, splits, degradation labels, ground-truth editing |
| `/app/models` | `ModelsPage` | Engine cards, confidence thresholds, fallback policies |
| `/app/quality` | `QualityPage` | Quality metrics & interactive degradation simulator |
| `/app/analytics` | `AnalyticsPage` | Throughput, Avg/P95 latency, failure/review/fallback trends, exports |
| `/app/activity` | `ActivityPage` | Searchable technical event log with expandable JSON metadata |
| `/app/settings` | `SettingsPage` | General, OCR, AI limits, storage, and developer connection status |
| `/app/help` | `HelpPage` | Searchable technical docs, metrics glossary, shortcuts |

### Backend API Routes (`/api/v1/*`)

| Group | Key Endpoints |
|---|---|
| System / Health | `GET /` (Control Center HTML), `GET /api/v1/health`, `GET /api/v1/health/ready`, `GET /api/v1/system/{status,services,endpoints,configuration}` |
| Documents | `GET /documents`, `POST /documents` (multipart upload), `GET/DELETE /documents/{id}`, `GET /documents/{id}/file`, `GET /documents/{id}/preview/{page}`, `PATCH /documents/{id}/text`, `GET /documents/{id}/results` |
| Processing & Jobs | `POST /documents/{id}/process`, `POST /processing/ocr`, `GET /jobs`, `GET /jobs/{id}`, `POST /jobs/{id}/advance`, `POST /jobs/{id}/cancel` |
| Classification | `GET /classification`, `PATCH /documents/{id}/classification` |
| Datasets | `GET/POST /datasets`, `GET /datasets/{id}`, `POST /datasets/{id}/documents`, `POST /datasets/{id}/ground-truth` |
| Benchmarks | `GET/POST /benchmarks`, `GET /benchmarks/{id}`, `POST /benchmarks/{id}/advance`, `GET /benchmarks/{id}/results`, `GET /benchmarks/{id}/export?format=csv\|json` |
| Reviews & Models | `GET /reviews`, `PATCH /reviews/{id}`, `GET /models`, `PATCH /models/{method}` |
| Monitoring & Config | `GET /analytics`, `GET /analytics/{performance,costs}`, `GET /activity`, `GET/PATCH /settings` |

---

## 5. How the Frontend Works & Key Functions

| Layer | Key Function / File | What It Does |
|---|---|---|
| **HTTP Client** | `apiClient` ([api.ts](./src/lib/api.ts)) | Single Axios instance pointing at `VITE_API_BASE_URL` (trailing slash stripped), attaches Bearer token if set, dispatches `doclens:access-required` on `401`. |
| **Response Helpers** | `getAll<T>()` / `optional<T>()` ([api.ts](./src/lib/api.ts)) | Unwraps paginated `{ items, total }` envelopes; returns `null` on `404` instead of throwing. |
| **Error Normalization** | `apiError(error)` ([api.ts](./src/lib/api.ts)) | Extracts structured backend `{ error: { message } }` or FastAPI `detail` strings for toast/alert display. |
| **Server State** | `useQueries.ts` ([useQueries.ts](./src/hooks/useQueries.ts)) | TanStack Query caches every resource by key (`QUERY_KEYS`); mutations automatically invalidate affected lists (`documents`, `classification`, `activity`, `analytics`). |
| **Client UI State** | `useAppStore` ([useAppStore.ts](./src/stores/useAppStore.ts)) | Zustand store persisted to `localStorage` (`doclens-store`) for theme, collapsed sidebar, active document ID, and bounding-box visibility. |
| **Async Job Loop** | `reprocessDocument()` ([studio/api.ts](./src/services/studio/api.ts)) | Starts a job via `POST /documents/{id}/process`, loops `POST /jobs/{id}/advance` until `completed`, retries with 1.5s backoff on `job_busy`, and fetches the updated document. |
| **Document Viewer** | `DocumentCanvas` ([DocumentCanvas.tsx](./src/components/document-viewer/DocumentCanvas.tsx)) | Lazy-loads PDF.js (`pdf.ts`), renders page previews, applies zoom/rotate/fullscreen, toggles before/after preprocessing, and overlays percentage-positioned bounding boxes synced to extracted text. |
| **File Validation** | `validateUploadFile()` ([metrics.ts](./src/utils/metrics.ts)) | Enforces allowed extensions (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.tif`, `.tiff`), non-empty size, and 25 MB client cap before uploading. |
| **Exports** | `downloadCSV()` / `downloadJSON()` ([export.ts](./src/utils/export.ts)) | Serializes data via `papaparse` or `JSON.stringify`, creates an object URL, triggers download, and revokes the URL after 1s to avoid memory leaks. |

---

## 6. Data Structures & Algorithms Used

| Concept | Where Used | Complexity / Why |
|---|---|---|
| **Dynamic Programming (Levenshtein Edit Distance)** | `calculateCER()` & `calculateWER()` in [metrics.ts](./src/utils/metrics.ts) | Space-optimized **2-row DP table**: `O(m × n)` time, `O(min(m, n))` space. Measures real character/word error against ground truth (never confuses model confidence with accuracy). |
| **Threshold / Confidence Gating** | `HybridOCREngine.recognize()` in `backend/app/services/ocr/hybrid_engine.py` | Decision branch (`baseline.confidence < threshold`) that routes only uncertain pages/regions to the expensive VLM while accepting clean OCR output in `O(1)`. |
| **Sorting & Order Statistics (Percentiles)** | `percentile()` in `metrics.ts` & backend `benchmarking/metrics.py` | Sorts latency samples (`O(k log k)`) and indexes `ceil(p/100 × n) - 1` to compute P50/P95 latency accurately. |
| **Hash Maps (`Map` / `defaultdict`)** | Category counts (`DashboardPage`), daily trend buckets (`analytics/routes.py`) | `O(n)` single-pass aggregation by category or ISO date without nested scans. |
| **Hash Sets (`Set`)** | Bulk document deletion, fallback/review job ID lookups | `O(1)` membership tests when filtering processed jobs that triggered fallback or review. |
| **2D Matrix** | Classification confusion matrix (`ClassificationPage`, `analytics/routes.py`) | `K × K` grid where `matrix[actual][predicted]` tracks exact per-class errors; diagonal = correct classifications. |
| **Debouncing** | `useDebounce()` ([useDebounce.ts](./src/hooks/useDebounce.ts)) | Delays search filtering until input settles (`180–200ms`), preventing unnecessary re-renders on every keystroke. |
| **Context Variable Stack (`contextvars.ContextVar`)** | `request_id_ctx` in `backend/app/core/logging.py` | Async/thread-safe request-scoped correlation ID attached to every structured JSON log line and error response without passing it through every function. |
| **Memoization / Singleton Cache (`@lru_cache`)** | `get_settings()`, `get_engine()` in backend | Ensures env validation and SQLAlchemy engine creation happen once per process. |
| **Code Splitting (Lazy Tree)** | `React.lazy()` in [router.tsx](./src/app/router.tsx) & lazy `import('pdfjs-dist')` | Splits each route and PDF.js into separate chunks so initial load stays small. |

---

## 7. Interview Quick-Prep Notes

- **Why hybrid OCR instead of only OCR or only an LLM?** Traditional OCR is cheap and fast (~hundreds of ms) on clean scans but fails on skew, shadows, smudges, and `0/O` or `1/l` confusions. Pure Vision LLM is accurate on noisy scans but slower and far more expensive per page. Hybrid runs OCR first and invokes the VLM **only** when confidence drops below threshold `τ` or validation fails.
- **Confidence vs Accuracy — what's the difference?** *Confidence* is a model's self-reported certainty (it can be 95% confident and still wrong). *Measured accuracy* compares output to human-verified **ground truth** via `CER = edit_distance(ref, hyp) / len(ref)` and `Accuracy = (1 - CER) × 100%`.
- **Why TanStack Query + Zustand instead of one big store?** TanStack Query owns **server state** (caching, loading/error states, invalidation on mutation). Zustand owns lightweight **client UI state** (theme, sidebar, viewer toggles, active document ID).
- **How do you keep PostgreSQL safe on serverless (Vercel)?** In `app/db/session.py`, detecting `VERCEL` switches SQLAlchemy to `NullPool` so short-lived serverless invocations don't exhaust Neon connection limits.
- **Why normalized `Document → DocumentPage → OCRResult → OCRRegion`?** One document can have many pages; one page can be processed by multiple engines/runs (for fair A/B benchmarking) and linked to multiple versioned ground truths without overwriting history.

---

## 8. Running Locally

```bash
# 1. Start the backend (FastAPI + Neon PostgreSQL)
cd backend
uv run uvicorn app.main:app --reload --port 8000

# 2. Start the frontend (Vite)
cd frontend
npm install
npm run dev
```

Run tests:

```bash
# Frontend unit tests (Node built-in test runner)
cd frontend && node --experimental-strip-types --test src/tests/core.test.ts

# Backend pytest suite
cd backend && uv run pytest -v
```
