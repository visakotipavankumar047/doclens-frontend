import type { CSSProperties } from 'react';

export const CHART_COLORS = {
  traditional: '#787773',
  llm: '#2563EB',
  hybrid: '#B45309',
  success: '#16A34A',
  warning: '#D97706',
  error: '#DC2626',
  grid: 'rgba(120, 119, 115, 0.16)',
};

export const CHART_TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: 'var(--bg-surface)',
  borderColor: 'var(--border)',
  borderRadius: '6px',
  fontSize: '12px',
  color: 'var(--fg)',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
};
