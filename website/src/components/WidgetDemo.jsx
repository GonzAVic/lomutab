import React, { useState } from 'react'
import ClockWidget from '@/widgets/clock/ClockWidget'
import PomodoroWidget from '@/widgets/pomodoro/PomodoroWidget'
import ColorToolsWidget from '@/widgets/color-tools/ColorToolsWidget'

const TABS = [
  {
    id: 'clock',
    label: 'Clock',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
    ),
    config: { timezone: 'local', format: '24h', showDate: true, showSeconds: false },
    Widget: ClockWidget,
  },
  {
    id: 'pomodoro',
    label: 'Pomodoro',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
      </svg>
    ),
    config: { workDuration: 25, breakDuration: 5, longBreakDuration: 15, sessionsUntilLongBreak: 4 },
    Widget: PomodoroWidget,
  },
  {
    id: 'color-tools',
    label: 'Color Tools',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/>
        <circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/>
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>
      </svg>
    ),
    config: { palette: ['#6366f1', '#f43f5e', '#34d399', '#fb923c'], copyFormat: 'hex', paletteSize: 10 },
    Widget: ColorToolsWidget,
  },
]

export default function WidgetDemo() {
  const [activeTab, setActiveTab] = useState('clock')
  const [configs, setConfigs] = useState(
    Object.fromEntries(TABS.map((t) => [t.id, t.config]))
  )

  const active = TABS.find((t) => t.id === activeTab)

  function handleConfigChange(id, next) {
    setConfigs((prev) => ({ ...prev, [id]: next }))
  }

  return (
    <div className="widget-demo-root">
      {/* Tab bar */}
      <div className="widget-demo-tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`widget-demo-tab ${activeTab === tab.id ? 'active' : ''}`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Widget frame */}
      <div className="widget-demo-frame dark">
        {/* Fake titlebar */}
        <div className="widget-demo-titlebar">
          <div className="widget-demo-dots">
            <span /><span /><span />
          </div>
          <span className="widget-demo-name">{active.label}</span>
        </div>

        {/* Live widget */}
        <div className="widget-demo-body">
          {TABS.map((tab) => (
            <div key={tab.id} style={{ display: activeTab === tab.id ? 'flex' : 'none', height: '100%', flexDirection: 'column' }}>
              <tab.Widget
                config={configs[tab.id]}
                onConfigChange={(next) => handleConfigChange(tab.id, next)}
              />
            </div>
          ))}
        </div>
      </div>

      <p className="widget-demo-caption">
        Fully interactive — try clicking Play, picking a color, or watching the clock tick live.
      </p>
    </div>
  )
}
