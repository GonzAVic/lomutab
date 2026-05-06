import React from 'react'
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react'
import { cn } from '@/shared/utils'
import { usePomodoroStore } from './usePomodoroStore'

const MODES = {
  work: { label: 'Focus', color: 'text-primary', stroke: 'stroke-primary' },
  break: { label: 'Break', color: 'text-green-500', stroke: 'stroke-green-500' },
  longBreak: { label: 'Long Break', color: 'text-blue-500', stroke: 'stroke-blue-500' },
}

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function CircularProgress({ progress, mode, children }) {
  const offset = CIRCUMFERENCE * (1 - progress)
  return (
    <div className="relative flex items-center justify-center">
      <svg width="140" height="140" className="-rotate-90">
        <circle cx="70" cy="70" r={RADIUS} fill="none" strokeWidth="6" className="stroke-muted" />
        <circle
          cx="70" cy="70" r={RADIUS}
          fill="none" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className={cn('transition-[stroke-dashoffset] duration-1000', MODES[mode].stroke)}
        />
      </svg>
      <div className="absolute flex flex-col items-center">{children}</div>
    </div>
  )
}

export default function PomodoroSidePanel() {
  const { state, toggle, reset, skip, setMode, sessionsUntilLongBreak } = usePomodoroStore()
  const { mode, timeLeft, running, sessions } = state

  const totalTime = mode === 'work' ? 25 * 60 : mode === 'longBreak' ? 15 * 60 : 5 * 60
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const secs = String(timeLeft % 60).padStart(2, '0')
  const progress = timeLeft / totalTime

  return (
    <div className="flex h-full flex-col items-center justify-between p-6">
      {/* Mode tabs */}
      <div className="flex w-full gap-1 rounded-lg bg-muted p-1">
        {Object.entries(MODES).map(([key, { label }]) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={cn(
              'flex-1 rounded-md py-1.5 text-xs font-medium transition-colors',
              mode === key ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <CircularProgress progress={progress} mode={mode}>
        <span className={cn('text-3xl font-bold tabular-nums', MODES[mode].color)}>
          {mins}:{secs}
        </span>
        <span className="text-xs text-muted-foreground">{MODES[mode].label}</span>
      </CircularProgress>

      <div className="flex items-center gap-4">
        <button onClick={reset} className="rounded-full p-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
          <RotateCcw className="h-5 w-5" />
        </button>
        <button
          onClick={toggle}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95"
        >
          {running ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 translate-x-0.5" />}
        </button>
        <button onClick={skip} className="rounded-full p-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
          <SkipForward className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        {Array.from({ length: sessionsUntilLongBreak }).map((_, i) => (
          <div key={i} className={cn('h-2.5 w-2.5 rounded-full', i < (sessions % sessionsUntilLongBreak) ? 'bg-primary' : 'bg-muted')} />
        ))}
        <span className="ml-1 text-xs text-muted-foreground">{sessions} today</span>
      </div>
    </div>
  )
}
