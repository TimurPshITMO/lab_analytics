// Иерархический агломеративный кластерный анализ (bottom-up).
// Реализованы связи: single, complete, average, ward. Шаги слияний записываются
// для анимации и построения дендрограммы. Формулы соответствуют scipy.cluster.hierarchy.linkage.

import { dist, relabel, type Vec3 } from './core'

export type Linkage = 'single' | 'complete' | 'average' | 'ward'

/** Один шаг слияния двух кластеров. */
export interface MergeStep {
  /** Номер шага (0-based). */
  step: number
  /** Слившиеся активные кластеры (индексы в nodes). */
  a: number
  b: number
  /** Расстояние между кластерами на момент слияния (высота в дендрограмме). */
  distance: number
  /** Размер нового кластера. */
  size: number
  /** Метки точек после этого слияния (по порядку появления, начиная с 1). */
  labels: number[]
  /** Число кластеров после слияния. */
  nClusters: number
}

/** Узел дендрограммы: лист (точка) или внутренний узел (слияние). */
export interface DendroNode {
  id: number
  /** Для листа — индекс точки; для внутреннего — null. */
  pointIndex: number | null
  left: number | null
  right: number | null
  height: number
  size: number
}

export interface HierarchicalResult {
  /** Метки при срезе на k кластеров (по порядку появления, начиная с 1). */
  labels: number[]
  /** Все шаги слияний: n-1 записей. */
  merges: MergeStep[]
  /** Корень дендрограммы. */
  root: DendroNode
  /** Все узлы дендрограммы по id. */
  nodes: DendroNode[]
  /** Метки при каждом числе кластеров k (для графика метрик vs k). */
  labelsByK: { k: number; labels: number[] }[]
  /** cophenetic-корреляция (оценка качества дендрограммы). */
  copheneticCorr: number
}

/**
 * Расстояние между кластерами по выбранной связи.
 * ward — Минимизация прироста внутрикластерной дисперсии (Ward 1963),
 * как в scipy 'ward' ( Евклидово расстояние).
 */
function clusterDistance(X: Vec3[], a: number[], b: number[], linkage: Linkage): number {
  if (linkage === 'single') {
    let best = Infinity
    for (const i of a) for (const j of b) best = Math.min(best, dist(X[i], X[j]))
    return best
  }
  if (linkage === 'complete') {
    let worst = 0
    for (const i of a) for (const j of b) worst = Math.max(worst, dist(X[i], X[j]))
    return worst
  }
  if (linkage === 'average') {
    let s = 0
    for (const i of a) for (const j of b) s += dist(X[i], X[j])
    return s / (a.length * b.length)
  }
  // ward: прирост дисперсии при слиянии (Lance-Williams для евклидова расстояния)
  const centroid = (idx: number[]): Vec3 => {
    const c: Vec3 = [0, 0, 0]
    for (const i of idx) {
      c[0] += X[i][0] / idx.length
      c[1] += X[i][1] / idx.length
      c[2] += X[i][2] / idx.length
    }
    return c
  }
  const ca = centroid(a)
  const cb = centroid(b)
  const na = a.length
  const nb = b.length
  return Math.sqrt((2 * na * nb) / (na + nb) * dist(ca, cb) ** 2)
}

/**
 * Агломеративная кластеризация. Высота для ward — корень из прироста дисперсии,
 * что соответствует масштабу scipy (heights растут от 0).
 */
