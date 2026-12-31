import Papa from 'papaparse';

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function serializeToCSV<T extends Record<string, unknown>>(rows: T[]): string {
  return Papa.unparse(rows, { escapeFormulae: true });
}

export function serializeToJSON(data: unknown): string {
  return JSON.stringify(data, null, 2);
}

export function downloadCSV<T extends Record<string, unknown>>(rows: T[], filename: string) {
  const csv = serializeToCSV(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function downloadJSON(data: unknown, filename: string) {
  const json = serializeToJSON(data);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

export function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  triggerDownload(blob, filename);
}
