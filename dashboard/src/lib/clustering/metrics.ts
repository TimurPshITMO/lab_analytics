// Метрики качества кластеризации: Silhouette, Davies-Bouldin, Calinski-Harabasz, WCSS.
// Формулы повторяют определения sklearn (silhouette_score, davies_bouldin_score,
// calinski_harabasz_score) на евклидовых расстояниях.

import { dist, type Vec3 } from './core'

/** Сводка по одному кластеру: центроид, размеры, средние внутрикластерные расстояния. */
export interface ClusterStats {
  label: number
  size: number
  centroid: Vec3
  /** a_i — среднее расстояние точки до остальных точек своего кластера. */
  meanIntra: number[]
}

/** Считает центроиды и средние внутрикластерные расстояния a_i. */
export function clusterStats(X: Vec3[], labels: number[], excludeNoise = true): Map<number, ClusterStats> {
  const groups = new Map<number, number[]>()
  for (let i = 0; i < X.length; i++) {
    const l = labels[i]
    if (excludeNoise && l === -1) continue
    if (!groups.has(l)) groups.set(l, [])
    groups.get(l)!.push(i)
  }
  const stats = new Map<number, ClusterStats>()
  for (const [label, idx] of groups) {
    const centroid: Vec3 = [0, 0, 0]
    for (const i of idx) {
      centroid[0] += X[i][0] / idx.length
      centroid[1] += X[i][1] / idx.length
      centroid[2] += X[i][2] / idx.length
    }
    const meanIntra = idx.map((i) => {
      if (idx.length === 1) return 0
      let s = 0
      for (const j of idx) s += dist(X[i], X[j])
      return s / (idx.length - 1)
    })
    stats.set(label, { label, size: idx.length, centroid, meanIntra })
  }
  return stats
}

/**
 * Silhouette Score: среднее по всем объектам (включая шум, как в sklearn, где
 * для шумовых точек метка учитывается как есть; здесь шум исключаем, как
 * при вычислении на «kept» городах в ЛР 3). Требует >= 2 кластеров.
 */
export function silhouetteScore(X: Vec3[], labels: number[]): number | null {
  const stats = clusterStats(X, labels)
  if (stats.size < 2) return null
  const keys = [...stats.keys()]
  let total = 0
  let count = 0
  for (let i = 0; i < X.length; i++) {
    const l = labels[i]
    if (l === -1) continue
    const own = stats.get(l)!
    if (own.size === 1) {
      total += 0 // silhouette = 0 для одиночного кластера
      count++
      continue
    }
    const a = own.meanIntra[indexInGroup(labels, i)]
    let b = Infinity
    for (const k of keys) {
      if (k === l) continue
      const other = stats.get(k)!
      let s = 0
      for (let j = 0; j < X.length; j++) {
        if (labels[j] !== k) continue
        s += dist(X[i], X[j])
      }
      b = Math.min(b, s / other.size)
    }
    total += (b - a) / Math.max(a, b)
    count++
  }
  return count > 0 ? total / count : null
}

/** Позиция точки i внутри своей группы (для meanIntra). */
function indexInGroup(labels: number[], i: number): number {
  let pos = 0
  for (let j = 0; j < i; j++) if (labels[j] === labels[i]) pos++
  return pos
}

/**
 * Davies-Bouldin Index: среднее по кластерам max(S_i + S_j)/d(c_i, c_j),
 * где S_i — среднее расстояние точек кластера до его центроида. Меньше — лучше.
 */
export function daviesBouldin(X: Vec3[], labels: number[]): number | null {
  const stats = clusterStats(X, labels)
  if (stats.size < 2) return null
  const keys = [...stats.keys()]
  const scatter = new Map<number, number>()
  for (const k of keys) {
    const s = stats.get(k)!
    let sum = 0
    for (let i = 0; i < X.length; i++) {
      if (labels[i] !== k) continue
      sum += dist(X[i], s.centroid)
    }
    scatter.set(k, sum / s.size)
  }
  let total = 0
  for (const i of keys) {
    let maxRatio = 0
    for (const j of keys) {
      if (i === j) continue
      const ratio = (scatter.get(i)! + scatter.get(j)!) / dist(stats.get(i)!.centroid, stats.get(j)!.centroid)
      maxRatio = Math.max(maxRatio, ratio)
    }
    total += maxRatio
  }
  return total / keys.length
}

/**
 * Calinski-Harabasz Index: [B(k)/(k-1)] / [W(k)/(n-k)], где B — межкластерная,
 * W — внутрикластерная суммы квадратов. Больше — лучше.
 */
export function calinskiHarabasz(X: Vec3[], labels: number[]): number | null {
  const stats = clusterStats(X, labels)
  if (stats.size < 2) return null
  const n = X.length
  const k = stats.size
  const global: Vec3 = [0, 0, 0]
  for (const x of X) {
    global[0] += x[0] / n
    global[1] += x[1] / n
    global[2] += x[2] / n
  }
  let w = 0
  let b = 0
  for (const [label, s] of stats) {
    for (let i = 0; i < n; i++) {
      if (labels[i] !== label) continue
      w += dist(X[i], s.centroid) ** 2
    }
    b += s.size * dist(s.centroid, global) ** 2
  }
  return (b / (k - 1)) / (w / (n - k))
}

/** WCSS: сумма квадратов расстояний до центроида своего кластера (для метода локтя). */
export function wcss(X: Vec3[], labels: number[]): number {
  const stats = clusterStats(X, labels)
  let total = 0
  for (let i = 0; i < X.length; i++) {
    const l = labels[i]
    if (l === -1) continue
    total += dist(X[i], stats.get(l)!.centroid) ** 2
  }
  return total
}

/** Доля шумовых точек (для DBSCAN). */
export function noiseShare(labels: number[]): number {
  const noise = labels.filter((l) => l === -1).length
  return labels.length > 0 ? noise / labels.length : 0
}
