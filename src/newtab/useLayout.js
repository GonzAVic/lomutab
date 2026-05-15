import { useState, useEffect, useRef } from 'react'
import { storage } from '../shared/storage'
import { WIDGET_REGISTRY } from '../widgets/registry'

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
