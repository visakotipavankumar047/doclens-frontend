import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileWarning,
  Maximize2,
  Minimize2,
  RotateCw,
  ScanLine,
  ZoomIn,
  ZoomOut,
  Minimize,
} from 'lucide-react';
import type { Document, OCRRegion } from '../../types';
import { renderPdfPageToDataUrl } from '../../lib/pdf';
import { IS_MOCK_MODE } from '../../lib/api';
import { getPagePreview } from '../../services/documents/api';
import { cn } from '../../utils/cn';
import { Button } from '../ui/primitives';

function regionStyle(region: OCRRegion) {
  if (region.source === 'llm_fallback') {
    return {
      border: 'border-brand',
      bg: 'bg-amber-500/15 hover:bg-amber-500/25',
      badge: 'bg-brand text-white',
      label: 'LLM Fallback',
    };
  }
  if (region.needsReview) {
    return {
      border: 'border-error',
      bg: 'bg-red-500/15 hover:bg-red-500/25',
      badge: 'bg-error text-white',
      label: 'Review',
    };
  }
  if (region.confidence >= 0.8) {
    return {
      border: 'border-success',
      bg: 'bg-emerald-500/12 hover:bg-emerald-500/20',
      badge: 'bg-success text-white',
      label: 'High',
    };
  }
  return {
    border: 'border-warning',
    bg: 'bg-amber-400/15 hover:bg-amber-400/25',
    badge: 'bg-warning text-white',
    label: 'Low',
  };
}

export function DocumentCanvas(props: Parameters<typeof PageCanvas>[0]) {
  return <PageCanvas key={props.document.id} {...props} />;
}

