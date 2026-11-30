/** Сверка JS-реализаций алгоритмов с эталоном sklearn (verify_sklearn.py). */

import { readFileSync } from 'node:fs'
import { CITIES } from '../src/data/cities'
import { recordToVec, standardize } from '../src/lib/clustering/core'
import { hierarchical } from '../src/lib/clustering/hierarchical'
import { kmeans } from '../src/lib/clustering/kmeans'
import { dbscan } from '../src/lib/clustering/dbscan'
import { computeMetrics } from '../src/lib/clustering'

const ref = JSON.parse(readFileSync(new URL('./sklearn_ref.json', import.meta.url), 'utf-8'))

const { X } = standardize(CITIES.map(recordToVec))

let failures = 0
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
  if (!ok) failures++
}

const sameLabels = (a: number[], b: number[]) => a.every((v, i) => v === b[i])

/** Сравнение разбиений инвариантно к нумерации кластеров (шум остаётся шумом). */
const samePartition = (a: number[], b: number[]) => {
  const map = new Map<number, number>()
  for (let i = 0; i < a.length; i++) {
    if (a[i] === -1 || b[i] === -1) {
      if (a[i] !== b[i]) return false
      continue
    }
    if (!map.has(a[i])) map.set(a[i], b[i])
    else if (map.get(a[i]) !== b[i]) return false
  }
  return true
}

// Иерархический, k=2 и k=4 (нумерация кластеров условна — сравниваем разбиения)
const hier = hierarchical(X, 'complete')
const hier2 = hier.labelsByK.find((e) => e.k === 2)!.labels
const hier4 = hier.labelsByK.find((e) => e.k === 4)!.labels
check('hier k=2 partition', samePartition(hier2, ref.hier_k2.labels))
check('hier k=4 partition', samePartition(hier4, ref.hier_k4.labels))
const h2 = computeMetrics(X, hier2)
check('hier k=2 metrics', Math.abs(h2.silhouette! - ref.hier_k2.metrics.silhouette) < 1e-3, `sil=${h2.silhouette}`)
const mergeHeights = hier.merges.map((m) => Math.round(m.distance * 10000) / 10000)
check('hier merge heights', JSON.stringify(mergeHeights) === JSON.stringify(ref.hier_merge_heights))

// k-means
const km = kmeans(X, 2, 50, 0)
const kmOk = sameLabels(km.labels, ref.kmeans_k2.labels)
const kmMetrics = computeMetrics(X, km.labels)
check(
  'kmeans k=2 labels/metrics',
  kmOk || (Math.abs(kmMetrics.silhouette! - ref.kmeans_k2.metrics.silhouette) < 1e-3 && Math.abs(km.inertia - ref.kmeans_k2.inertia) < 1e-2),
  kmOk ? 'labels equal' : `sil=${kmMetrics.silhouette}, inertia=${km.inertia.toFixed(3)} vs ${ref.kmeans_k2.inertia}`,
)

// DBSCAN
const db = dbscan(X, 0.85, 5)
check('dbscan partition', samePartition(db.labels, ref.dbscan.labels))
const dbMetrics = computeMetrics(X, db.labels)
check('dbscan metrics', Math.abs(dbMetrics.silhouette! - ref.dbscan.metrics.silhouette) < 1e-3, `sil=${dbMetrics.silhouette}`)
check('dbscan noise count', db.labels.filter((l) => l === -1).length === ref.dbscan.noise)

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
