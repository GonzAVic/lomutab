import { useState, useEffect, useRef } from 'react'
import { storage } from '../shared/storage'
import { WIDGET_REGISTRY } from '../widgets/registry'

const SENSITIVE_KEYS = ['apiKey', 'token', 'noteId', 'activeId']

function sanitizeConfig(config) {
  if (!config) return {}
  const out = { ...config }
  SENSITIVE_KEYS.forEach((k) => delete out[k])
  return out
}

export function buildLayoutShareUrl(layout, widgets, name = '') {
  const widgetList = layout.map((item) => {
    const w = widgets[item.i]
    if (!w) return null
    return {
      widgetId: w.widgetId,
      x: item.x, y: item.y, w: item.w, h: item.h,
      minW: item.minW, minH: item.minH,
      config: sanitizeConfig(w.config),
    }
  }).filter(Boolean)

  const payload = JSON.stringify({ type: 'layout', name, widgets: widgetList })
  const bytes = new TextEncoder().encode(payload)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  const params = name ? `?k=layout&t=${encodeURIComponent(name)}` : '?k=layout'
  return `https://lomutab.com/share${params}#lo=${encoded}`
}

export function useLayout() {
  const [layout, setLayout] = useState([])
  const [widgets, setWidgets] = useState({})
  const [loaded, setLoaded] = useState(false)
  const saveTimer = useRef(null)

  useEffect(() => {
    storage.get(['lomutab_layout', 'lomutab_widgets']).then((data) => {
      if (data.lomutab_layout) setLayout(data.lomutab_layout)
      if (data.lomutab_widgets) setWidgets(data.lomutab_widgets)
      setLoaded(true)
    })
  }, [])

  function persist(newLayout, newWidgets) {
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      storage.set({ lomutab_layout: newLayout, lomutab_widgets: newWidgets })
    }, 300)
  }

  function addWidget(widgetId) {
    const descriptor = WIDGET_REGISTRY.find((w) => w.id === widgetId)
    const size = descriptor?.defaultSize ?? { w: 2, h: 2 }
    const instanceId = `${widgetId}-${Date.now()}`

    const newItem = {
      i: instanceId,
      x: 0,
      y: Infinity,
      w: size.w,
      h: size.h,
      minW: descriptor?.minSize?.w ?? 1,
      minH: descriptor?.minSize?.h ?? 1,
    }
    const newLayout = [...layout, newItem]
    const newWidgets = {
      ...widgets,
      [instanceId]: { widgetId, config: { ...(descriptor?.defaultConfig ?? {}) } },
    }
    setLayout(newLayout)
    setWidgets(newWidgets)
    persist(newLayout, newWidgets)
  }

  function removeWidget(instanceId) {
    const newLayout = layout.filter((item) => item.i !== instanceId)
    const newWidgets = { ...widgets }
    delete newWidgets[instanceId]
    setLayout(newLayout)
    setWidgets(newWidgets)
    persist(newLayout, newWidgets)
  }

  function updateWidgetConfig(instanceId, config) {
    const newWidgets = {
      ...widgets,
      [instanceId]: { ...widgets[instanceId], config },
    }
    setWidgets(newWidgets)
    persist(layout, newWidgets)
  }

  function onLayoutChange(newLayout) {
    setLayout(newLayout)
    persist(newLayout, widgets)
  }

  function applyPreset(preset) {
    const newLayout = []
    const newWidgets = {}
    preset.widgets.forEach((item) => {
      const descriptor = WIDGET_REGISTRY.find((w) => w.id === item.widgetId)
      if (!descriptor) return
      const instanceId = `${item.widgetId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
      newLayout.push({
        i: instanceId,
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
        minW: descriptor.minSize?.w ?? 1,
        minH: descriptor.minSize?.h ?? 1,
      })
      newWidgets[instanceId] = {
        widgetId: item.widgetId,
        config: { ...(descriptor.defaultConfig ?? {}), ...(item.config ?? {}) },
      }
    })
    setLayout(newLayout)
    setWidgets(newWidgets)
    persist(newLayout, newWidgets)
  }

  return { layout, widgets, loaded, addWidget, removeWidget, updateWidgetConfig, onLayoutChange, applyPreset }
}
