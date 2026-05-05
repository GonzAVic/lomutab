import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react'
import { cn } from '@/shared/utils'
import { storage } from '@/shared/storage'

const MODES = {
  work: { label: 'Focus', color: 'text-primary', stroke: 'stroke-primary' },
  break: { label: 'Break', color: 'text-green-500', stroke: 'stroke-green-500' },
  longBreak: { label: 'Long Break', color: 'text-blue-500', stroke: 'stroke-blue-500' },
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function CircularProgress({ progress, mode, children }) {
  const offset = CIRCUMFERENCE * (1 - progress)
  return (
    <div className="relative flex items-center justify-center">
      <svg width="120" height="120" className="-rotate-90">
        <circle
          cx="60" cy="60" r={RADIUS}
          fill="none"
          strokeWidth="6"
          className="stroke-muted"
        />
        <circle
          cx="60" cy="60" r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className={cn('transition-[stroke-dashoffset] duration-1000', MODES[mode].stroke)}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        {children}
      </div>
    </div>
  )
}

function notify(title, body) {
  if (typeof chrome !== 'undefined' && chrome.notifications) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: '/icon-48.png',
      title,
      message: body,
    })
  }
}

export default function PomodoroWidget({ config, instanceId }) {
  const {
    workDuration = 25,
    breakDuration = 5,
    longBreakDuration = 15,
    sessionsUntilLongBreak = 4,
    autoStart = false,
  } = config

  const [mode, setMode] = useState('work')
  const [timeLeft, setTimeLeft] = useState(workDuration * 60)
  const [running, setRunning] = useState(false)
  const [sessions, setSessions] = useState(0)
  const intervalRef = useRef(null)
  const modeRef = useRef(mode)
  modeRef.current = mode

  const totalTime = useCallback(() => {
    if (mode === 'work') return workDuration * 60
    if (mode === 'longBreak') return longBreakDuration * 60
    return breakDuration * 60
  }, [mode, workDuration, breakDuration, longBreakDuration])

  // Load session count
  useEffect(() => {
    const key = `pomodoro_sessions_${instanceId}`
    storage.getLocal([key]).then((data) => {
      const saved = data[key]
      if (saved?.date === new Date().toDateString()) {
        setSessions(saved.count)
      }
    })
  }, [instanceId])

  // Reset timeLeft when mode or durations change
  useEffect(() => {
    setRunning(false)
    clearInterval(intervalRef.current)
    if (mode === 'work') setTimeLeft(workDuration * 60)
    else if (mode === 'longBreak') setTimeLeft(longBreakDuration * 60)
    else setTimeLeft(breakDuration * 60)
  }, [mode, workDuration, breakDuration, longBreakDuration])

  function advanceMode(currentSessions) {
    if (modeRef.current === 'work') {
      const next = currentSessions % sessionsUntilLongBreak === 0 ? 'longBreak' : 'break'
      notify(next === 'longBreak' ? 'Long break time!' : 'Break time!', 'Good work. Take a rest.')
      setMode(next)
    } else {
      notify('Focus time!', 'Break is over. Let\'s get back to work.')
      setMode('work')
    }
    if (autoStart) setRunning(true)
  }

  useEffect(() => {
    if (!running) {
      clearInterval(intervalRef.current)
      return
    }
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(intervalRef.current)
          setRunning(false)
          setSessions((s) => {
            const next = modeRef.current === 'work' ? s + 1 : s
            if (modeRef.current === 'work') {
              storage.setLocal({
                [`pomodoro_sessions_${instanceId}`]: {
                  count: next,
                  date: new Date().toDateString(),
                },
              })
            }
            advanceMode(next)
            return next
          })
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(intervalRef.current)
  }, [running])

  function reset() {
    setRunning(false)
    clearInterval(intervalRef.current)
    const total = mode === 'work' ? workDuration * 60 : mode === 'longBreak' ? longBreakDuration * 60 : breakDuration * 60
    setTimeLeft(total)
  }

  function skip() {
    setRunning(false)
    clearInterval(intervalRef.current)
    advanceMode(sessions)
  }

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const secs = String(timeLeft % 60).padStart(2, '0')
  const progress = timeLeft / totalTime()

  return (
    <div className="flex h-full flex-col items-center justify-between p-3">
      {/* Mode tabs */}
      <div className="flex w-full gap-1 rounded-lg bg-muted p-1">
        {Object.entries(MODES).map(([key, { label }]) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={cn(
              'flex-1 rounded-md py-1 text-xs font-medium transition-colors',
              mode === key ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Ring */}
      <CircularProgress progress={progress} mode={mode}>
        <span className={cn('text-2xl font-bold tabular-nums', MODES[mode].color)}>
          {mins}:{secs}
        </span>
        <span className="text-[10px] text-muted-foreground">{MODES[mode].label}</span>
      </CircularProgress>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={reset}
          className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          onClick={() => setRunning((r) => !r)}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow transition-transform hover:scale-105 active:scale-95"
        >
          {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
        </button>
        <button
          onClick={skip}
          className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <SkipForward className="h-4 w-4" />
        </button>
      </div>

      {/* Session count */}
      <div className="flex items-center gap-1.5">
        {Array.from({ length: sessionsUntilLongBreak }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-2 w-2 rounded-full',
              i < (sessions % sessionsUntilLongBreak) ? 'bg-primary' : 'bg-muted'
            )}
          />
        ))}
        <span className="ml-1 text-xs text-muted-foreground">{sessions} today</span>
      </div>
    </div>
  )
}
