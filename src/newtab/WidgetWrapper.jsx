import React, { useState } from 'react'
import { X, Settings, GripVertical } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { getWidget } from '../widgets/registry'
import WidgetErrorBoundary from '../shared/WidgetErrorBoundary'

export default function WidgetWrapper({ instanceId, widgetId, config, onRemove, onConfigChange }) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [draftConfig, setDraftConfig] = useState(config)
  const [headerRight, setHeaderRight] = useState(null)

  const descriptor = getWidget(widgetId)

  function openSettings() {
    setDraftConfig(config)
    setSettingsOpen(true)
  }

  function saveSettings() {
    onConfigChange(draftConfig)
    setSettingsOpen(false)
  }

  return (
    <Card className="relative flex h-full w-full flex-col overflow-hidden" role="region" aria-label={descriptor?.name ?? widgetId}>
      {/* Always-visible header — drag handle lives here */}
      <div className="widget-drag-handle group/header flex h-8 shrink-0 cursor-grab items-center justify-between border-b px-3">
        <span className="text-xs font-medium text-muted-foreground truncate">
          {descriptor?.name ?? widgetId}
        </span>
        <div className="flex items-center gap-1">
          {headerRight}
          <div className="flex gap-1 opacity-0 transition-opacity group-hover/header:opacity-100">
            {descriptor?.settingsComponent && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={openSettings} aria-label="Widget settings">
                <Settings className="h-3 w-3" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onRemove} aria-label="Remove widget">
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </div>

      {/* Widget content */}
      <div className="min-h-0 flex-1">
        <WidgetErrorBoundary>
          {descriptor?.component ? (
            <React.Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Loading…
                </div>
              }
            >
              <descriptor.component
                config={config}
                onConfigChange={onConfigChange}
                instanceId={instanceId}
                setHeaderRight={setHeaderRight}
              />
            </React.Suspense>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              Unknown widget: {widgetId}
            </div>
          )}
        </WidgetErrorBoundary>
      </div>

      {/* Settings drawer */}
      {descriptor?.settingsComponent && (
        <Drawer open={settingsOpen} onOpenChange={setSettingsOpen} direction="right">
          <DrawerContent
            showHandle={false}
            className="inset-x-auto inset-y-0 right-0 mt-0 h-full w-96 rounded-none rounded-l-[10px] border-l flex flex-col"
          >
            <DrawerHeader>
              <DrawerTitle>{descriptor.name} Settings</DrawerTitle>
            </DrawerHeader>
            <div className="flex-1 overflow-y-auto p-4 pb-8">
              <React.Suspense fallback={<div className="text-sm text-muted-foreground">Loading…</div>}>
                <descriptor.settingsComponent config={draftConfig} onChange={setDraftConfig} instanceId={instanceId} />
              </React.Suspense>
            </div>
            <div className="flex justify-end gap-2 border-t p-4">
              <Button variant="outline" onClick={() => setSettingsOpen(false)}>Cancel</Button>
              <Button onClick={saveSettings}>Save</Button>
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </Card>
  )
}
