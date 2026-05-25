import React, { useState } from 'react'
import { Lock } from 'lucide-react'
import { cn } from '@/shared/utils'
import { usePro } from '@/shared/ProContext'
import FontInspector from './FontInspector'
import SpacingInspector from './SpacingInspector'
import MetaInspector from './MetaInspector'
import BreakpointViewer from './BreakpointViewer'
import ColorPicker from './ColorPicker'
import { PLANS } from '@/shared/plans'

const TABS = [
  { id: 'font',        label: 'Font',        pro: false },
  { id: 'spacing',     label: 'Spacing',     pro: true  },
  { id: 'meta',        label: 'Meta',        pro: true  },
  { id: 'breakpoints', label: 'Breakpoints', pro: true  },
  { id: 'colors',      label: 'Colors',      pro: false },
]

export default function InspectorSidePanel({ currentTab }) {
  const [activeTab, setActiveTab] = useState('font')
  const { isPro } = usePro()
  const tabId = currentTab?.id ?? null

  function handleTabClick(tab) {
    if (tab.pro && !isPro) return
    setActiveTab(tab.id)
  }

  return (
    <div className="flex h-full flex-col">
      {/* Sub-tab bar */}
      <div className="flex border-b px-3 shrink-0">
        {TABS.map(tab => {
          const locked = tab.pro && !isPro
          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab)}
              title={locked ? 'Pro feature — upgrade to unlock' : undefined}
              className={cn(
                'flex items-center gap-1 px-3 py-2.5 text-xs font-medium transition-colors border-b-2 -mb-px',
                locked
                  ? 'border-transparent text-muted-foreground/50 cursor-default'
                  : activeTab === tab.id
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
              {locked && <Lock className="h-2.5 w-2.5" />}
            </button>
          )
        })}
      </div>

      {/* Active tool */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'font'        && <FontInspector tabId={tabId} />}
        {activeTab === 'spacing'     && isPro && <SpacingInspector tabId={tabId} />}
        {activeTab === 'meta'        && isPro && <MetaInspector tabId={tabId} currentTab={currentTab} />}
        {activeTab === 'breakpoints' && isPro && <BreakpointViewer tabId={tabId} currentTab={currentTab} />}
        {activeTab === 'colors'      && <ColorPicker />}
      </div>

      {/* Upgrade prompt when locked tab is active (shouldn't happen but safety net) */}
      {TABS.find(t => t.id === activeTab)?.pro && !isPro && (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <Lock className="h-5 w-5 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">This tool is available on Pro.</p>
          <button
            onClick={() => window.open(PLANS.pro.lemonsqueezy.monthlyUrl, '_blank')}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
          >
            Upgrade to Pro
          </button>
        </div>
      )}
    </div>
  )
}
