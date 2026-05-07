import { useState, useEffect, useRef, useCallback } from 'react'
import { storage } from '@/shared/storage'

const STORAGE_KEY = 'pomodoro_shared_state'

const DEFAULT_STATE = {
  mode: 'work',
  timeLeft: 25 * 60,
  running: false,
  sessions: 0,
}

function notify(title, body) {
  if (typeof chrome !== 'undefined' && chrome.notifications) {
    chrome.notifications.create({ type: 'basic', iconUrl: '/icon-48.png', title, message: body })
  }
}

export function usePomodoroStore(config = {}) {
  const {
    workDuration = 25,
    breakDuration = 5,
    longBreakDuration = 15,
    sessionsUntilLongBreak = 4,
    autoStart = false,
  } = config

  const [state, setState] = useState(DEFAULT_STATE)
  const intervalRef = useRef(null)
  const stateRef = useRef(state)
  stateRef.current = state

  // Track write IDs we generated so we can ignore our own onChanged events
  const myWriteIds = useRef(new Set())

  function totalForMode(mode) {
    if (mode === 'work') return workDuration * 60
    if (mode === 'longBreak') return longBreakDuration * 60
    return breakDuration * 60
  }

  const commit = useCallback((update) => {
    const writeId = `${Date.now()}-${Math.random()}`
    myWriteIds.current.add(writeId)
    setState((prev) => {
      const next = { ...prev, ...update }
      stateRef.current = next
      storage.setLocal({ [STORAGE_KEY]: { ...next, _wid: writeId } })
      return next
    })
  }, [])

  // Load on mount + listen for cross-context changes
  useEffect(() => {
    storage.getLocal([STORAGE_KEY]).then((data) => {
      const saved = data[STORAGE_KEY]
      if (saved) {
        const { _wid, ...clean } = saved
        setState(clean)
        stateRef.current = clean
      }
    })

    function onChanged(changes, area) {
      if (area !== 'local' || !changes[STORAGE_KEY]) return
      const newVal = changes[STORAGE_KEY].newValue
      if (!newVal) return

      // Ignore our own writes
      if (myWriteIds.current.has(newVal._wid)) {
        myWriteIds.current.delete(newVal._wid)
        return
      }

      // Change came from another context (side panel ↔ dashboard) — sync
      clearInterval(intervalRef.current)
      intervalRef.current = null
      const { _wid, ...clean } = newVal
      setState(clean)
      stateRef.current = clean
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onChanged)
      return () => chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [])

  // Manage interval based on running state
  useEffect(() => {
    clearInterval(intervalRef.current)
    intervalRef.current = null
    if (!state.running) return

    intervalRef.current = setInterval(() => {
      const s = stateRef.current
      if (!s.running) return

      if (s.timeLeft <= 1) {
        clearInterval(intervalRef.current)
        intervalRef.current = null

        const newSessions = s.mode === 'work' ? s.sessions + 1 : s.sessions
        let nextMode
        if (s.mode === 'work') {
          nextMode = newSessions % sessionsUntilLongBreak === 0 ? 'longBreak' : 'break'
          notify(nextMode === 'longBreak' ? 'Long break!' : 'Break time!', 'Good work. Take a rest.')
        } else {
          nextMode = 'work'
          notify('Focus time!', "Break is over. Let's get back to work.")
        }

        commit({
          mode: nextMode,
          timeLeft: totalForMode(nextMode),
          running: autoStart,
          sessions: newSessions,
        })
      } else {
        commit({ timeLeft: s.timeLeft - 1 })
      }
    }, 1000)

    return () => clearInterval(intervalRef.current)
  }, [state.running])

  const toggle = useCallback(() => commit({ running: !stateRef.current.running }), [commit])
  const reset = useCallback(() => commit({ timeLeft: totalForMode(stateRef.current.mode), running: false }), [commit])
  const skip = useCallback(() => {
    const s = stateRef.current
    const newSessions = s.mode === 'work' ? s.sessions + 1 : s.sessions
    const nextMode = s.mode === 'work'
      ? (newSessions % sessionsUntilLongBreak === 0 ? 'longBreak' : 'break')
      : 'work'
    commit({ mode: nextMode, timeLeft: totalForMode(nextMode), running: false, sessions: newSessions })
  }, [commit])

  const setMode = useCallback((mode) => {
    commit({ mode, timeLeft: totalForMode(mode), running: false })
  }, [commit])

  return { state, toggle, reset, skip, setMode, sessionsUntilLongBreak }
}
