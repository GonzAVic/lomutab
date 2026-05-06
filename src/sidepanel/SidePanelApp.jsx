import React, { useState, useEffect, Suspense } from 'react'
import { WIDGET_REGISTRY } from '../widgets/registry'
import { useAppearance } from '../shared/useAppearance'
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '../components/ui/tooltip'
import * as Icons from 'lucide-react'

const SIDE_PANEL_WIDGETS = WIDGET_REGISTRY.filter((w) => w.sidePanelComponent)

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
  const { colorMode, setMode } = useAppearance()
  const [activeId, setActiveId] = useState(SIDE_PANEL_WIDGETS[0]?.id ?? null)
  const currentTab = useCurrentTab()

  const activeWidget = SIDE_PANEL_WIDGETS.find((w) => w.id === activeId)
  const SidePanelComponent = activeWidget?.sidePanelComponent ?? null

  if (SIDE_PANEL_WIDGETS.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center p-6 text-center text-sm text-muted-foreground">
        No widgets available in side panel yet.
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className="flex h-screen flex-col bg-background text-foreground">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3 shrink-0">
          <span className="text-sm font-semibold text-primary">LomuTab</span>
        </div>

        {/* Widget selector — icon-only with tooltips, scales to any number of widgets */}
        <div className="flex gap-1 border-b px-3 py-2 shrink-0">
          {SIDE_PANEL_WIDGETS.map((w) => {
            const Icon = Icons[w.icon] ?? Icons.LayoutGrid
            const isActive = w.id === activeId
            return (
              <Tooltip key={w.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setActiveId(w.id)}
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

        {/* Active widget */}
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
