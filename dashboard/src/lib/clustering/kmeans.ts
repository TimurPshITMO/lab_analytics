// k-means: k-means++ инициализация + итерации Ллойда, с пошаговыми снапшотами
// для анимации. Логика повторяет sklearn.cluster.KMeans (n_init, random_state).

import { dist, mulberry32, relabel, type Vec3 } from './core'

/** Один кадр итерации k-means: назначение меток и позиции центроидов. */
export interface KMeansFrame {
  /** Итерация (0 — после инициализации, 1..T — после каждой итерации). */
  step: number
  labels: number[]
  centroids: Vec3[]
  /** Сумма квадратов расстояний до центроидов на этом шаге. */
  wcss: number
  /** Число точек, сменивших кластер на этой итерации. */
  moved: number
}

export interface KMeansResult {
  /** Финальные метки (перенумерованы по порядку появления, начиная с 1). */
  labels: number[]
  centroids: Vec3[]
  frames: KMeansFrame[]
  iterations: number
  converged: boolean
  inertia: number
  /** Метки всех n_init запусков и их inertia — для анализа устойчивости. */
  attempts: { inertia: number; labels: number[] }[]
}

/** k-means++: первый центр случайно, остальные пропорционально квадрату расстояния. */
function kmeansPlusPlus(X: Vec3[], k: number, rnd: () => number): Vec3[] {
  const n = X.length
  const centroids: Vec3[] = []
  const first = Math.floor(rnd() * n)
  centroids.push([...X[first]] as Vec3)
  const d2 = new Array<number>(n).fill(0)
  for (let c = 1; c < k; c++) {
    let total = 0
    for (let i = 0; i < n; i++) {
      let best = Infinity
      for (const cent of centroids) best = Math.min(best, dist(X[i], cent) ** 2)
      d2[i] = best
      total += best
    }
    if (total === 0) {
      centroids.push([...X[Math.floor(rnd() * n)]] as Vec3)
      continue
    }
    let target = rnd() * total
    let idx = 0
    while (idx < n - 1 && (target -= d2[idx]) > 0) idx++
    centroids.push([...X[idx]] as Vec3)
  }
  return centroids
}

/** Один запуск k-means с записью кадров. */
function runOnce(X: Vec3[], k: number, seed: number, maxIter = 300): { labels: number[]; centroids: Vec3[]; frames: KMeansFrame[]; inertia: number; iterations: number; converged: boolean } {
  const rnd = mulberry32(seed)
  const n = X.length
  let centroids = kmeansPlusPlus(X, k, rnd)

  const frames: KMeansFrame[] = []
  const snapshot = (labels: number[], moved: number, step: number): KMeansFrame => {
    const wcss = labels.reduce((s, l, i) => s + (l >= 0 ? dist(X[i], centroids[l]) ** 2 : 0), 0)
    return { step, labels: [...labels], centroids: centroids.map((c) => [...c] as Vec3), wcss, moved }
  }

  const labels = new Array<number>(n).fill(-1)
  frames.push(snapshot(labels, n, 0)) // кадр 0: исходные центроиды, меток ещё нет

  let inertia = 0
  let iterations = 0
  let converged = false
  for (let iter = 1; iter <= maxIter; iter++) {
    // Шаг назначения.
    const newLabels = new Array<number>(n).fill(-1)
    for (let i = 0; i < n; i++) {
      let best = Infinity
      for (let c = 0; c < k; c++) {
        const d = dist(X[i], centroids[c])
        if (d < best) {
          best = d
          newLabels[i] = c
        }
      }
    }
    const moved = labels.reduce((s, l, i) => s + (l !== newLabels[i] ? 1 : 0), 0)
    labels.splice(0, n, ...newLabels)
    iterations = iter

    // Шаг обновления центроидов.
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0] as [number, number, number, number])
    for (let i = 0; i < n; i++) {
      const s = sums[labels[i]]
      s[0] += X[i][0]
      s[1] += X[i][1]
      s[2] += X[i][2]
      s[3] += 1
    }
    centroids = sums.map((s, c) => (s[3] > 0 ? ([s[0] / s[3], s[1] / s[3], s[2] / s[3]] as Vec3) : centroids[c]))
    inertia = labels.reduce((s, l, i) => s + dist(X[i], centroids[l]) ** 2, 0)
    frames.push(snapshot(labels, moved, iter))
    if (moved === 0) {
      converged = true
      break
    }
  }
  return { labels, centroids, frames, inertia, iterations, converged }
}

/**
 * k-means с n_init запусками: выбирается запуск с минимальным inertia
 * (как в sklearn KMeans(n_init=..., random_state=...)). seed управляет
 * всеми запусками: seed, seed+1, ...
 */
export function kmeans(X: Vec3[], k: number, nInit = 50, seed = 0, maxIter = 300): KMeansResult {
  const attempts: { inertia: number; labels: number[] }[] = []
  let best: { labels: number[]; centroids: Vec3[]; frames: KMeansFrame[]; inertia: number; iterations: number; converged: boolean } | null = null
  for (let a = 0; a < nInit; a++) {
    const run = runOnce(X, k, seed + a, maxIter)
    attempts.push({ inertia: run.inertia, labels: relabel(run.labels) })
    if (!best || run.inertia < best.inertia) best = run
  }
  const labels = relabel(best!.labels)
  return {
    labels,
    centroids: best!.centroids,
    frames: best!.frames,
    iterations: best!.iterations,
    converged: best!.converged,
    inertia: best!.inertia,
    attempts,
  }
}

/** Отдельный запуск k-means без выбора лучшего — для демонстрации сходимости. */
export function kmeansSingle(X: Vec3[], k: number, seed = 0, maxIter = 300) {
  const run = runOnce(X, k, seed, maxIter)
  return { ...run, labels: relabel(run.labels) }
}
