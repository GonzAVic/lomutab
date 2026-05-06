import { useState, useEffect } from 'react'
import { storage } from './storage'

const STORAGE_KEY = 'colorMode'

function applyMode(mode) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark)
  document.documentElement.classList.toggle('dark', isDark)
}

export function useAppearance() {
  const [colorMode, setColorMode] = useState('system')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    storage.get([STORAGE_KEY]).then((data) => {
      const saved = data[STORAGE_KEY] ?? 'system'
      setColorMode(saved)
      applyMode(saved)
      setLoaded(true)
    })
  }, [])

  // React to system preference changes when mode is 'system'
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    function handler() {
      if (colorMode === 'system') applyMode('system')
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [colorMode])

  function setMode(mode) {
    setColorMode(mode)
    applyMode(mode)
    storage.set({ [STORAGE_KEY]: mode })
  }

  return { colorMode, setMode, loaded }
}
