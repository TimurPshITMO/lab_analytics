// DBSCAN: расширение регионов (Ester et al., 1996), как в sklearn.cluster.DBSCAN.
// Дополнительно возвращает последовательность состояний для анимации роста
// кластеров при увеличении eps.

import { dist, relabel, type Vec3 } from './core'

export interface DbscanParams {
  eps: number
  minSamples: number
}

export interface DbscanResult {
  labels: number[]
  /** Число соседей каждой точки в радиусе eps (включая саму точку). */
  neighborCounts: number[]
  /** dist до min_samples-го соседа (k-dist, отсортировано по возрастанию — для графика). */
  kdist: number[]
  /** Основные точки (core points). */
  coreMask: boolean[]
  /** Число кластеров без учёта шума. */
  nClusters: number
  /** Доля шумовых точек. */
  noiseShare: number
}

/** Основной DBSCAN: возвращает метки (шум = -1) и служебные данные. */
export function dbscan(X: Vec3[], eps: number, minSamples: number): DbscanResult {
  const n = X.length
  const labels = new Array<number>(n).fill(-1)
  const visited = new Array<boolean>(n).fill(false)
  const neighborCounts = new Array<number>(n).fill(1) // сама точка включена, как в sklearn
  const neighbors: number[][] = Array.from({ length: n }, () => [])
  const coreMask = new Array<boolean>(n).fill(false)

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue
      if (dist(X[i], X[j]) <= eps) {
        neighbors[i].push(j)
        neighborCounts[i]++
      }
    }
    coreMask[i] = neighborCounts[i] >= minSamples
  }

  const expand = (seed: number, clusterId: number) => {
    labels[seed] = clusterId
    visited[seed] = true
    const queue = [seed]
    for (let qi = 0; qi < queue.length; qi++) {
      const i = queue[qi]
      if (!coreMask[i]) continue // граничная точка не расширяет кластер
      for (const j of neighbors[i]) {
        if (labels[j] === -1) {
          labels[j] = clusterId
          visited[j] = true
          queue.push(j)
        }
      }
    }
  }

  let clusterId = 0
  for (let i = 0; i < n; i++) {
    // Точки, уже имеющие метку (поглощённые чужим кластером), пропускаем.
    if (labels[i] !== -1) {
      visited[i] = true
      continue
    }
    if (visited[i]) continue
    visited[i] = true
    if (!coreMask[i]) continue // шум (пока; может быть поглощён как граничная точка)
    clusterId++
    expand(i, clusterId)
  }

  // k-dist: расстояние до (minSamples)-го ближайшего соседа (включая себя, как в ЛР 3).
  const kdist = X.map((p) => {
    const ds = X.map((q) => dist(p, q)).sort((a, b) => a - b)
    return ds[Math.min(minSamples - 1, ds.length - 1)]
  })

  const nClusters = clusterId
  const noise = labels.filter((l) => l === -1).length
  return {
    labels: relabel(labels),
    neighborCounts,
    kdist,
    coreMask,
    nClusters,
    noiseShare: n > 0 ? noise / n : 0,
  }
}

/** Состояние для анимации: метки при конкретном eps и число кластеров. */
export interface DbscanEpsState {
  eps: number
  labels: number[]
  nClusters: number
  noiseCount: number
}

/**
 * Сетка состояний по eps: от epsMin до epsMax равномерно по сетке + сам eps.
 * Используется для анимации «роста» кластеров и графика метрик по eps.
 */
export function dbscanEpsSweep(X: Vec3[], minSamples: number, epsMin: number, epsMax: number, steps = 27): DbscanEpsState[] {
  const states: DbscanEpsState[] = []
  for (let s = 0; s <= steps; s++) {
    const eps = epsMin + ((epsMax - epsMin) * s) / steps
    const res = dbscan(X, eps, minSamples)
    states.push({
      eps: Math.round(eps * 1000) / 1000,
      labels: res.labels,
      nClusters: res.nClusters,
      noiseCount: res.labels.filter((l) => l === -1).length,
    })
  }
  return states
}
