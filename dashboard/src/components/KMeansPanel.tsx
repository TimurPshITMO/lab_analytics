// Вкладка «k-means»: 3D-сцена с движением центроидов, плеер итераций,
// параметры (k, seed), метрики качества по итерациям.

import { useMemo } from 'react'
import Card from '@/components/Card'
import Player from '@/components/Player'
import Scene3D from '@/components/Scene3D'
import KpiBar, { type KpiItem } from '@/components/KpiBar'
import ClusterChips, { sizesOf } from '@/components/ClusterChips'
import EChart from '@/components/EChart'
import { frameCaption, frameFor } from '@/lib/frames'
import { kmeansMetricsByFrame } from '@/lib/clustering'
import { useDashboard } from '@/store/dashboard'
import { metricsLineOption, sizesBarOption } from '@/components/charts'

export default function KMeansPanel() {
  const { state, params, setParams, selectedClusters, toggleCluster, playerStep } = useDashboard()
  const frame = frameFor(state, 'kmeans', playerStep)
  const frameMetrics = useMemo(() => kmeansMetricsByFrame(state), [state])
  const sizes = useMemo(() => sizesOf(frame.labels), [frame.labels])

  const kpi: KpiItem[] = [
    { label: 'Объектов', value: String(state.records.length) },
    { label: 'Кластеров', value: String(frame.nClusters) },
    { label: 'Silhouette', value: state.metrics.kmeans.silhouette?.toFixed(3) ?? '—' },
    { label: 'Davies-Bouldin', value: state.metrics.kmeans.daviesBouldin?.toFixed(3) ?? '—' },
    { label: 'Calinski-Harabasz', value: state.metrics.kmeans.calinskiHarabasz?.toFixed(1) ?? '—' },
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

  return (
    <div className="flex flex-col gap-4">
      <KpiBar items={kpi} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <h2 className="mb-2 text-[15px] font-semibold text-slate-900">
            Города и центроиды — {frameCaption(state, 'kmeans', playerStep)}
          </h2>
          <div className="h-[440px]">
            <Scene3D points={points} centroids={frame.centroids} selectedClusters={selectedClusters} onSelectCluster={toggleCluster} />
          </div>
          <div className="mt-3">
            <ClusterChips sizes={sizes} />
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-[15px] font-semibold text-slate-900">Параметры</h2>
          <label className="mb-1 block text-sm text-slate-500">
            Число кластеров k = <span className="font-semibold text-slate-900">{params.kmeansK}</span>
          </label>
          <input
            type="range"
            min={2}
            max={8}
            value={params.kmeansK}
            onChange={(e) => setParams({ kmeansK: Number(e.target.value) })}
            className="mb-4 w-full accent-blue-600"
          />
          <label className="mb-1 block text-sm text-slate-500">
            Seed = <span className="font-semibold text-slate-900">{params.kmeansSeed}</span>
          </label>
          <input
            type="range"
            min={0}
            max={50}
            value={params.kmeansSeed}
            onChange={(e) => setParams({ kmeansSeed: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
          <p className="mt-4 text-sm text-slate-600">Ромбы с тёмным каркасом — центроиды.</p>
        </Card>
      </div>

      <Player steps={frame.steps} caption={(s) => frameCaption(state, 'kmeans', s)} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-2 text-[15px] font-semibold text-slate-900">Метрики качества по итерациям</h2>
          <EChart
            className="h-[260px]"
            option={metricsLineOption({
              x: frameMetrics.map((m) => m.step),
              markerX: Math.min(playerStep, frameMetrics.length - 1),
              series: [
                { name: 'Silhouette', color: '#2563eb', values: frameMetrics.map((m) => m.silhouette) },
                { name: 'WCSS / 10', color: '#ea580c', values: frameMetrics.map((m) => m.wcss / 10) },
                { name: 'Перераспределено', color: '#94a3b8', values: frameMetrics.map((m) => m.moved) },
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
