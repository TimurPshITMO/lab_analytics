// Единый фасад: пересчёт всех трёх алгоритмов на текущих данных.
// Вызывается из стора при изменении данных или параметров.

import type { CityRecord } from '@/data/cities'
import { recordToVec, standardize, type Vec3 } from './core'
import { hierarchical, type Linkage, type HierarchicalResult } from './hierarchical'
import { kmeans } from './kmeans'
import { dbscan, dbscanEpsSweep, type DbscanResult } from './dbscan'
import {
  calinskiHarabasz,
  daviesBouldin,
  noiseShare,
  silhouetteScore,
  wcss,
} from './metrics'

/** Параметры всех трёх алгоритмов (управляются с UI). */
export interface AlgoParams {
  linkage: Linkage
  hierK: number
  kmeansK: number
  kmeansSeed: number
  dbscanMinSamples: number
  dbscanEps: number
}

export const DEFAULT_PARAMS: AlgoParams = {
  linkage: 'complete',
  hierK: 2,
  kmeansK: 2,
  kmeansSeed: 0,
  dbscanMinSamples: 5,
  dbscanEps: 0.85,
}

export interface AlgorithmMetrics {
  nClusters: number
  silhouette: number | null
  daviesBouldin: number | null
  calinskiHarabasz: number | null
  /** Для DBSCAN — доля шума; для остальных 0. */
  noiseShare: number
  sizes: number[]
}

/** Полный результат пересчёта: всё, что нужно всем экранам. */
export interface ClusteringState {
  /** Города в исходном масштабе. */
  records: CityRecord[]
  /** Стандартизованные векторы. */
  X: Vec3[]
  hierarchical: HierarchicalResult
  kmeans: ReturnType<typeof kmeans>
  dbscan: DbscanResult
  dbscanSweep: ReturnType<typeof dbscanEpsSweep>
  metrics: {
    hier: AlgorithmMetrics
    kmeans: AlgorithmMetrics
    dbscan: AlgorithmMetrics
  }
}

/** Сводка метрик по меткам. */
export function computeMetrics(X: Vec3[], labels: number[]): AlgorithmMetrics {
  const stats = new Map<number, number>()
  for (const l of labels) if (l !== -1) stats.set(l, (stats.get(l) ?? 0) + 1)
  return {
    nClusters: stats.size,
    silhouette: silhouetteScore(X, labels),
    daviesBouldin: daviesBouldin(X, labels),
    calinskiHarabasz: calinskiHarabasz(X, labels),
    noiseShare: noiseShare(labels),
    sizes: [...stats.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v),
  }
}

/** Полный пересчёт всех алгоритмов. Данные малы (n=46), поэтому считаем всё сразу. */
export function computeAll(records: CityRecord[], params: AlgoParams): ClusteringState {
  const { X } = standardize(records.map(recordToVec))
  const hier = hierarchical(X, params.linkage, params.hierK)
  const km = kmeans(X, params.kmeansK, 50, params.kmeansSeed)
  const db = dbscan(X, params.dbscanEps, params.dbscanMinSamples)
  const sweep = dbscanEpsSweep(X, params.dbscanMinSamples, 0.2, 1.5, 26)
  return {
    records,
    X,
    hierarchical: hier,
    kmeans: km,
    dbscan: db,
    dbscanSweep: sweep,
    metrics: {
      hier: computeMetrics(X, hier.labels),
      kmeans: computeMetrics(X, km.labels),
      dbscan: computeMetrics(X, db.labels),
    },
  }
}

/** Метрики для каждого k иерархического разбиения (для графика «метрики vs k»). */
export function hierMetricsByK(state: ClusteringState): { k: number; silhouette: number | null; daviesBouldin: number | null; calinskiHarabasz: number | null; wcss: number }[] {
  return state.hierarchical.labelsByK
    .filter((e) => e.k >= 1)
    .map((e) => ({
      k: e.k,
      silhouette: silhouetteScore(state.X, e.labels),
      daviesBouldin: daviesBouldin(state.X, e.labels),
      calinskiHarabasz: calinskiHarabasz(state.X, e.labels),
      wcss: wcss(state.X, e.labels),
    }))
}

/** Метрики для каждого шага k-means (для графика «метрики vs итерация»). */
export function kmeansMetricsByFrame(state: ClusteringState): { step: number; silhouette: number | null; wcss: number; moved: number }[] {
  return state.kmeans.frames.map((f) => ({
    step: f.step,
    silhouette: f.step === 0 ? null : silhouetteScore(state.X, f.labels),
    wcss: f.wcss,
    moved: f.moved,
  }))
}

/** Метрики для каждого eps из сетки DBSCAN (для графика «метрики vs eps»). */
export function dbscanMetricsByEps(state: ClusteringState): { eps: number; nClusters: number; noiseShare: number; silhouette: number | null }[] {
  return state.dbscanSweep.map((s) => ({
    eps: s.eps,
    nClusters: s.nClusters,
    noiseShare: s.noiseCount / state.records.length,
    silhouette: s.nClusters >= 2 ? silhouetteScore(state.X, s.labels) : null,
  }))
}
