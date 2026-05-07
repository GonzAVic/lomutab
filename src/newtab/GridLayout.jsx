import React from 'react'
import RGL, { WidthProvider } from 'react-grid-layout/legacy'
import WidgetWrapper from './WidgetWrapper'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'

const Grid = WidthProvider(RGL)

export default function GridLayout({ layout, widgets, onLayoutChange, onRemove, onConfigChange }) {
  return (
    <Grid
      className="layout min-h-screen"
      layout={layout}
      cols={12}
      rowHeight={80}
      margin={[12, 12]}
      containerPadding={[12, 12]}
      draggableHandle=".widget-drag-handle"
      onLayoutChange={(newLayout) => onLayoutChange(newLayout)}
      isResizable
      isDraggable
    >
      {layout.map((item) => {
        const meta = widgets[item.i]
        if (!meta) return null
        return (
          <div key={item.i}>
            <WidgetWrapper
              instanceId={item.i}
              widgetId={meta.widgetId}
              config={meta.config}
              onRemove={() => onRemove(item.i)}
              onConfigChange={(config) => onConfigChange(item.i, config)}
            />
          </div>
        )
      })}
    </Grid>
  )
}
