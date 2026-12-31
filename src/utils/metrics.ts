export function levenshteinDistance<T>(a: readonly T[], b: readonly T[]): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

function normalizeText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Character Error Rate (0 = exact match, 1+ = very poor). Measured against ground truth. */
export function calculateCER(reference: string, hypothesis: string): number {
  const ref = Array.from(normalizeText(reference));
  const hyp = Array.from(normalizeText(hypothesis));
  if (ref.length === 0) return hyp.length === 0 ? 0 : 1;
  return levenshteinDistance(ref, hyp) / ref.length;
}

/** Word Error Rate (0 = exact match, 1+ = very poor). Measured against ground truth. */
export function calculateWER(reference: string, hypothesis: string): number {
  const ref = normalizeText(reference).split(' ').filter(Boolean);
  const hyp = normalizeText(hypothesis).split(' ').filter(Boolean);
  if (ref.length === 0) return hyp.length === 0 ? 0 : 1;
  return levenshteinDistance(ref, hyp) / ref.length;
}

/** Character Accuracy percentage (0-100) derived from CER against ground truth. */
export function calculateCharacterAccuracy(reference: string, hypothesis: string): number {
  return Math.max(0, Math.min(100, (1 - calculateCER(reference, hypothesis)) * 100));
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))];
}

export const ACCEPTED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.tif', '.tiff'] as const;
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateUploadFile(file: { name: string; size: number; type?: string }): {
  valid: boolean;
  error?: string;
} {
  const lower = file.name.toLowerCase();
  const hasExt = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasExt) {
    return {
      valid: false,
      error: `Unsupported file format. Accepted: PDF, PNG, JPEG, TIFF.`,
    };
  }
  if (file.size === 0) {
    return { valid: false, error: 'File is empty.' };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { valid: false, error: 'File exceeds the 25 MB limit.' };
  }
  return { valid: true };
}
