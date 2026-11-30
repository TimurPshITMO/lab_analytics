// Вкладка «Данные»: KPI датасета, распределения признаков, корреляции
// и редактируемая таблица (значения + добавление/удаление городов).

import { useMemo, useState } from 'react'
import { Plus, RotateCcw, Trash2 } from 'lucide-react'
import Card from '@/components/Card'
import KpiBar, { type KpiItem } from '@/components/KpiBar'
import EChart from '@/components/EChart'
import { useDashboard } from '@/store/dashboard'
import { histogramOption, corrHeatmapOption } from '@/components/charts'
import { FEATURE_LABELS } from '@/lib/ui'
import type { CityRecord } from '@/data/cities'

const KEYS = ['work', 'price', 'salary'] as const
const COLORS = ['#2563eb', '#ea580c', '#16a34a']

export default function DataPanel() {
  const { records, setRecords, resetData } = useDashboard()
  const [newName, setNewName] = useState('')

  const kpi: KpiItem[] = useMemo(() => {
    const n = records.length
    const mean = (k: (typeof KEYS)[number]) => records.reduce((s, r) => s + r[k], 0) / n
    return [
      { label: 'Городов', value: String(n) },
      { label: 'Признаков', value: '3' },
      { label: 'Средний Work', value: mean('work').toFixed(0) },
      { label: 'Средний Price', value: mean('price').toFixed(1) },
      { label: 'Средний Salary', value: mean('salary').toFixed(1) },
    ]
  }, [records])

  const corr = useMemo(() => {
    const n = records.length
    const res: number[][] = []
    for (const a of KEYS) {
      const row: number[] = []
      for (const b of KEYS) {
        const ma = records.reduce((s, r) => s + r[a], 0) / n
        const mb = records.reduce((s, r) => s + r[b], 0) / n
        let cov = 0
        let va = 0
        let vb = 0
        for (const r of records) {
          cov += (r[a] - ma) * (r[b] - mb)
          va += (r[a] - ma) ** 2
          vb += (r[b] - mb) ** 2
        }
        row.push(va > 0 && vb > 0 ? cov / Math.sqrt(va * vb) : 0)
      }
      res.push(row)
    }
    return res
  }, [records])

  const addCity = () => {
    const name = newName.trim() || `City_${records.length + 1}`
    const avg = (k: (typeof KEYS)[number]) => records.reduce((s, r) => s + r[k], 0) / records.length
    const rec: CityRecord = {
      name,
      work: Math.round(avg('work')),
      price: Math.round(avg('price') * 10) / 10,
      salary: Math.round(avg('salary') * 10) / 10,
    }
    setRecords([...records, rec])
    setNewName('')
  }

  const updateRecord = (idx: number, key: (typeof KEYS)[number], value: string) => {
    const v = Number(value)
    if (!Number.isFinite(v)) return
    setRecords(records.map((r, i) => (i === idx ? { ...r, [key]: v } : r)))
  }

  const removeRecord = (idx: number) => setRecords(records.filter((_, i) => i !== idx))

  return (
    <div className="flex flex-col gap-4">
      <KpiBar items={kpi} />

      <Card>
        <p className="text-sm leading-relaxed text-slate-600">
          Города мира, 1991 (Union Bank of Switzerland). Признаки: Work — рабочие часы в год, Price — индекс цен
          (Цюрих = 100), Salary — индекс зарплаты. Перед кластеризацией признаки стандартизуются. Правки в таблице
          пересчитывают все алгоритмы.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {KEYS.map((k, i) => (
          <Card key={k}>
            <EChart
              className="h-[210px]"
              option={histogramOption({
                values: records.map((r) => r[k]),
                color: COLORS[i],
                title: FEATURE_LABELS[k].split(' (')[0],
                bins: 9,
              })}
            />
          </Card>
        ))}
        <Card className="lg:col-span-2">
          <EChart
            className="h-[210px]"
            option={corrHeatmapOption({ corr, labels: KEYS.map((k) => FEATURE_LABELS[k].split(' (')[0]) })}
          />
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-slate-900">Редактирование данных</h2>
          <div className="flex items-center gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Новый город"
              className="w-44 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
            />
            <button
              onClick={addCity}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={14} /> Добавить
            </button>
            <button
              onClick={resetData}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
              title="Вернуть исходные данные"
            >
              <RotateCcw size={14} /> Сброс
            </button>
          </div>
        </div>
        <div className="max-h-[440px] overflow-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Город</th>
                <th className="px-4 py-2.5 text-right font-medium">Work</th>
                <th className="px-4 py-2.5 text-right font-medium">Price</th>
                <th className="px-4 py-2.5 text-right font-medium">Salary</th>
                <th className="w-10 px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {records.map((r, idx) => (
                <tr key={idx} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-3 py-1.5">
                    <input
                      value={r.name}
                      onChange={(e) => setRecords(records.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                      className="w-36 rounded border border-transparent bg-transparent px-2 py-1 hover:border-slate-300 focus:border-blue-400 focus:outline-none"
                    />
                  </td>
                  {KEYS.map((k) => (
                    <td key={k} className="px-2 py-1.5 text-right">
                      <input
                        type="number"
                        step="any"
                        value={r[k]}
                        onChange={(e) => updateRecord(idx, k, e.target.value)}
                        className="w-24 rounded border border-transparent bg-transparent px-2 py-1 text-right hover:border-slate-300 focus:border-blue-400 focus:outline-none"
                      />
                    </td>
                  ))}
                  <td className="px-3 py-1.5 text-right">
                    <button
                      onClick={() => removeRecord(idx)}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                      title="Удалить город"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
