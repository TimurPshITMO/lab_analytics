// Обёртка echarts: init/setOption/resize/dispose + подписка на события.

import { useEffect, useRef } from 'react'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'

interface EChartProps {
  option: EChartsOption
  className?: string
  /** Карта событий echarts: {'click': (params) => void}. */
  onEvents?: Record<string, (params: unknown) => void>
}

export default function EChart({ option, className, onEvents }: EChartProps) {
  const ref = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    if (!ref.current) return
    const chart = echarts.init(ref.current)
    chartRef.current = chart
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(ref.current)
    return () => {
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    chartRef.current?.setOption(option, true)
  }, [option])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    for (const [ev, handler] of Object.entries(onEvents ?? {})) {
      chart.on(ev, handler)
    }
    return () => {
      for (const ev of Object.keys(onEvents ?? {})) chart.off(ev)
    }
  }, [onEvents])

  return <div ref={ref} className={className} />
}
