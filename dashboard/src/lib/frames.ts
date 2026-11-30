// Кадры анимации: перевод шага плеера в метки точек и подписи состояний.
// Плеер даёт playerStep; здесь переводим его в метки точек и подписи.

import type { AlgoParams, ClusteringState } from '@/lib/clustering'
import type { Vec3 } from '@/lib/clustering/core'
import type { AlgoTab } from '@/store/types'

export interface Frame {
  /** Метки точек текущего кадра (шум = -1; до формирования кластеров тоже -1). */
  labels: number[]
  /** Центроиды (только k-means). */
  centroids: Vec3[] | null
  /** Число кластеров в кадре. */
  nClusters: number
  /** Число шагов плеера для этого алгоритма. */
  steps: number
}

/** Кадр по табу и шагу плеера. */
export function frameFor(state: ClusteringState, tab: AlgoTab, step: number): Frame {
  if (tab === 'hier') {
    const merges = state.hierarchical.merges
    const n = state.records.length
    if (step === 0) {
      return { labels: new Array(n).fill(-1), centroids: null, nClusters: n, steps: merges.length + 1 }
    }
    const m = merges[Math.min(step - 1, merges.length - 1)]
    return { labels: m.labels, centroids: null, nClusters: m.nClusters, steps: merges.length + 1 }
  }
  if (tab === 'kmeans') {
    const frames = state.kmeans.frames
    const f = frames[Math.min(step, frames.length - 1)]
    return {
      labels: f.labels.map((l) => (l === -1 ? -1 : l + 1)),
      centroids: f.centroids,
      nClusters: f.step === 0 ? 0 : new Set(f.labels.filter((l) => l >= 0)).size,
      steps: frames.length,
    }
  }
  const sweep = state.dbscanSweep
  const s = sweep[Math.min(step, sweep.length - 1)]
  return { labels: s.labels, centroids: null, nClusters: s.nClusters, steps: sweep.length }
}

/** Подпись кадра для плеера. */
export function frameCaption(state: ClusteringState, tab: AlgoTab, step: number): string {
  if (tab === 'hier') {
    const merges = state.hierarchical.merges
    if (step === 0) return `${state.records.length} отдельных точек`
    const m = merges[Math.min(step - 1, merges.length - 1)]
    return `Слияние ${m.step + 1} из ${merges.length}, кластеров: ${m.nClusters}`
  }
  if (tab === 'kmeans') {
    const frames = state.kmeans.frames
    const f = frames[Math.min(step, frames.length - 1)]
    if (f.step === 0) return 'Инициализация центроидов'
    return `Итерация ${f.step}, перераспределено точек: ${f.moved}`
  }
  const sweep = state.dbscanSweep
  const s = sweep[Math.min(step, sweep.length - 1)]
  return `eps = ${s.eps.toFixed(2)}, кластеров: ${s.nClusters}, шум: ${s.noiseCount}`
}

/**
 * Стартовый шаг плеера — итоговое состояние, оптимальное по ЛР 1–3:
 * срез дендрограммы на k, последняя итерация k-means, рабочий eps из ЛР.
 */
export function initialStep(state: ClusteringState, tab: AlgoTab, params: AlgoParams): number {
  if (tab === 'hier') {
    return Math.max(0, Math.min(state.records.length - params.hierK, state.hierarchical.merges.length))
  }
  if (tab === 'kmeans') {
    return Math.max(0, state.kmeans.frames.length - 1)
  }
  const idx = state.dbscanSweep.findIndex((s) => Math.abs(s.eps - params.dbscanEps) < 1e-9)
  return idx >= 0 ? idx : Math.max(0, state.dbscanSweep.length - 1)
}
