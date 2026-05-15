import React, { useState, useEffect, Suspense } from 'react'
import { WIDGET_REGISTRY } from '../widgets/registry'
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '../components/ui/tooltip'
import * as Icons from 'lucide-react'
import { useSidePanelModules } from '../shared/useSidePanelModules'
import { useAppearance } from '../shared/useAppearance'

const ALL_SIDE_PANEL_WIDGETS = WIDGET_REGISTRY.filter((w) => w.sidePanelComponent)
const LAST_VIEW_KEY = 'sidepanel_last_view'

function useCurrentTab() {
  const [tab, setTab] = useState(null)

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([t]) => {
      if (t) setTab({ id: t.id, url: t.url, title: t.title, favIconUrl: t.favIconUrl })
    })

    const listener = (tabId, changeInfo, t) => {
      if (changeInfo.status === 'complete') {
        chrome.tabs.query({ active: true, currentWindow: true }, ([active]) => {
          if (active?.id === tabId) {
            setTab({ id: active.id, url: active.url, title: active.title, favIconUrl: active.favIconUrl })
          }
        })
      }
    }
    chrome.tabs.onUpdated.addListener(listener)
    chrome.tabs.onActivated.addListener(() => {
      chrome.tabs.query({ active: true, currentWindow: true }, ([active]) => {
        if (active) setTab({ id: active.id, url: active.url, title: active.title, favIconUrl: active.favIconUrl })
      })
    })
    return () => chrome.tabs.onUpdated.removeListener(listener)
  }, [])

  return tab
}

export default function SidePanelApp() {
  const [activeId, setActiveId] = useState(null)
  const currentTab = useCurrentTab()
  const { isEnabled } = useSidePanelModules()
  useAppearance()

  const SIDE_PANEL_WIDGETS = ALL_SIDE_PANEL_WIDGETS.filter((w) => isEnabled(w.id))

  useEffect(() => {
    chrome.storage.local.get([LAST_VIEW_KEY], (data) => {
      const saved = data[LAST_VIEW_KEY]
      const valid = SIDE_PANEL_WIDGETS.find((w) => w.id === saved)?.id
      setActiveId(valid ?? SIDE_PANEL_WIDGETS[0]?.id ?? null)
    })
  }, [])

  // If active view gets disabled, fall back to first available
  useEffect(() => {
    if (activeId && !SIDE_PANEL_WIDGETS.find((w) => w.id === activeId)) {
      setActiveId(SIDE_PANEL_WIDGETS[0]?.id ?? null)
    }
  }, [SIDE_PANEL_WIDGETS.map((w) => w.id).join(',')])

  function handleSetActiveId(id) {
    setActiveId(id)
    chrome.storage.local.set({ [LAST_VIEW_KEY]: id })
  }

  const activeWidget = SIDE_PANEL_WIDGETS.find((w) => w.id === activeId)
  const SidePanelComponent = activeWidget?.sidePanelComponent ?? null

  return (
    <TooltipProvider>
      <div className="flex h-screen flex-col bg-background text-foreground">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3 shrink-0">
          <span className="text-sm font-semibold text-primary">LomuTab</span>
        </div>

        {/* Tool selector */}
        <div className="flex items-center gap-1 border-b px-3 py-2 shrink-0">
          {SIDE_PANEL_WIDGETS.map((w) => {
            const Icon = Icons[w.icon] ?? Icons.LayoutGrid
            const isActive = w.id === activeId
            return (
              <Tooltip key={w.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => handleSetActiveId(w.id)}
                    aria-label={w.name}
                    className={`flex items-center justify-center rounded-lg p-2 transition-colors ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{w.name}</TooltipContent>
              </Tooltip>
            )
          })}
        </div>

        {/* Active view */}
        <div className="flex-1 overflow-hidden">
          {SidePanelComponent && (
            <Suspense fallback={
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Loading…
              </div>
            }>
              <SidePanelComponent currentTab={currentTab} />
            </Suspense>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}
