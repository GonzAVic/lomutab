import { useEffect, useState } from 'react'

const MODULES_KEY = 'sidepanel_modules'

export function useSidePanelModules() {
  const [modules, setModulesState] = useState(null)

  useEffect(() => {
    chrome.storage.local.get([MODULES_KEY], (data) => {
      setModulesState(data[MODULES_KEY] ?? {})
    })
    const listener = (changes) => {
      if (changes[MODULES_KEY]) setModulesState(changes[MODULES_KEY].newValue ?? {})
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [])

  function setModule(id, enabled) {
    const next = { ...modules, [id]: enabled }
    setModulesState(next)
    chrome.storage.local.set({ [MODULES_KEY]: next })
  }

  // null = still loading; treat missing key as enabled (default all on)
  function isEnabled(id) {
    if (modules === null) return true
    return modules[id] ?? true
  }

  return { modules, isEnabled, setModule }
}
