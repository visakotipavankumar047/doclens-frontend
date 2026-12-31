import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateCER,
  calculateCharacterAccuracy,
  calculateWER,
  percentile,
  validateUploadFile,
} from '../utils/metrics.ts';
import { serializeToCSV, serializeToJSON } from '../utils/export.ts';

test('CER and WER return 0 for exact match (ignoring case & extra whitespace)', () => {
  assert.equal(calculateCER('TOTAL DUE $8,111.04', 'total   due $8,111.04'), 0);
  assert.equal(calculateWER('TOTAL DUE $8,111.04', 'total   due $8,111.04'), 0);
  assert.equal(calculateCharacterAccuracy('abc', 'abc'), 100);
});

test('CER detects single-character OCR error (O vs 0)', () => {
  const cer = calculateCER('8111.04', '8111.O4');
  assert.ok(Math.abs(cer - 1 / 7) < 0.001, `expected ~1/7, got ${cer}`);
});

test('WER detects single-word substitution', () => {
  const wer = calculateWER('one two three four', 'one two X four');
  assert.equal(wer, 0.25);
});

test('percentile computes p50 and p95 accurately', () => {
  const vals = [100, 200, 300, 400, 500];
  assert.equal(percentile(vals, 50), 300);
  assert.equal(percentile(vals, 95), 500);
});

test('validateUploadFile accepts PDF/PNG/JPEG/TIFF and rejects unsupported or empty files', () => {
  assert.equal(validateUploadFile({ name: 'invoice.pdf', size: 1024 }).valid, true);
  assert.equal(validateUploadFile({ name: 'scan.TIFF', size: 2048 }).valid, true);
  assert.equal(validateUploadFile({ name: 'malware.exe', size: 1024 }).valid, false);
  assert.equal(validateUploadFile({ name: 'empty.png', size: 0 }).valid, false);
  assert.equal(validateUploadFile({ name: 'huge.pdf', size: 30 * 1024 * 1024 }).valid, false);
});

test('CSV and JSON serializers produce valid output', () => {
  const rows = [{ doc: 'inv-1', cer: 0.012 }];
  const csv = serializeToCSV(rows);
  assert.ok(csv.includes('doc,cer'));
  assert.ok(csv.includes('inv-1,0.012'));
  const json = serializeToJSON(rows);
  assert.deepEqual(JSON.parse(json), rows);
});
