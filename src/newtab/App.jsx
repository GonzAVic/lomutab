import React, { useState } from 'react'
import { Plus, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useLayout, buildLayoutShareUrl } from './useLayout'
import GridLayout from './GridLayout'
import WidgetPicker from './WidgetPicker'
import PresetPicker from './PresetPicker'
import StatusBar from './StatusBar'
import SettingsDrawer from '@/settings/SettingsDrawer'
import { usePro } from '@/shared/ProContext'
import { getLimit } from '@/shared/plans'
import { useAppearance } from '@/shared/useAppearance'

const FREE_WIDGET_LIMIT = 6

export default function App() {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [skippedPreset, setSkippedPreset] = useState(false)
  const [shareLayoutCopied, setShareLayoutCopied] = useState(false)

  function handleShareLayout(name) {
    const url = buildLayoutShareUrl(layout, widgets, name)
    navigator.clipboard.writeText(url).catch(() => {})
    setShareLayoutCopied(true)
    setTimeout(() => setShareLayoutCopied(false), 2000)
  }
  const { layout, widgets, loaded, addWidget, removeWidget, updateWidgetConfig, onLayoutChange, applyPreset } = useLayout()
  const { isPro } = usePro()
  useAppearance() // ensures theme is applied and reactive from app root

  const gridFull = !isPro && layout.length >= FREE_WIDGET_LIMIT

  if (!loaded) return null

  const isEmpty = layout.length === 0

  return (
    <TooltipProvider>
      <div className="relative min-h-screen w-full bg-background">
        {isEmpty && !skippedPreset ? (
          <PresetPicker
            onSelect={(preset) => applyPreset(preset)}
            onSkip={() => setSkippedPreset(true)}
          />
        ) : isEmpty ? (
          <div className="flex h-screen items-center justify-center">
            <div className="text-center">
              <p className="mb-4 text-muted-foreground">Your dashboard is empty.</p>
              <Button onClick={() => setPickerOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add your first widget
              </Button>
            </div>
          </div>
        ) : (
          <GridLayout
            layout={layout}
            widgets={widgets}
            onLayoutChange={onLayoutChange}
            onRemove={removeWidget}
            onConfigChange={updateWidgetConfig}
          />
        )}

        {/* Fixed controls — bottom right */}
        <div className="fixed bottom-6 right-6 flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="outline"
                className="h-10 w-10 rounded-full shadow-md bg-background/80 backdrop-blur-sm"
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
              >
                <Settings className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Settings</TooltipContent>
          </Tooltip>

          {!isEmpty && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  className="h-10 w-10 rounded-full shadow-lg"
                  onClick={() => setPickerOpen(true)}
                  aria-label="Add widget"
                >
                  <Plus className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Add widget</TooltipContent>
            </Tooltip>
          )}
        </div>

        <WidgetPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onAdd={addWidget}
          gridFull={gridFull}
        />

        <SettingsDrawer
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          onApplyPreset={(preset) => { applyPreset(preset); setSettingsOpen(false) }}
          onShareLayout={handleShareLayout}
          shareLayoutCopied={shareLayoutCopied}
        />

        <StatusBar />
      </div>
    </TooltipProvider>
  )
}
