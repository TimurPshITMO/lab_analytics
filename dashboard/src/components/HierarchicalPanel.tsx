// Вкладка «Иерархический»: 3D-сцена и дендрограмма рядом, плеер слияний
// (шаг плеера задаёт число кластеров), метод связи в параметрах.

import { useMemo } from 'react'
import Card from '@/components/Card'
import Player from '@/components/Player'
import Scene3D from '@/components/Scene3D'
import Dendrogram from '@/components/Dendrogram'
import KpiBar, { type KpiItem } from '@/components/KpiBar'
import ClusterChips, { sizesOf } from '@/components/ClusterChips'
import EChart from '@/components/EChart'
import { frameCaption, frameFor } from '@/lib/frames'
import { hierMetricsByK } from '@/lib/clustering'
import { useDashboard } from '@/store/dashboard'
import { metricsLineOption, sizesBarOption } from '@/components/charts'
import type { Linkage } from '@/lib/clustering/hierarchical'

const LINKAGES: { id: Linkage; label: string }[] = [
  { id: 'complete', label: 'Complete — максимальное расстояние' },
  { id: 'single', label: 'Single — минимальное расстояние' },
  { id: 'average', label: 'Average — среднее расстояние' },
  { id: 'ward', label: 'Ward — прирост дисперсии' },
]

export default function HierarchicalPanel() {
  const { state, params, setParams, selectedClusters, toggleCluster, playerStep } = useDashboard()
  const frame = frameFor(state, 'hier', playerStep)
  const kMetrics = useMemo(() => hierMetricsByK(state), [state])
  const sizes = useMemo(() => sizesOf(frame.labels), [frame.labels])

  const kpi: KpiItem[] = [
    { label: 'Объектов', value: String(state.records.length) },
    { label: 'Кластеров', value: String(frame.nClusters) },
    { label: 'Silhouette', value: state.metrics.hier.silhouette?.toFixed(3) ?? '—' },
    { label: 'Davies-Bouldin', value: state.metrics.hier.daviesBouldin?.toFixed(3) ?? '—' },
    { label: 'Calinski-Harabasz', value: state.metrics.hier.calinskiHarabasz?.toFixed(1) ?? '—' },
  ]

  const points = useMemo(
    () =>
      state.records.map((r, i) => ({
        pos: state.X[i],
        name: r.name,
        label: frame.labels[i],
        raw: [r.work, r.price, r.salary] as [number, number, number],
      })),
    [state.records, state.X, frame.labels],
  )

  const merge = playerStep > 0 ? state.hierarchical.merges[playerStep - 1] : null
  const mergeNodes = merge ? { a: merge.a, b: merge.b } : null

  return (
    <div className="flex flex-col gap-4">
      <KpiBar items={kpi} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <h2 className="mb-2 text-[15px] font-semibold text-slate-900">
            Города — {frameCaption(state, 'hier', playerStep)}
          </h2>
          <div className="h-[440px]">
            <Scene3D points={points} selectedClusters={selectedClusters} onSelectCluster={toggleCluster} />
          </div>
          <div className="mt-3">
            <ClusterChips sizes={sizes} />
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <h2 className="mb-2 text-[15px] font-semibold text-slate-900">Дендрограмма</h2>
          <select
            value={params.linkage}
            onChange={(e) => setParams({ linkage: e.target.value as Linkage })}
            className="mb-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none"
          >
            {LINKAGES.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <div className="h-[400px]">
            <Dendrogram
              nodes={state.hierarchical.nodes}
              root={state.hierarchical.root}
              labels={frame.labels}
              names={state.records.map((r) => r.name)}
              step={playerStep}
              mergeNodes={mergeNodes}
            />
          </div>
        </Card>
      </div>

      <Player
        steps={frame.steps}
        caption={(s) => frameCaption(state, 'hier', s)}
        onStepChange={(s) => {
          const m = s > 0 ? state.hierarchical.merges[s - 1] : null
          if (m) setParams({ hierK: m.nClusters })
        }}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-2 text-[15px] font-semibold text-slate-900">Метрики качества в зависимости от k</h2>
          <EChart
            className="h-[260px]"
            option={metricsLineOption({
              x: kMetrics.map((m) => m.k),
              markerX: params.hierK,
              series: [
                { name: 'Silhouette', color: '#2563eb', values: kMetrics.map((m) => m.silhouette) },
                { name: 'Davies-Bouldin', color: '#ea580c', values: kMetrics.map((m) => m.daviesBouldin) },
                { name: 'CH / 10', color: '#16a34a', values: kMetrics.map((m) => (m.calinskiHarabasz ? m.calinskiHarabasz / 10 : null)) },
                { name: 'WCSS / 10', color: '#9333ea', values: kMetrics.map((m) => m.wcss / 10) },
              ],
            })}
          />
        </Card>
        <Card>
          <EChart className="h-[260px]" option={sizesBarOption({ items: sizes })} />
        </Card>
      </div>
    </div>
  )
}
