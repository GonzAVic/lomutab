import { useState, useEffect, useCallback, useRef } from 'react'
import { storage } from '@/shared/storage'

const STORE_KEY = 'http_triggers_store'

function makeId() {
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
}

function applyStore(data, setTriggers) {
  if (!data?.order || !data?.triggers) return
  setTriggers(data.order.map((id) => data.triggers[id]).filter(Boolean))
}

export function useTriggersStore() {
  const [triggers, setTriggers] = useState([])
  const myWriteIds = useRef(new Set())

  useEffect(() => {
    storage.getLocal([STORE_KEY]).then((data) => {
      applyStore(data[STORE_KEY], setTriggers)
    })

    function onChanged(changes, area) {
      if (area !== 'local' || !changes[STORE_KEY]) return
      const newVal = changes[STORE_KEY].newValue
      if (!newVal) return
      if (myWriteIds.current.has(newVal._wid)) {
        myWriteIds.current.delete(newVal._wid)
        return
      }
      applyStore(newVal, setTriggers)
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onChanged)
      return () => chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [])

  const write = useCallback((updater) => {
    storage.getLocal([STORE_KEY]).then((data) => {
      const prev = data[STORE_KEY] || { triggers: {}, order: [] }
      const next = updater(prev)
      const wid = `${Date.now()}-${Math.random()}`
      myWriteIds.current.add(wid)
      storage.setLocal({ [STORE_KEY]: { ...next, _wid: wid } })
      applyStore(next, setTriggers)
    })
  }, [])

  const createTrigger = useCallback((trigger) => {
    const id = makeId()
    const entry = { id, label: '', url: '', method: 'POST', headers: {}, body: '', ...trigger, id }
    write((prev) => ({
      triggers: { ...prev.triggers, [id]: entry },
      order: [...prev.order, id],
    }))
    return id
  }, [write])

  const updateTrigger = useCallback((trigger) => {
    write((prev) => ({
      ...prev,
      triggers: { ...prev.triggers, [trigger.id]: trigger },
    }))
  }, [write])

  const deleteTrigger = useCallback((id) => {
    write((prev) => ({
      triggers: Object.fromEntries(Object.entries(prev.triggers).filter(([k]) => k !== id)),
      order: prev.order.filter((i) => i !== id),
    }))
  }, [write])

  return { triggers, createTrigger, updateTrigger, deleteTrigger }
}
