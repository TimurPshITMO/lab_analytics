// Минимальная шапка: заголовок и табы навигации.

import { useDashboard } from '@/store/dashboard'
import type { MainTab } from '@/store/types'

const TABS: { id: MainTab; label: string }[] = [
  { id: 'data', label: 'Данные' },
  { id: 'hier', label: 'Иерархический' },
  { id: 'kmeans', label: 'k-means' },
  { id: 'dbscan', label: 'DBSCAN' },
  { id: 'compare', label: 'Сравнение' },
]

export default function Header() {
  const { activeTab, setActiveTab } = useDashboard()

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-6 py-3">
        <h1 className="text-sm font-semibold tracking-tight text-slate-900">Кластерный анализ городов</h1>
        <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-sm transition-colors ${
                activeTab === t.id ? 'bg-white font-semibold text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
