// Библиотека графиков дашборда: гистограммы, корреляции, радар-профили,
// метрики во времени, сравнение алгоритмов, размеры кластеров.

import type { EChartsOption } from 'echarts'
import { CHART_BASE, clusterColor, clusterName, withAlpha } from '@/lib/ui'

/** Извлечение числового value из params форматтера echarts. */
const numVal = (p: unknown): number => {
  const v = (p as { value?: unknown }).value
  return typeof v === 'number' ? v : Number((v as [number, number, number] | undefined)?.[2] ?? 0)
}
/** Извлечение тройки [i, j, corr] из params форматтера heatmap. */
const tupleVal = (p: unknown): [number, number, number] => {
  const v = (p as { value?: unknown }).value
  return Array.isArray(v) ? [Number(v[0]), Number(v[1]), Number(v[2])] : [0, 0, 0]
}

/* ---------- Гистограмма признака ---------- */

export function histogramOption({ values, color, title, bins = 9 }: {
  values: number[]
  color: string
  title: string
  bins?: number
}): EChartsOption {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const width = (max - min) / bins || 1
  const counts = new Array(bins).fill(0)
  const labels: string[] = []
  for (let b = 0; b < bins; b++) labels.push((min + b * width).toFixed(0))
  for (const v of values) counts[Math.min(bins - 1, Math.floor((v - min) / width))]++
  return {
    ...CHART_BASE,
    title: { text: title, left: 'center', textStyle: { fontSize: 14, fontWeight: 600, color: '#334155' } },
    tooltip: { ...CHART_BASE.tooltip, trigger: 'axis' },
    grid: { top: 44, right: 10, bottom: 0, left: 8, containLabel: true },
    xAxis: { type: 'category', data: labels, axisLabel: { fontSize: 12, color: '#64748b' } },
    yAxis: { type: 'value', axisLabel: { fontSize: 12, color: '#64748b' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    series: [
      {
        type: 'bar',
        data: counts,
        itemStyle: { color: withAlpha(color, 0.8), borderRadius: [4, 4, 0, 0] },
        barCategoryGap: '20%',
      },
    ],
  }
}

/* ---------- Тепловая карта корреляций ---------- */

export function corrHeatmapOption({ corr, labels }: { corr: number[][]; labels: string[] }): EChartsOption {
  const data: [number, number, number][] = []
  for (let i = 0; i < corr.length; i++) {
    for (let j = 0; j < corr.length; j++) {
      data.push([j, i, Math.round(corr[i][j] * 100) / 100])
    }
  }
  return {
    ...CHART_BASE,
    tooltip: {
      ...CHART_BASE.tooltip,
      formatter: (p: unknown) => {
        const [i, j, c] = tupleVal(p)
        return `${labels[j]} и ${labels[i]}: ${c.toFixed(2)}`
      },
    },
    grid: { top: 10, right: 96, bottom: 0, left: 96, containLabel: false },
    xAxis: { type: 'category', data: labels, splitArea: { show: true }, axisLabel: { fontSize: 12, color: '#334155' } },
    yAxis: { type: 'category', data: labels, splitArea: { show: true }, axisLabel: { fontSize: 12, color: '#334155' } },
    visualMap: {
      min: -1,
      max: 1,
      calculable: false,
      orient: 'vertical',
      right: 0,
      top: 'center',
      itemHeight: 110,
      inRange: { color: ['#2563eb', '#ffffff', '#ea580c'] },
      textStyle: { fontSize: 11, color: '#64748b' },
    },
    series: [
      {
        type: 'heatmap',
        data,
        // Без подсветки при наведении — тултип уже показывает точное значение.
        emphasis: { disabled: true },
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 600,
          color: '#0f172a',
          formatter: (p: unknown) => tupleVal(p)[2].toFixed(2),
        },
        itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
      },
    ],
  }
}

/* ---------- Радар-профили кластеров ---------- */

export function radarOption({ indicators, series }: {
  indicators: { name: string; max: number }[]
  series: { label: number; values: number[] }[]
}): EChartsOption {
  return {
    ...CHART_BASE,
    tooltip: { ...CHART_BASE.tooltip },
    legend: {
      bottom: 0,
      textStyle: { fontSize: 12, color: '#334155' },
      data: series.map((s) => clusterName(s.label)),
    },
    radar: {
      indicator: indicators,
      radius: '62%',
      center: ['50%', '46%'],
      axisName: { fontSize: 13, color: '#334155' },
      splitLine: { lineStyle: { color: '#e2e8f0' } },
      splitArea: { areaStyle: { color: ['#ffffff', '#f8fafc'] } },
    },
    series: [
      {
        type: 'radar',
        data: series.map((s) => ({
          value: s.values,
          name: clusterName(s.label),
          lineStyle: { color: clusterColor(s.label), width: 2 },
          itemStyle: { color: clusterColor(s.label) },
          areaStyle: { color: withAlpha(clusterColor(s.label), 0.14) },
          symbolSize: 5,
        })),
      },
    ],
  }
}

/* ---------- Линейный график метрик во времени ---------- */

export function metricsLineOption({ x, series, markerX }: {
  x: (number | string)[]
  series: { name: string; color: string; values: (number | null)[] }[]
  markerX?: number | string | null
}): EChartsOption {
  // На категориальной оси markLine xAxis — это индекс категории, поэтому
  // значение (k или eps) переводим в позицию.
  const markerIdx = markerX == null ? -1 : x.findIndex((v) => String(v) === String(markerX))
  const markerSeries: EChartsOption['series'] =
    markerIdx >= 0
      ? [
          {
            type: 'line',
            data: [],
            markLine: {
              silent: true,
              symbol: 'none',
              animation: false,
              lineStyle: { color: '#94a3b8', type: 'dashed', width: 1.5 },
              label: { show: false },
              data: [{ xAxis: markerIdx }],
            },
          },
        ]
      : []
  return {
    ...CHART_BASE,
    tooltip: { ...CHART_BASE.tooltip, trigger: 'axis' },
    legend: { top: 0, itemGap: 18, textStyle: { fontSize: 12, color: '#334155' } },
    grid: { top: 36, right: 24, bottom: 0, left: 8, containLabel: true },
    // Приближение по оси Y колесом мыши (масштабы серий сильно различаются);
    // filterMode 'none' — ось X и сами данные не пересчитываются.
    dataZoom: [
      {
        type: 'inside',
        yAxisIndex: [0],
        filterMode: 'none',
        zoomOnMouseWheel: true,
        moveOnMouseWheel: false,
      },
    ],
    xAxis: { type: 'category', data: x.map(String), axisLabel: { fontSize: 12, color: '#64748b' } },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 12, color: '#64748b' },
      splitLine: { lineStyle: { color: '#eef2f7' } },
      scale: true,
    },
    series: [
      ...series.map((s) => ({
        name: s.name,
        type: 'line' as const,
        data: s.values,
        connectNulls: false,
        lineStyle: { color: s.color, width: 2.5 },
        itemStyle: { color: s.color },
        symbol: 'circle' as const,
        symbolSize: 5,
        emphasis: { focus: 'series' as const },
      })),
      ...markerSeries,
    ],
  }
}