export function hierarchical(X: Vec3[], linkage: Linkage = 'complete', cutK?: number): HierarchicalResult {
  const n = X.length
  const active = new Set<number>(Array.from({ length: n }, (_, i) => i))
  const nodes: DendroNode[] = Array.from({ length: n }, (_, i) => ({
    id: i,
    pointIndex: i,
    left: null,
    right: null,
    height: 0,
    size: 1,
  }))
  const merges: MergeStep[] = []

  const labelsAt = (activeSet: Set<number>, memberOf: Map<number, number[]>): number[] => {
    const labels = new Array<number>(n).fill(0)
    const ordered = [...activeSet].sort((a, b) => {
      const fa = memberOf.get(a)![0]
      const fb = memberOf.get(b)![0]
      return fa - fb
    })
    ordered.forEach((cid, idx) => {
      for (const i of memberOf.get(cid)!) labels[i] = idx + 1
    })
    return labels
  }

  // memberOf[cid] -> список точек кластера
  const memberOf = new Map<number, number[]>()
  for (let i = 0; i < n; i++) memberOf.set(i, [i])

  const labelsByK: { k: number; labels: number[] }[] = [{ k: n, labels: Array.from({ length: n }, (_, i) => i + 1) }]

  let nextId = n
  for (let step = 0; step < n - 1; step++) {
    // Ищем ближайшую пару активных кластеров.
    let bestA = -1
    let bestB = -1
    let bestD = Infinity
    const act = [...active]
    for (let ai = 0; ai < act.length; ai++) {
      for (let bi = ai + 1; bi < act.length; bi++) {
        const d = clusterDistance(X, memberOf.get(act[ai])!, memberOf.get(act[bi])!, linkage)
        if (d < bestD) {
          bestD = d
          bestA = act[ai]
          bestB = act[bi]
        }
      }
    }
    // Слияние.
    const merged = [...memberOf.get(bestA)!, ...memberOf.get(bestB)!]
    active.delete(bestA)
    active.delete(bestB)
    active.add(nextId)
    memberOf.set(nextId, merged)
    memberOf.delete(bestA)
    memberOf.delete(bestB)

    const node: DendroNode = {
      id: nextId,
      pointIndex: null,
      left: bestA,
      right: bestB,
      height: bestD,
      size: merged.length,
    }
    nodes.push(node)

    const labels = labelsAt(active, memberOf)
    merges.push({
      step,
      a: bestA,
      b: bestB,
      distance: bestD,
      size: merged.length,
      labels: [...labels],
      nClusters: active.size,
    })
    labelsByK.push({ k: active.size, labels: [...labels] })
    nextId++
  }

  const rootId = nextId - 1
  const root = nodes[rootId]
  const cutLabels = cutK ? labelsByK.find((e) => e.k === cutK)?.labels ?? labelsByK[labelsByK.length - 1].labels : labelsByK[labelsByK.length - 1].labels

  return {
    labels: relabel(cutLabels),
    merges,
    root,
    nodes,
    labelsByK,
    copheneticCorr: cophenetic(X, merges, n),
  }
}

/**
 * Cophenetic-корреляция: корреляция Пирсона между исходными попарными
 * расстояниями и высотами, на которых пары впервые объединились.
 * Оценивает, насколько дендрограмма сохраняет исходные расстояния.
 */
function cophenetic(X: Vec3[], merges: MergeStep[], n: number): number {
  // Для каждой пары точек — высота их первого общего предка.
  const pairHeight = new Map<string, number>()
  const members = new Map<number, number[]>()
  for (let i = 0; i < n; i++) members.set(i, [i])
  let nextId = n
  for (const m of merges) {
    const merged = [...members.get(m.a)!, ...members.get(m.b)!]
    for (const i of merged) {
      for (const j of merged) {
        if (i < j) {
          const key = `${i},${j}`
          if (!pairHeight.has(key)) pairHeight.set(key, m.distance)
        }
      }
    }
    members.set(nextId, merged)
    members.delete(m.a)
    members.delete(m.b)
    nextId++
  }
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      xs.push(dist(X[i], X[j]))
      ys.push(pairHeight.get(`${i},${j}`) ?? 0)
    }
  }
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length
  const my = ys.reduce((s, v) => s + v, 0) / ys.length
  let cov = 0
  let vx = 0
  let vy = 0
  for (let i = 0; i < xs.length; i++) {
    cov += (xs[i] - mx) * (ys[i] - my)
    vx += (xs[i] - mx) ** 2
    vy += (ys[i] - my) ** 2
  }
  return cov / Math.sqrt(vx * vy)
}
