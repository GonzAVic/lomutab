import React, { useState } from 'react'
import { Plus, Sun, Moon, Monitor } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useLayout } from './useLayout'
import { useAppearance } from '@/shared/useAppearance'
import GridLayout from './GridLayout'
import WidgetPicker from './WidgetPicker'

const MODES = [
  { value: 'light', icon: Sun, label: 'Light' },
  { value: 'dark', icon: Moon, label: 'Dark' },
  { value: 'system', icon: Monitor, label: 'System' },
]

export default function App() {
  const [pickerOpen, setPickerOpen] = useState(false)
  const { layout, widgets, loaded, addWidget, removeWidget, updateWidgetConfig, onLayoutChange } = useLayout()
  const { colorMode, setMode } = useAppearance()

  if (!loaded) return null

  const isEmpty = layout.length === 0

  return (
    <TooltipProvider>
      <div className="relative min-h-screen w-full bg-background">
        {isEmpty ? (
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
          {/* Theme toggle */}
          <div className="flex items-center rounded-full border bg-background/80 p-1 shadow backdrop-blur-sm">
            {MODES.map(({ value, icon: Icon, label }) => (
              <Tooltip key={value}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setMode(value)}
                    aria-label={label}
                    className={`rounded-full p-1.5 transition-colors ${
                      colorMode === value
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ))}
          </div>

          {/* Add widget */}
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
        />

        {/* Footer */}
        <footer className="fixed bottom-2 left-1/2 -translate-x-1/2">
          <p className="text-[10px] text-muted-foreground/40 select-none">
            LomuTab — free & open source
          </p>
        </footer>
      </div>
    </TooltipProvider>
  )
}
