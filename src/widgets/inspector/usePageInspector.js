import { useState, useEffect, useRef, useCallback } from 'react'

// Shared hook for hover-based inspectors (Font, Spacing).
// Injects a function into the active tab, listens for messages back.
export function usePageInspector({ tabId, messageType, injectFn, cleanupFn }) {
  const [active, setActive] = useState(false)
  const [data, setData] = useState(null)
  const tabIdRef = useRef(tabId)
  tabIdRef.current = tabId

  // Listen for data from injected script
  useEffect(() => {
    if (!active) return
    function onMessage(msg, sender) {
      if (sender.tab?.id !== tabIdRef.current) return
      if (msg.type !== messageType) return
      setData(msg.data)
    }
    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
  }, [active, messageType])

  const runCleanup = useCallback(async (tid) => {
    if (!tid || !cleanupFn) return
    await chrome.scripting.executeScript({ target: { tabId: tid }, func: cleanupFn }).catch(() => {})
  }, [cleanupFn])

  // Stop if tab navigates away or user switches tabs
  useEffect(() => {
    if (active) {
      setActive(false)
      setData(null)
    }
  }, [tabId])

  const start = useCallback(async () => {
    const tid = tabIdRef.current
    if (!tid) return
    try {
      await chrome.scripting.executeScript({ target: { tabId: tid }, func: injectFn })
      setActive(true)
    } catch {
      // chrome:// pages and other restricted URLs
    }
  }, [injectFn])

  const stop = useCallback(async () => {
    await runCleanup(tabIdRef.current)
    setActive(false)
    setData(null)
  }, [runCleanup])

  // Cleanup on unmount
  useEffect(() => () => { runCleanup(tabIdRef.current) }, [runCleanup])

  return { active, data, start, stop }
}

// Runs executeScript and returns the result value from the first frame
export async function inspectPage(tabId, func) {
  if (!tabId) return null
  try {
    const results = await chrome.scripting.executeScript({ target: { tabId }, func })
    return results?.[0]?.result ?? null
  } catch {
    return null
  }
}
