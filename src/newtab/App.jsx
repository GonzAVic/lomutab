import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useLayout } from './useLayout'
import GridLayout from './GridLayout'
import WidgetPicker from './WidgetPicker'

export default function App() {
  const [pickerOpen, setPickerOpen] = useState(false)
  const { layout, widgets, loaded, addWidget, removeWidget, updateWidgetConfig, onLayoutChange } =
    useLayout()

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

        {/* Add widget button — fixed bottom-right */}
        {!isEmpty && (
          <div className="fixed bottom-6 right-6">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  className="h-12 w-12 rounded-full shadow-lg"
                  onClick={() => setPickerOpen(true)}
                  aria-label="Add widget"
                >
                  <Plus className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Add widget</TooltipContent>
            </Tooltip>
          </div>
        )}

        <WidgetPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          onAdd={addWidget}
        />
      </div>
    </TooltipProvider>
  )
}
