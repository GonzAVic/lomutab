import React, { useState, useEffect, useCallback } from 'react'
import { Zap, Loader2 } from 'lucide-react'
import { cn } from '@/shared/utils'
import { useTriggersStore } from './useTriggersStore'

const METHOD_COLORS = {
  GET:    'bg-blue-500/10 text-blue-500',
  POST:   'bg-green-500/10 text-green-500',
  PUT:    'bg-amber-500/10 text-amber-500',
  PATCH:  'bg-orange-500/10 text-orange-500',
  DELETE: 'bg-red-500/10 text-red-500',
}

function relativeTime(ts) {
  if (!ts) return null
  const diff = Math.floor((Date.now() - ts) / 1000)
  if (diff < 5)  return 'just now'
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  return `${Math.floor(diff / 3600)}h ago`
}

function interpolate(str) {
  if (!str) return str
  const now = new Date()
  return str
    .replace(/\{\{date\}\}/g, now.toISOString().slice(0, 10))
    .replace(/\{\{datetime\}\}/g, now.toISOString())
    .replace(/\{\{timestamp\}\}/g, String(Date.now()))
}

const STATUS_KEY = (instanceId) => `http_triggers_status_${instanceId}`

export default function HttpTriggersWidget({ config, instanceId }) {
  const { selectedIds = [] } = config
  const { triggers: allTriggers } = useTriggersStore()
  const triggers = allTriggers.filter((t) => selectedIds.includes(t.id))

  const [firing, setFiring] = useState({})
  const [statuses, setStatuses] = useState({})

  useEffect(() => {
    chrome.storage.local.get([STATUS_KEY(instanceId)], (data) => {
      setStatuses(data[STATUS_KEY(instanceId)] ?? {})
    })
  }, [instanceId])

  const fire = useCallback((trigger) => {
    if (firing[trigger.id]) return
    setFiring((f) => ({ ...f, [trigger.id]: true }))

    const body = trigger.body ? interpolate(trigger.body) : undefined

    chrome.runtime.sendMessage(
      { type: 'LOMU_HTTP_TRIGGER', url: trigger.url, method: trigger.method, headers: trigger.headers, body },
      (response) => {
        const entry = {
          ok: response?.ok ?? false,
          status: response?.status ?? null,
          error: response?.error ?? null,
          ts: Date.now(),
        }
        setStatuses((prev) => {
          const next = { ...prev, [trigger.id]: entry }
          chrome.storage.local.set({ [STATUS_KEY(instanceId)]: next })
          return next
        })
        setFiring((f) => { const n = { ...f }; delete n[trigger.id]; return n })
      }
    )
  }, [firing, instanceId])

  if (!allTriggers.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
        <Zap className="h-6 w-6 text-muted-foreground/40" />
        <p className="text-xs text-muted-foreground">No triggers yet.<br />Open settings to add one.</p>
      </div>
    )
  }

  if (!triggers.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
        <Zap className="h-6 w-6 text-muted-foreground/40" />
        <p className="text-xs text-muted-foreground">No triggers selected.<br />Open settings to choose.</p>
      </div>
    )
  }

  return (
    <div className="grid h-full gap-2 p-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', alignContent: 'start' }}>
      {triggers.map((t) => {
        const s = statuses[t.id]
        const isLoading = !!firing[t.id]

        return (
          <button
            key={t.id}
            onClick={() => fire(t)}
            disabled={isLoading}
            className={cn(
              'flex flex-col items-start gap-1 rounded-lg border bg-card p-2.5 text-left transition-all',
              'hover:border-primary/40 hover:shadow-sm active:scale-[0.97]',
              isLoading && 'opacity-70 cursor-not-allowed',
              s && (s.ok ? 'border-green-500/20' : 'border-red-500/20')
            )}
          >
            <div className="flex w-full items-start justify-between gap-1">
              <span className="text-xs font-semibold leading-tight text-foreground line-clamp-2 flex-1">
                {t.label || 'Trigger'}
              </span>
              {isLoading
                ? <Loader2 className="h-3 w-3 shrink-0 animate-spin text-muted-foreground" />
                : <Zap className="h-3 w-3 shrink-0 text-muted-foreground/40" />
              }
            </div>

            <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-semibold', METHOD_COLORS[t.method] ?? METHOD_COLORS.POST)}>
              {t.method}
            </span>

            {s && (
              <span className={cn('mt-auto text-[10px] leading-none', s.ok ? 'text-green-500' : 'text-red-500')}>
                {s.ok ? `${s.status} · ${relativeTime(s.ts)}` : `Error · ${relativeTime(s.ts)}`}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
