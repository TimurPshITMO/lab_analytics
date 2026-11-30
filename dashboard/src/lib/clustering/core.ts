// Общие типы и утилиты для алгоритмов кластеризации.

export type Vec3 = [number, number, number]

export interface CityRecord {
  name: string
  work: number
  price: number
  salary: number
}

/** Вектор признаков города в исходном масштабе. */
export const recordToVec = (r: CityRecord): Vec3 => [r.work, r.price, r.salary]

/**
 * Z-нормировка признаков: (x - mean) / std (std по совокупности, как StandardScaler в sklearn).
 * Возвращает центрированные векторы и статистики для обратного пересчёта.
 */
export function standardize(data: Vec3[]): { X: Vec3[]; mean: Vec3; std: Vec3 } {
  const n = data.length
  const mean: Vec3 = [0, 0, 0]
  for (const x of data) {
    mean[0] += x[0] / n
    mean[1] += x[1] / n
    mean[2] += x[2] / n
  }
  const std: Vec3 = [0, 0, 0]
  for (const x of data) {
    for (let j = 0; j < 3; j++) std[j] += (x[j] - mean[j]) ** 2 / n
  }
  for (let j = 0; j < 3; j++) std[j] = Math.sqrt(std[j])
  const X = data.map((x) => [(x[0] - mean[0]) / std[0], (x[1] - mean[1]) / std[1], (x[2] - mean[2]) / std[2]] as Vec3)
  return { X, mean, std }
}

/** Евклидово расстояние. */
export function dist(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  const dz = a[2] - b[2]
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

/** Матрица попарных расстояний (n x n, симметричная). */
export function distanceMatrix(X: Vec3[]): number[][] {
  const n = X.length
  const D: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = dist(X[i], X[j])
      D[i][j] = d
      D[j][i] = d
    }
  }
  return D
}

/**
 * Детерминированный PRNG (mulberry32): чтобы k-means был воспроизводим
 * и не зависел от Math.random.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Перенумерация меток по порядку появления: кластер первой точки получает 1,
 * следующий новый кластер — 2 и т.д. DBSCAN-шум (метка -1) сохраняется.
 */
export function relabel(labels: number[]): number[] {
  const map = new Map<number, number>()
  let next = 1
  return labels.map((l) => {
    if (l === -1) return -1
    if (!map.has(l)) map.set(l, next++)
    return map.get(l)!
  })
}