/* ---------- Сравнение алгоритмов: горизонтальные бары ---------- */

export function compareBarsOption({ rows, title, fmt = (v) => v.toFixed(3) }: {
  rows: { name: string; value: number | null; color: string }[]
  title: string
  fmt?: (v: number) => string
}): EChartsOption {
  return {
    ...CHART_BASE,
    title: { text: title, left: 'center', textStyle: { fontSize: 14, fontWeight: 600, color: '#334155' } },
    tooltip: { ...CHART_BASE.tooltip, formatter: (p: unknown) => fmt(numVal(p)) },
    grid: { top: 42, right: 90, bottom: 0, left: 10, containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 12, color: '#64748b' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    yAxis: { type: 'category', data: rows.map((r) => r.name), axisLabel: { fontSize: 13, color: '#334155' } },
    series: [
      {
        type: 'bar',
        data: rows.map((r) => ({
          value: r.value,
          itemStyle: { color: r.value == null ? '#cbd5e1' : r.color, borderRadius: [0, 5, 5, 0] },
        })),
        label: {
          show: true,
          position: 'right',
          fontSize: 13,
          fontWeight: 600,
          color: '#334155',
          formatter: (p: unknown) => {
            const v = numVal(p)
            return Number.isFinite(v) ? fmt(v) : '—'
          },
        },
        barCategoryGap: '35%',
      },
    ],
  }
}

/* ---------- Распределение объектов по кластерам ---------- */

export function sizesBarOption({ items }: { items: { label: number; size: number }[] }): EChartsOption {
  return {
    ...CHART_BASE,
    title: { text: 'Размеры кластеров', left: 'center', textStyle: { fontSize: 14, fontWeight: 600, color: '#334155' } },
    tooltip: { ...CHART_BASE.tooltip, formatter: (p: unknown) => `${numVal(p)} городов` },
    grid: { top: 42, right: 12, bottom: 0, left: 8, containLabel: true },
    xAxis: { type: 'category', data: items.map((i) => clusterName(i.label)), axisLabel: { fontSize: 12, color: '#334155' } },
    yAxis: { type: 'value', axisLabel: { fontSize: 12, color: '#64748b' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    series: [
      {
        type: 'bar',
        data: items.map((i) => ({ value: i.size, itemStyle: { color: clusterColor(i.label), borderRadius: [5, 5, 0, 0] } })),
        label: { show: true, position: 'top', fontSize: 13, fontWeight: 600, color: '#334155' },
        barCategoryGap: '30%',
      },
    ],
  }
}
