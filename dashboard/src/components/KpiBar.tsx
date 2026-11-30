// KPI-карточки: ключевые показатели в верхнем левом углу (правило «вверх-влево»).
// Все значения — в одном акцентном цвете.

export interface KpiItem {
  label: string
  value: string
}

export default function KpiBar({ items }: { items: KpiItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
          <div className="text-sm text-slate-500">{item.label}</div>
          <div className="mt-1 text-2xl font-semibold leading-none text-blue-600">{item.value}</div>
        </div>
      ))}
    </div>
  )
}
