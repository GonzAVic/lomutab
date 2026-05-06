import React, { useState, useEffect, useCallback } from 'react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/shared/utils'
import { inspectPage } from './usePageInspector'

const TAILWIND = [
  { name: 'xs', min: 0,    max: 639,  label: '< sm',   color: 'bg-slate-200 dark:bg-slate-700' },
  { name: 'sm', min: 640,  max: 767,  label: '640px',  color: 'bg-blue-200 dark:bg-blue-900' },
  { name: 'md', min: 768,  max: 1023, label: '768px',  color: 'bg-violet-200 dark:bg-violet-900' },
  { name: 'lg', min: 1024, max: 1279, label: '1024px', color: 'bg-indigo-200 dark:bg-indigo-900' },
  { name: 'xl', min: 1280, max: 1535, label: '1280px', color: 'bg-pink-200 dark:bg-pink-900' },
  { name: '2xl',min: 1536, max: Infinity, label: '1536px', color: 'bg-rose-200 dark:bg-rose-900' },
]

function getViewport() {
  return { width: window.innerWidth, height: window.innerHeight }
}

export default function BreakpointViewer({ tabId, currentTab }) {
  const [viewport, setViewport] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetch = useCallback(async () => {
    if (!tabId) return
    setLoading(true)
    const result = await inspectPage(tabId, getViewport)
    setViewport(result)
    setLoading(false)
  }, [tabId])

  useEffect(() => { fetch() }, [fetch])

  const isRestricted = currentTab?.url?.startsWith('chrome://')
  const active = viewport ? TAILWIND.find(b => viewport.width >= b.min && viewport.width <= b.max) : null

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Breakpoints</p>
          <p className="text-[10px] text-muted-foreground">Tailwind CSS</p>
        </div>
        <button
          onClick={fetch}
          disabled={loading || isRestricted}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium bg-muted text-muted-foreground hover:bg-accent hover:text-foreground transition-colors disabled:opacity-40"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {isRestricted && (
          <p className="text-xs text-muted-foreground text-center pt-8">Not available on Chrome pages</p>
        )}

        {viewport && !isRestricted && (
          <>
            {/* Current viewport */}
            <div className="rounded-xl border bg-muted/30 p-4 text-center">
              <p className="font-mono text-2xl font-bold tracking-tight">
                {viewport.width}
                <span className="text-muted-foreground text-sm font-normal"> px</span>
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{viewport.width} × {viewport.height}</p>
              {active && (
                <span className={cn('mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-semibold', active.color)}>
                  {active.name}
                </span>
              )}
            </div>

            {/* Breakpoint scale */}
            <div className="space-y-1.5">
              {TAILWIND.map(bp => {
                const isCurrent = active?.name === bp.name
                return (
                  <div
                    key={bp.name}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                      isCurrent ? bp.color : 'hover:bg-muted/50'
                    )}
                  >
                    <span className={cn('w-8 font-mono text-xs font-bold', isCurrent ? '' : 'text-muted-foreground')}>
                      {bp.name}
                    </span>
                    <span className="text-xs text-muted-foreground flex-1">{bp.label}</span>
                    {isCurrent && (
                      <span className="text-[10px] font-medium text-foreground">← current</span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Progress bar */}
            <div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.min((viewport.width / 1920) * 100, 100)}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground text-right">of 1920px reference</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
