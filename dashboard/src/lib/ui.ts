// Единая палитра кластеров и утилиты оформления для всех графиков.

export const CLUSTER_COLORS = ['#2563eb', '#ea580c', '#16a34a', '#9333ea', '#0d9488', '#db2777']
export const NOISE_COLOR = '#9ca3af'
export const NOISE_LABEL = 'Шум'

/** Цвет кластера по метке (1..6); шум (-1) — серый. */
export function clusterColor(label: number): string {
  if (label === -1) return NOISE_COLOR
  return CLUSTER_COLORS[(label - 1) % CLUSTER_COLORS.length]
}

/** Подпись кластера: «Кластер 2» или «Шум». */
export function clusterName(label: number): string {
  return label === -1 ? NOISE_LABEL : `Кластер ${label}`
}

/** Полупрозрачный вариант цвета (для заливок). */
export function withAlpha(color: string, alpha: number): string {
  const hex = color.replace('#', '')
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Общие опции echarts для светлой темы. */
export const CHART_BASE = {
  textStyle: { fontFamily: 'Inter, Segoe UI, system-ui, sans-serif', color: '#0f172a' },
  grid: { top: 40, right: 20, bottom: 40, left: 50, containLabel: true },
  tooltip: {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    textStyle: { color: '#0f172a', fontSize: 12 },
  },
}

export const FEATURE_LABELS: Record<'work' | 'price' | 'salary', string> = {
  work: 'Work (часов в год)',
  price: 'Price (индекс цен, Цюрих = 100)',
  salary: 'Salary (индекс зарплаты)',
}

export const FEATURE_SHORT: Record<'work' | 'price' | 'salary', string> = {
  work: 'Work',
  price: 'Price',
  salary: 'Salary',
}
