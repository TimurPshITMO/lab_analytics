// Плеер анимации: play/pause + слайдер + подпись текущего состояния.
// Режимы: hier (шаги слияния), kmeans (кадры итераций), dbscan (сетка eps).

import { useEffect } from 'react'
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useDashboard } from '@/store/dashboard'

interface PlayerProps {
  /** Общее число шагов (включая начальный кадр). */
  steps: number
  /** Подпись текущего шага. */
  caption: (step: number) => string
  /** Вызывается при смене шага (для синхронизации параметров: eps, k). */
  onStepChange?: (step: number) => void
}

const INTERVAL_MS = 900

export default function Player({ steps, caption, onStepChange }: PlayerProps) {
  const { playerStep, playing, setPlayerStep, setPlaying } = useDashboard()
  const step = Math.min(playerStep, steps - 1)

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const { playerStep: s, setPlayerStep: set, playing: isPlaying } = useDashboard.getState()
      if (!isPlaying) return
      const next = s + 1 >= steps ? 0 : s + 1 // зацикливание
      set(next)
      onStepChange?.(next)
    }, INTERVAL_MS)
    return () => clearInterval(id)
  }, [playing, steps, onStepChange])

  const change = (s: number) => {
    setPlayerStep(s)
    onStepChange?.(s)
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
      <div className="flex items-center gap-1">
        <button
          onClick={() => change(Math.max(0, step - 1))}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          title="Шаг назад"
        >
          <SkipBack size={17} />
        </button>
        <button
          onClick={() => setPlaying(!playing)}
          className="rounded-lg bg-blue-600 p-2 text-white shadow-sm hover:bg-blue-700"
          title={playing ? 'Пауза' : 'Воспроизвести'}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button
          onClick={() => change(Math.min(steps - 1, step + 1))}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          title="Шаг вперёд"
        >
          <SkipForward size={17} />
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={steps - 1}
        value={step}
        onChange={(e) => change(Number(e.target.value))}
        className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-600"
      />
      <div className="min-w-72 text-right text-sm">
        <span className="font-medium text-slate-700">{caption(step)}</span>
        <span className="ml-2 text-slate-400">
          {step + 1}/{steps}
        </span>
      </div>
    </div>
  )
}
