// Чипы выбора кластеров (общие для трёх вкладок алгоритмов).
// Если чипы не помещаются в одну строку, список сворачивается в кнопку
// «Кластеры (N)» — разворачивается и сворачивается по щелчку.

import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useDashboard } from '@/store/dashboard'
import { clusterColor, clusterName, withAlpha } from '@/lib/ui'

export function sizesOf(labels: number[]): { label: number; size: number }[] {
  const counts = new Map<number, number>()
  for (const l of labels) counts.set(l, (counts.get(l) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => a[0] - b[0]).map(([label, size]) => ({ label, size }))
}

/** Порог «появилась вторая строка»: высота строки чипов (~32px) + зазор. */
const ONE_ROW_PX = 44

export default function ClusterChips({ sizes }: { sizes: { label: number; size: number }[] }) {
  const { selectedClusters, toggleCluster } = useDashboard()
  const [overflows, setOverflows] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  // Замер высоты содержимого: у overflow-hidden scrollHeight остаётся полной
  // высотой, поэтому решение устойчиво и после включения свёртки.
  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el) return
    const check = () => setOverflows(el.scrollHeight > ONE_ROW_PX)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [sizes])

  const collapsed = overflows && !expanded

  const chips = (
    <div
      ref={boxRef}
      className={`flex flex-wrap items-center gap-2 ${collapsed ? 'max-h-9 overflow-hidden' : ''}`}
    >
      {sizes.map((s) => {
        const off = selectedClusters.length > 0 && !selectedClusters.includes(s.label)
        return (
          <button
            key={s.label}
            onClick={() => toggleCluster(s.label)}
            className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all ${
              off ? 'bg-slate-100 text-slate-400' : 'text-slate-800 shadow-sm'
            }`}
            style={!off ? { background: withAlpha(clusterColor(s.label), 0.14) } : undefined}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: off ? '#cbd5e1' : clusterColor(s.label) }} />
            {clusterName(s.label)} ({s.size})
          </button>
        )
      })}
    </div>
  )

  const toggleCls = 'rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800'

  if (collapsed) {
    return (
      <div className="flex items-start gap-1">
        {chips}
        <button onClick={() => setExpanded(true)} className={toggleCls} title="Показать все кластеры">
          <ChevronDown size={16} />
        </button>
      </div>
    )
  }
  return (
    <div className="flex items-start gap-1">
      {chips}
      {overflows && (
        <button onClick={() => setExpanded(false)} className={toggleCls} title="Свернуть">
          <ChevronUp size={16} />
        </button>
      )}
    </div>
  )
}
