// Глобальный стор: данные, параметры, активный таб, выбор кластеров.

import { create } from 'zustand'
import { CITIES, type CityRecord } from '@/data/cities'
import {
  computeAll,
  DEFAULT_PARAMS,
  type AlgoParams,
  type ClusteringState,
} from '@/lib/clustering'
import { initialStep } from '@/lib/frames'
import type { AlgoTab, MainTab } from './types'

export type { AlgoTab, MainTab } from './types'

interface DashboardStore {
  records: CityRecord[]
  params: AlgoParams
  activeTab: MainTab
  /** Выбранные кластеры текущего алгоритма (пусто = все). */
  selectedClusters: number[]
  /** Пересчитанное состояние (данные + параметры). */
  state: ClusteringState
  /** Состояние плеера анимации: кадр / шаг слияния / индекс eps. */
  playerStep: number
  playing: boolean
  /** Снапшот исходных данных (для сравнения при редактировании). */
  baseline: ClusteringState

  setRecords: (r: CityRecord[]) => void
  setParams: (p: Partial<AlgoParams>) => void
  setActiveTab: (t: MainTab) => void
  toggleCluster: (c: number) => void
  setSelectedClusters: (cs: number[]) => void
  setPlayerStep: (s: number) => void
  setPlaying: (p: boolean) => void
  resetData: () => void
}

export const useDashboard = create<DashboardStore>((set) => ({
  records: CITIES,
  params: DEFAULT_PARAMS,
  activeTab: 'hier',
  selectedClusters: [],
  state: computeAll(CITIES, DEFAULT_PARAMS),
  playerStep: initialStep(computeAll(CITIES, DEFAULT_PARAMS), 'hier', DEFAULT_PARAMS),
  playing: false,
  baseline: computeAll(CITIES, DEFAULT_PARAMS),

  setRecords: (r) =>
    set((s) => ({ records: r, state: computeAll(r, s.params) })),
  setParams: (p) =>
    set((s) => {
      const params = { ...s.params, ...p }
      return { params, state: computeAll(s.records, params) }
    }),
  setActiveTab: (t) =>
    set((s) => {
      if (t === 'data' || t === 'compare') return { activeTab: t, selectedClusters: [] }
      return { activeTab: t, selectedClusters: [], playerStep: initialStep(s.state, t, s.params) }
    }),
  toggleCluster: (c) =>
    set((s) => ({
      selectedClusters: s.selectedClusters.includes(c)
        ? s.selectedClusters.filter((x) => x !== c)
        : [...s.selectedClusters, c],
    })),
  setSelectedClusters: (cs) => set({ selectedClusters: cs }),
  setPlayerStep: (v) => set({ playerStep: v }),
  setPlaying: (p) => set({ playing: p }),
  resetData: () =>
    set((s) => {
      const state = computeAll(CITIES, s.params)
      const tab: AlgoTab | null = s.activeTab === 'data' || s.activeTab === 'compare' ? null : s.activeTab
      return {
        records: CITIES,
        state,
        ...(tab ? { playerStep: initialStep(state, tab, s.params) } : {}),
      }
    }),
}))

/** Метки активного алгоритма. */
export function labelsFor(state: ClusteringState, tab: AlgoTab): number[] {
  if (tab === 'hier') return state.hierarchical.labels
  if (tab === 'kmeans') return state.kmeans.labels
  return state.dbscan.labels
}
