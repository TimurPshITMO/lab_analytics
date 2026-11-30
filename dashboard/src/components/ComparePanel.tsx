// Вкладка «Сравнение»: сводная таблица и бары по трём алгоритмам,
// а также итоговые выводы ЛР 1–3, зафиксированные на исходных данных.

import { useMemo } from 'react'
import { Info } from 'lucide-react'
import Card from '@/components/Card'
import EChart from '@/components/EChart'
import { useDashboard } from '@/store/dashboard'
import { compareBarsOption } from '@/components/charts'

const ALGO_COLORS: Record<string, string> = {
  Иерархический: '#2563eb',
  'k-means': '#ea580c',
  DBSCAN: '#16a34a',
}

export default function ComparePanel() {
  const { state } = useDashboard()

  const rows = useMemo(() => {
    const m = state.metrics
    return [
      { name: 'Иерархический', k: m.hier.nClusters, sizes: m.hier.sizes, sil: m.hier.silhouette, db: m.hier.daviesBouldin, ch: m.hier.calinskiHarabasz, noise: m.hier.noiseShare },
      { name: 'k-means', k: m.kmeans.nClusters, sizes: m.kmeans.sizes, sil: m.kmeans.silhouette, db: m.kmeans.daviesBouldin, ch: m.kmeans.calinskiHarabasz, noise: m.kmeans.noiseShare },
      { name: 'DBSCAN', k: m.dbscan.nClusters, sizes: m.dbscan.sizes, sil: m.dbscan.silhouette, db: m.dbscan.daviesBouldin, ch: m.dbscan.calinskiHarabasz, noise: m.dbscan.noiseShare },
    ]
  }, [state])

  const fmtSizes = (sizes: number[]) => (sizes.length === 0 ? '—' : sizes.join(' / '))

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="mb-3 text-[15px] font-semibold text-slate-900">Сравнение алгоритмов</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Алгоритм</th>
                <th className="px-4 py-2.5 text-right font-medium">Кластеров</th>
                <th className="px-4 py-2.5 text-right font-medium">Размеры</th>
                <th className="px-4 py-2.5 text-right font-medium">Silhouette ↑</th>
                <th className="px-4 py-2.5 text-right font-medium">Davies-Bouldin ↓</th>
                <th className="px-4 py-2.5 text-right font-medium">Calinski-Harabasz ↑</th>
                <th className="px-4 py-2.5 text-right font-medium">Шум</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-slate-100">
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: ALGO_COLORS[r.name] }} />
                    {r.name}
                  </td>
                  <td className="px-4 py-2.5 text-right">{r.k}</td>
                  <td className="px-4 py-2.5 text-right text-slate-500">{fmtSizes(r.sizes)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{r.sil?.toFixed(3) ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{r.db?.toFixed(3) ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{r.ch?.toFixed(1) ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right text-slate-500">{r.noise > 0 ? `${(r.noise * 100).toFixed(1)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <EChart
            className="h-[220px]"
            option={compareBarsOption({
              rows: [
                { name: 'Иерархический', value: state.metrics.hier.silhouette, color: ALGO_COLORS.Иерархический },
                { name: 'k-means', value: state.metrics.kmeans.silhouette, color: ALGO_COLORS['k-means'] },
                { name: 'DBSCAN', value: state.metrics.dbscan.silhouette, color: ALGO_COLORS.DBSCAN },
              ],
              title: 'Silhouette (больше — лучше)',
            })}
          />
        </Card>
        <Card>
          <EChart
            className="h-[220px]"
            option={compareBarsOption({
              rows: [
                { name: 'Иерархический', value: state.metrics.hier.daviesBouldin, color: ALGO_COLORS.Иерархический },
                { name: 'k-means', value: state.metrics.kmeans.daviesBouldin, color: ALGO_COLORS['k-means'] },
                { name: 'DBSCAN', value: state.metrics.dbscan.daviesBouldin, color: ALGO_COLORS.DBSCAN },
              ],
              title: 'Davies-Bouldin (меньше — лучше)',
            })}
          />
        </Card>
        <Card>
          <EChart
            className="h-[220px]"
            option={compareBarsOption({
              rows: [
                { name: 'Иерархический', value: state.metrics.hier.calinskiHarabasz, color: ALGO_COLORS.Иерархический },
                { name: 'k-means', value: state.metrics.kmeans.calinskiHarabasz, color: ALGO_COLORS['k-means'] },
                { name: 'DBSCAN', value: state.metrics.dbscan.calinskiHarabasz, color: ALGO_COLORS.DBSCAN },
              ],
              title: 'Calinski-Harabasz (больше — лучше)',
              fmt: (v) => v.toFixed(1),
            })}
          />
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <Info size={16} className="mt-0.5 shrink-0 text-amber-500" />
          <p className="text-sm leading-relaxed text-amber-800">
            Выводы зафиксированы на исходных данных (46 городов) — редактирование данных их не пересчитывает.
          </p>
        </div>

        <h2 className="mb-3 text-[15px] font-semibold text-slate-900">Выводы</h2>
        <div className="flex flex-col gap-3 text-sm leading-relaxed text-slate-700">
          <p>
            Все три метода согласованно делят города на два устойчивых кластера: «богатые» города с высокими ценами
            и зарплатами, где работают меньше, и города с низкими доходами и длинным рабочим днём. Это деление
            подтверждается иерархическим методом, k-means и DBSCAN независимо друг от друга.
          </p>
          <p>
            Иерархический метод при k = 2 даёт Silhouette 0.470, DBI 0.808 и CH 55.4; при k = 4 дендрограмма
            дополнительно выделяет шесть самых дорогих городов (Женева, Хельсинки, Осло, Стокгольм, Токио,
            Цюрих). Метод нагляден, но метрики на k = 2 скромнее.
          </p>
          <p>
            k-means при k = 2 (n_init = 50) воспроизводит то же разбиение с теми же метриками и устойчив между
            запусками, однако требует задавать k заранее и не замечает города-аномалии.
          </p>
          <p>
            DBSCAN (min_samples = 5, eps = 0.85) формирует те же две плотные области и относит 9 городов (19.6%)
            к шуму — в основном это самые дорогие города и города с необычным сочетанием признаков. На оставшихся
            37 городах его метрики лучшие: Silhouette 0.523, DBI 0.687, CH 60.4.
          </p>
          <p>
            Итог: DBSCAN лучше всех отражает структуру данных — он устойчив к параметрам и единственный явно
            отделяет аномалии. Рекомендуемая стратегия: DBSCAN для основной структуры, иерархический метод —
            для содержательной интерпретации групп.
          </p>
        </div>

        <h2 className="mb-3 mt-6 text-[15px] font-semibold text-slate-900">Интерпретация кластеров</h2>
        <div className="flex flex-col gap-3 text-sm leading-relaxed text-slate-700">
          <div className="flex items-start gap-2.5">
            <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: '#2563eb' }} />
            <p>
              <b>Кластер 1 — «богатые» (25 городов):</b> Work ≈ 1789 ч/год, Price ≈ 85, Salary ≈ 59. Западная и
              Северная Европа, США, Канада, Япония, Австралия.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: '#ea580c' }} />
            <p>
              <b>Кластер 2 — «низкие доходы» (21 город):</b> Work ≈ 1988 ч/год, Price ≈ 52, Salary ≈ 16.
              Азия, Африка, Латинская Америка, Юг Европы.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: '#9ca3af' }} />
            <p>
              <b>Шум (только DBSCAN, 9 городов):</b> Женева, Хельсинки, Осло, Стокгольм, Токио, Цюрих — самые
              дорогие; Гонконг и Тайбэй — длинный рабочий день при неплохих доходах; Лос-Анджелес.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
