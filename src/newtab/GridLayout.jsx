import React from 'react'
import { Responsive, WidthProvider } from 'react-grid-layout/legacy'
import WidgetWrapper from './WidgetWrapper'
import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'

const ResponsiveGrid = WidthProvider(Responsive)

export default function GridLayout({ layout, widgets, onLayoutChange, onRemove, onConfigChange }) {
  return (
    <ResponsiveGrid
      className="layout min-h-screen"
      layouts={{ lg: layout }}
      breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      cols={{ lg: 12, md: 10, sm: 6 }}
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
    </ResponsiveGrid>
  )
}
