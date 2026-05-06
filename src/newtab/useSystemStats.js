import { useState, useEffect } from 'react'

function toGB(bytes) {
  return (bytes / 1024 ** 3).toFixed(1)
}

export function useSystemStats() {
  const [cpu, setCpu] = useState(null)
  const [memory, setMemory] = useState(null)
  const [battery, setBattery] = useState(null)
  const [network, setNetwork] = useState(null)
  const [tabCount, setTabCount] = useState(null)

  // CPU — needs two samples to compute delta usage
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.system?.cpu) return
    let prev = null

    async function sample() {
      const info = await chrome.system.cpu.getInfo()
      if (prev) {
        let totalDelta = 0
        let idleDelta = 0
        info.processors.forEach((proc, i) => {
          totalDelta += proc.usage.total - prev.processors[i].usage.total
          idleDelta += proc.usage.idle - prev.processors[i].usage.idle
        })
        const pct = totalDelta > 0 ? Math.round((1 - idleDelta / totalDelta) * 100) : 0
        setCpu({ pct, cores: info.numOfProcessors })
      }
      prev = info
    }

    sample()
    const id = setInterval(sample, 2000)
    return () => clearInterval(id)
  }, [])

  // RAM
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.system?.memory) return

    async function sample() {
      const info = await chrome.system.memory.getInfo()
      const used = info.capacity - info.availableCapacity
      setMemory({
        used: toGB(used),
        total: toGB(info.capacity),
        pct: Math.round((used / info.capacity) * 100),
      })
    }

    sample()
    const id = setInterval(sample, 2000)
    return () => clearInterval(id)
  }, [])

  // Battery
  useEffect(() => {
    if (!navigator.getBattery) return
    let bat = null

    function update() {
      // Hide on desktops — always plugged in, no real battery
      if (bat.charging && bat.level >= 1 && bat.dischargingTime === Infinity) return
      setBattery({
        level: Math.round(bat.level * 100),
        charging: bat.charging,
      })
    }

    navigator.getBattery().then((b) => {
      bat = b
      update()
      b.addEventListener('levelchange', update)
      b.addEventListener('chargingchange', update)
    })
  }, [])

  // Network (NetworkInformation API)
  useEffect(() => {
    const conn = navigator.connection
    if (!conn) return

    function update() {
      const type = conn.type
      let label
      if (type === 'wifi') label = 'WiFi'
      else if (type === 'ethernet') label = 'Ethernet'
      else if (type === 'none') label = 'Offline'
      else if (type === 'cellular') label = conn.effectiveType?.toUpperCase() ?? 'Cellular'
      else label = conn.effectiveType?.toUpperCase() ?? null
      setNetwork(label)
    }

    update()
    conn.addEventListener('change', update)
    return () => conn.removeEventListener('change', update)
  }, [])

  // Tab count — live, for the RAM hover card suggestion
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.tabs) return
    function refresh() {
      chrome.tabs.query({}, (tabs) => setTabCount(tabs.length))
    }
    refresh()
    chrome.tabs.onCreated.addListener(refresh)
    chrome.tabs.onRemoved.addListener(refresh)
    return () => {
      chrome.tabs.onCreated.removeListener(refresh)
      chrome.tabs.onRemoved.removeListener(refresh)
    }
  }, [])

  return { cpu, memory, battery, network, tabCount }
}
