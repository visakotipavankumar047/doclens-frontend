let workerConfigured = false;

/** Lazy-loads PDF.js and renders a single page to a data URL for preview. */
export async function renderPdfPageToDataUrl(
  fileUrl: string,
  pageNumber = 1,
  scale = 1.5,
): Promise<{ dataUrl: string; numPages: number } | null> {
  try {
    const pdfjs = await import('pdfjs-dist');
    if (!workerConfigured) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url,
      ).toString();
      workerConfigured = true;
    }
    const loadingTask = pdfjs.getDocument({ url: fileUrl });
    const pdf = await loadingTask.promise;
    const safePage = Math.max(1, Math.min(pageNumber, pdf.numPages));
    const page = await pdf.getPage(safePage);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    return { dataUrl: canvas.toDataURL('image/png'), numPages: pdf.numPages };
  } catch {
    return null;
  }
}