function PageCanvas({
  document: doc,
  selectedRegionId,
  onSelectRegion,
  showBoxes,
  onToggleBoxes,
  showPreprocessed,
  onTogglePreprocessed,
  compact = false,
  degradationFilter,
}: {
  document: Document;
  selectedRegionId?: string | null;
  onSelectRegion?: (id: string) => void;
  showBoxes: boolean;
  onToggleBoxes?: () => void;
  showPreprocessed: boolean;
  onTogglePreprocessed?: () => void;
  compact?: boolean;
  degradationFilter?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [page, setPage] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rendered, setRendered] = useState<{ key: string; url: string | null }>();
  const previewKey = [doc.id, doc.processedAt, page, showPreprocessed, doc.previewUrl].join(':');
  const preview = rendered?.key === previewKey ? rendered : undefined;
  const serverPreview = !IS_MOCK_MODE ? preview?.url : null;
  const previewError = !IS_MOCK_MODE && preview?.url === null;
  const pdfPreview = IS_MOCK_MODE ? preview?.url : null;
  const pdfUnsupported = IS_MOCK_MODE && preview?.url === null;

  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    if (!IS_MOCK_MODE) {
      getPagePreview(doc.id, page, showPreprocessed, controller.signal).then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setRendered({ key: previewKey, url });
      }).catch(() => {
        if (!controller.signal.aborted) setRendered({ key: previewKey, url: null });
      });
    } else if (doc.previewUrl && doc.format === 'PDF') {
      renderPdfPageToDataUrl(doc.previewUrl, page, 1.4).then((result) => {
        if (!controller.signal.aborted) setRendered({ key: previewKey, url: result?.dataUrl ?? null });
      });
    }
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc.id, doc.previewUrl, doc.format, previewKey, page, showPreprocessed]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!globalThis.document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await globalThis.document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const pageRegions = doc.ocrResult.regions.filter(
    (r) => r.pageNumber === page || doc.pagesCount === 1,
  );
  const pageSize = doc.pages.find((item) => item.pageNumber === page);
  const isTiffLocal = doc.previewUrl && doc.format === 'TIFF';
  const showDegradedNoise = !showPreprocessed && doc.degradations.length > 0;

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-(--border) bg-(--bg-secondary)',
        isFullscreen ? 'h-screen w-screen' : compact ? 'h-90' : 'h-full min-h-125',
      )}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--border) bg-(--bg-surface) px-2.5 py-1.5">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))} title="Zoom out" aria-label="Zoom out">
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="w-11 text-center font-mono text-[11px] tabular-nums text-(--fg-muted)">
            {Math.round(zoom * 100)}%
          </span>
          <Button variant="ghost" size="icon" onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))} title="Zoom in" aria-label="Zoom in">
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => { setZoom(1); setRotation(0); }} title="Fit to screen" aria-label="Fit to screen">
            <Minimize className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setRotation((r) => (r + 90) % 360)} title="Rotate 90°" aria-label="Rotate">
            <RotateCw className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span className="font-mono text-[11px] tabular-nums text-(--fg-muted)">
            {page} / {doc.pagesCount}
          </span>
          <Button variant="ghost" size="icon" disabled={page >= doc.pagesCount} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex items-center gap-1">
          {onTogglePreprocessed && (
            <Button
              variant={showPreprocessed ? 'primary' : 'outline'}
              size="xs"
              onClick={onTogglePreprocessed}
              title="Toggle before/after image preprocessing preview"
            >
              <ScanLine className="h-3 w-3" />
              {showPreprocessed ? 'Preprocessed' : 'Original'}
            </Button>
          )}
          {onToggleBoxes && (
            <Button
              variant={showBoxes ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleBoxes}
              title="Toggle OCR bounding boxes"
            >
              {showBoxes ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              Boxes
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={toggleFullscreen} title="Fullscreen" aria-label="Toggle fullscreen">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {/* Canvas area */}
      <div className="relative flex flex-1 items-center justify-center overflow-auto bg-paper-grain p-4">
        <div
          className="relative w-full max-w-140 origin-center transition-transform duration-150"
          style={{
            transform: `scale(${zoom}) rotate(${rotation}deg)`,
          }}
        >
          <div
            className={cn(
              'relative aspect-[1/1.32] w-full overflow-hidden rounded border shadow-sm',
              showPreprocessed
                ? 'border-info/40 bg-white'
                : 'border-[#D4D1C8] bg-[#FCFBF8]',
            )}
            style={{
              aspectRatio: !IS_MOCK_MODE && pageSize?.width && pageSize?.height
                ? `${pageSize.width} / ${pageSize.height}` : undefined,
              filter:
                degradationFilter ||
                (IS_MOCK_MODE && showPreprocessed
                  ? 'contrast(1.18) saturate(0) brightness(1.03)'
                  : IS_MOCK_MODE && showDegradedNoise
                    ? 'contrast(0.92) brightness(0.96) sepia(0.08)'
                    : 'none'),
            }}
          >
            {/* Actual uploaded preview */}
            {!IS_MOCK_MODE ? (
              serverPreview ? <img src={serverPreview} alt={doc.name} className="h-full w-full object-contain bg-white" />
                : <div className="grid h-full place-items-center text-xs text-muted">
                    {previewError ? 'Page preview unavailable' : 'Loading page preview…'}
                  </div>
            ) : doc.previewUrl && !isTiffLocal && (doc.format !== 'PDF' || pdfPreview) ? (
              <img
                src={doc.format === 'PDF' ? pdfPreview! : doc.previewUrl}
                alt={doc.name}
                className="h-full w-full object-contain bg-white"
              />
            ) : isTiffLocal || pdfUnsupported ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
                <FileWarning className="h-8 w-8 text-brand" />
                <p className="text-sm font-medium text-charcoal">
                  Browser preview unavailable for {doc.format}
                </p>
                <p className="max-w-xs text-xs">
                  File metadata and simulated OCR regions are still loaded. Convert to PNG/PDF or connect the backend renderer for native TIFF rasterization.
                </p>
              </div>
            ) : (
              /* Crisp synthetic construction document mockup */
              <div className="relative flex h-full w-full flex-col justify-between p-6 text-charcoal select-none">
                <div>
                  <div className="flex items-start justify-between border-b border-charcoal/20 pb-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                        Synthetic Construction Document
                      </p>
                      <p className="mt-1 text-sm font-bold tracking-tight">
                        {doc.issuer || 'Harborview Builders Inc.'}
                      </p>
                    </div>
                    <div className="text-right font-mono text-[10px]">
                      <p className="font-semibold text-brand">{doc.documentNumber || doc.id}</p>
                      <p className="text-muted">Page {page} of {doc.pagesCount}</p>
                    </div>
                  </div>

                  {/* Subtle degradation shadow overlay when showing original */}
                  {showDegradedNoise && doc.degradations.includes('poor_lighting') && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(125deg, transparent 35%, rgba(33,33,31,0.16) 72%, rgba(33,33,31,0.28) 100%)',
                      }}
                    />
                  )}
                  {showDegradedNoise && doc.degradations.includes('crumpled_paper') && (
                    <div
                      className="pointer-events-none absolute inset-0 opacity-30"
                      style={{
                        backgroundImage:
                          'linear-gradient(17deg, transparent 48%, rgba(33,33,31,0.22) 50%, transparent 52%), linear-gradient(-22deg, transparent 62%, rgba(33,33,31,0.18) 64%, transparent 66%)',
                      }}
                    />
                  )}

                  <div className="mt-5 space-y-2.5 font-mono text-[11px] leading-relaxed text-charcoal/85">
                    {(doc.ocrResult.hybridText || doc.ocrResult.rawText)
                      .split('\n')
                      .map((line, i) => (
                        <div key={i} className="border-b border-dashed border-charcoal/10 pb-1.5">
                          {line}
                        </div>
                      ))}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-charcoal/15 pt-3 font-mono text-[9px] text-muted">
                  <span>DOCLENS DEMO FIXTURE — NOT REAL AI OUTPUT</span>
                  <span>{doc.quality.rotationDeg?.toFixed(1) ?? "—"}° skew</span>
                </div>
              </div>
            )}

            {/* OCR Bounding Boxes */}
            {showBoxes && (IS_MOCK_MODE || serverPreview) &&
              pageRegions.map((region) => {
                const style = regionStyle(region);
                const selected = selectedRegionId === region.id;
                return (
                  <button
                    key={region.id}
                    type="button"
                    onClick={() => onSelectRegion?.(region.id)}
                    title={`${region.label || 'Region'} (${Math.round(region.confidence * 100)}% conf — ${style.label})`}
                    style={{
                      left: `${region.bbox.x}%`,
                      top: `${region.bbox.y}%`,
                      width: `${region.bbox.width}%`,
                      height: `${region.bbox.height}%`,
                    }}
                    className={cn(
                      'absolute rounded-xs border transition-all',
                      style.border,
                      style.bg,
                      selected && 'z-20 ring-2 ring-charcoal dark:ring-white',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute -top-4 left-0 hidden rounded px-1 py-0.2 font-mono text-[9px] font-medium leading-3 group-hover:block',
                        style.badge,
                        selected && 'block',
                      )}
                    >
                      {style.label} · {Math.round(region.confidence * 100)}%
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 border-t border-(--border) bg-(--bg-surface) px-3 py-1.5 text-[11px] text-(--fg-muted)">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-success bg-emerald-500/20" />
          High confidence
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-warning bg-amber-400/20" />
          Low confidence
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-error bg-red-500/20" />
          Needs review
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs border border-brand bg-amber-500/25" />
          LLM fallback
        </span>
      </div>
    </div>
  );
}
