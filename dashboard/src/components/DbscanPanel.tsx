// Вкладка «DBSCAN»: 3D-сцена, параметр min_samples, график k-расстояний
// (eps задаётся шагом плеера), метрики качества в зависимости от eps.

import { useMemo } from 'react'
import Card from '@/components/Card'
import Player from '@/components/Player'
import Scene3D from '@/components/Scene3D'
import KpiBar, { type KpiItem } from '@/components/KpiBar'
import ClusterChips, { sizesOf } from '@/components/ClusterChips'
import EChart from '@/components/EChart'
import { frameCaption, frameFor } from '@/lib/frames'
import { dbscanMetricsByEps } from '@/lib/clustering'
import { useDashboard } from '@/store/dashboard'
import { metricsLineOption, sizesBarOption } from '@/components/charts'

export default function DbscanPanel() {
  const { state, params, setParams, selectedClusters, toggleCluster, playerStep } = useDashboard()
  const frame = frameFor(state, 'dbscan', playerStep)
  const epsMetrics = useMemo(() => dbscanMetricsByEps(state), [state])
  const sizes = useMemo(() => sizesOf(frame.labels), [frame.labels])
  const kdistSorted = useMemo(() => [...state.dbscan.kdist].sort((a, b) => a - b), [state.dbscan.kdist])

  const kpi: KpiItem[] = [
    { label: 'Объектов', value: String(state.records.length) },
    { label: 'Кластеров', value: String(frame.nClusters) },
    { label: 'Silhouette', value: state.metrics.dbscan.silhouette?.toFixed(3) ?? '—' },
    { label: 'Davies-Bouldin', value: state.metrics.dbscan.daviesBouldin?.toFixed(3) ?? '—' },
    { label: 'Шум', value: `${(state.metrics.dbscan.noiseShare * 100).toFixed(1)}%` },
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

  // Слайдер плеера двигает eps по сетке.
  const onStepChange = (s: number) => {
    const eps = state.dbscanSweep[Math.min(s, state.dbscanSweep.length - 1)]?.eps
    if (eps != null) setParams({ dbscanEps: eps })
  }

  return (
    <div className="flex flex-col gap-4">
      <KpiBar items={kpi} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <h2 className="mb-2 text-[15px] font-semibold text-slate-900">
            Города — {frameCaption(state, 'dbscan', playerStep)}
          </h2>
          <div className="h-[440px]">
            <Scene3D points={points} selectedClusters={selectedClusters} onSelectCluster={toggleCluster} />
          </div>
          <div className="mt-3">
            <ClusterChips sizes={sizes} />
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-[15px] font-semibold text-slate-900">Параметры</h2>
          <label className="mb-1 block text-sm text-slate-500">
            min_samples = <span className="font-semibold text-slate-900">{params.dbscanMinSamples}</span>
          </label>
          <input
            type="range"
            min={2}
            max={10}
            value={params.dbscanMinSamples}
            onChange={(e) => setParams({ dbscanMinSamples: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
          <h3 className="mb-1 mt-4 text-sm font-semibold text-slate-700">
            k-dist ({params.dbscanMinSamples}-й сосед)
          </h3>
          <EChart
            className="h-[180px]"
            option={{
              grid: { top: 8, right: 10, bottom: 0, left: 8, containLabel: true },
              tooltip: { trigger: 'axis' },
              xAxis: {
                type: 'category',
                data: kdistSorted.map((_, i) => String(i + 1)),
                axisLabel: { fontSize: 11, color: '#64748b' },
                axisTick: { show: false },
              },
              yAxis: { type: 'value', axisLabel: { fontSize: 11, color: '#64748b' }, splitLine: { lineStyle: { color: '#eef2f7' } } },
              series: [
                {
                  type: 'bar',
                  data: kdistSorted.map((v) => ({
                    value: Math.round(v * 1000) / 1000,
                    itemStyle: { color: v <= params.dbscanEps ? '#2563eb' : '#cbd5e1', borderRadius: [2, 2, 0, 0] },
                  })),
                  markLine: {
                    silent: true,
                    symbol: 'none',
                    animation: false,
                    lineStyle: { color: '#ea580c', type: 'dashed', width: 1.5 },
                    label: { formatter: `eps = ${params.dbscanEps.toFixed(2)}`, fontSize: 11, color: '#ea580c' },
                    data: [{ yAxis: params.dbscanEps }],
                  },
                  barCategoryGap: '20%',
                },
              ],
            }}
          />
        </Card>
      </div>

      <Player steps={frame.steps} caption={(s) => frameCaption(state, 'dbscan', s)} onStepChange={onStepChange} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-2 text-[15px] font-semibold text-slate-900">Метрики качества в зависимости от eps</h2>
          <EChart
            className="h-[260px]"
            option={metricsLineOption({
              x: epsMetrics.map((m) => m.eps),
              markerX: params.dbscanEps,
              series: [
                { name: 'Silhouette', color: '#2563eb', values: epsMetrics.map((m) => m.silhouette) },
                { name: 'Шум, %', color: '#94a3b8', values: epsMetrics.map((m) => m.noiseShare * 100) },
                { name: 'Кластеров', color: '#16a34a', values: epsMetrics.map((m) => m.nClusters) },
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
