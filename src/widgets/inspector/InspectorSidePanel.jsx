import React, { useState } from 'react'
import { cn } from '@/shared/utils'
import FontInspector from './FontInspector'
import SpacingInspector from './SpacingInspector'
import MetaInspector from './MetaInspector'
import BreakpointViewer from './BreakpointViewer'
import ColorPicker from './ColorPicker'

const TABS = [
  { id: 'font',       label: 'Font' },
  { id: 'spacing',    label: 'Spacing' },
  { id: 'meta',       label: 'Meta' },
  { id: 'breakpoints',label: 'Breakpoints' },
  { id: 'colors',     label: 'Colors' },
]

export default function InspectorSidePanel({ currentTab }) {
  const [activeTab, setActiveTab] = useState('font')
  const tabId = currentTab?.id ?? null

  return (
    <div className="flex h-full flex-col">
      {/* Sub-tab bar */}
      <div className="flex border-b px-3 shrink-0">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-3 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px',
              activeTab === tab.id
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active tool */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'font'        && <FontInspector tabId={tabId} />}
        {activeTab === 'spacing'     && <SpacingInspector tabId={tabId} />}
        {activeTab === 'meta'        && <MetaInspector tabId={tabId} currentTab={currentTab} />}
        {activeTab === 'breakpoints' && <BreakpointViewer tabId={tabId} currentTab={currentTab} />}
        {activeTab === 'colors'      && <ColorPicker />}
      </div>
    </div>
  )
}
