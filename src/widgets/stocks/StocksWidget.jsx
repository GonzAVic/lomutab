import React from 'react'
import { TrendingUp, KeyRound, RefreshCw, PlusCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStocksData } from './useStocksData'
import Sparkline from './Sparkline'
import { cn } from '@/shared/utils'

function fmt(n, decimals = 2) {
  if (n == null || isNaN(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function SetupCard({ onOpenSettings }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
      <KeyRound className="h-8 w-8 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium">API key required</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Add your free Finnhub API key in settings to get started.
        </p>
      </div>
      <Button size="sm" onClick={onOpenSettings}>Open settings</Button>
    </div>
  )
}

function EmptySymbols({ onOpenSettings }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
      <PlusCircle className="h-7 w-7 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium">No symbols added</p>
        <p className="mt-1 text-xs text-muted-foreground">Add tickers in settings.</p>
      </div>
      <Button size="sm" variant="outline" onClick={onOpenSettings}>Open settings</Button>
    </div>
  )
}

export default function StocksWidget({ config = {}, onConfigChange }) {
  const { apiKey = '', symbols = [], refreshInterval = 60 } = config
  const { quotes, candles, loading, lastUpdated, refresh } = useStocksData({ symbols, apiKey, refreshInterval })

  if (!apiKey) {
    return <SetupCard onOpenSettings={() => onConfigChange?.({ ...config, _openSettings: Date.now() })} />
  }
  if (!symbols.length) {
    return <EmptySymbols onOpenSettings={() => onConfigChange?.({ ...config, _openSettings: Date.now() })} />
  }

  return (
    <div className="flex h-full flex-col p-2">
      {/* Header */}
      <div className="flex items-center justify-between px-1 pb-1 shrink-0">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">Stocks</span>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="rounded p-1 text-muted-foreground hover:bg-accent transition-colors disabled:opacity-40"
        >
          <RefreshCw className={cn('h-3 w-3', loading && 'animate-spin')} />
        </button>
      </div>

      {/* Rows */}
      <div className="flex-1 overflow-y-auto min-h-0 space-y-0.5">
        {symbols.map((sym) => {
          const q = quotes[sym]
          const sparkPrices = candles[sym]?.prices ?? []
          const price = q?.c
          const change = q?.d
          const changePct = q?.dp
          const positive = change >= 0
          const closed = price === 0 && q?.pc > 0

          return (
            <div key={sym} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-accent/50 transition-colors">
              {/* Symbol */}
              <span className="w-14 shrink-0 text-xs font-semibold tabular-nums truncate">{sym}</span>

              {/* Price */}
              <span className="flex-1 text-right text-xs tabular-nums font-medium">
                {q?.error ? (
                  <span className="text-destructive text-[10px]">Error</span>
                ) : !q ? (
                  <span className="text-muted-foreground text-[10px]">…</span>
                ) : closed ? (
                  <span className="text-muted-foreground">{fmt(q.pc)}</span>
                ) : (
                  `$${fmt(price)}`
                )}
              </span>

              {/* Change */}
              {q && !q.error && (
                <span className={cn('text-[10px] tabular-nums w-16 text-right shrink-0', positive ? 'text-green-500' : 'text-red-500')}>
                  {positive ? '+' : ''}{fmt(changePct)}%
                </span>
              )}

              {/* Sparkline */}
              <Sparkline prices={sparkPrices} positive={positive} width={48} height={20} />
            </div>
          )
        })}
      </div>

      {/* Footer */}
      {lastUpdated && (
        <p className="shrink-0 pt-1 text-center text-[9px] text-muted-foreground">
          Updated {new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Data may be delayed 15 min
        </p>
      )}
    </div>
  )
}
