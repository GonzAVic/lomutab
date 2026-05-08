import React, { useState, useCallback, useRef } from 'react'
import { TrendingUp, RefreshCw, Plus, X, ChevronDown, ChevronUp, KeyRound } from 'lucide-react'
import { useStocksData } from './useStocksData'
import Sparkline from './Sparkline'
import { cn } from '@/shared/utils'
import { storage } from '@/shared/storage'

const STOCKS_CONFIG_KEY = 'stocks_sidepanel_config'
const MAX_FREE = 5
const DEFAULT_CONFIG = { apiKey: '', symbols: [], refreshInterval: 60 }

function fmt(n, decimals = 2) {
  if (n == null || isNaN(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function fmtLarge(n) {
  if (n == null || isNaN(n)) return '—'
  if (Math.abs(n) >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
  return fmt(n)
}

function useConfig() {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [ready, setReady] = useState(false)

  const load = useCallback(() => {
    storage.getLocal([STOCKS_CONFIG_KEY]).then((data) => {
      setConfig({ ...DEFAULT_CONFIG, ...(data[STOCKS_CONFIG_KEY] ?? {}) })
      setReady(true)
    })
  }, [])

  React.useEffect(() => { load() }, [load])

  const save = useCallback((next) => {
    setConfig(next)
    storage.setLocal({ [STOCKS_CONFIG_KEY]: next })
  }, [])

  return { config, save, ready }
}

function SetupView({ config, onSave }) {
  const [apiKey, setApiKey] = useState(config.apiKey)
  function submit() {
    if (!apiKey.trim()) return
    onSave({ ...config, apiKey: apiKey.trim() })
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <KeyRound className="h-8 w-8 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium">Finnhub API key required</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Free at{' '}
          <a href="https://finnhub.io" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            finnhub.io
          </a>{' '}
          — no credit card needed.
        </p>
      </div>
      <div className="w-full space-y-2">
        <input
          type="password"
          placeholder="Paste your API key…"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          onClick={submit}
          disabled={!apiKey.trim()}
          className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          Save key
        </button>
      </div>
    </div>
  )
}

function SymbolCard({ sym, quote, sparkPrices, expanded, onToggle }) {
  const price = quote?.c
  const change = quote?.d
  const changePct = quote?.dp
  const positive = change >= 0
  const closed = price === 0 && quote?.pc > 0

  return (
    <div
      className="rounded-xl border border-border bg-card p-3 cursor-pointer hover:border-primary/40 transition-colors"
      onClick={onToggle}
    >
      {/* Row 1 */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-bold flex-1 truncate">{sym}</span>
        {quote?.error ? (
          <span className="text-xs text-destructive">Error</span>
        ) : !quote ? (
          <span className="text-xs text-muted-foreground">Loading…</span>
        ) : (
          <>
            <div className="text-right">
              <p className="text-sm font-semibold tabular-nums">
                {closed ? <span className="text-muted-foreground">{fmt(quote.pc)}</span> : `$${fmtLarge(price)}`}
              </p>
              <p className={cn('text-xs tabular-nums', positive ? 'text-green-500' : 'text-red-500')}>
                {positive ? '+' : ''}{fmt(changePct)}%
              </p>
            </div>
            <Sparkline prices={sparkPrices} positive={positive} width={56} height={28} />
          </>
        )}
        {expanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
      </div>

      {/* Expanded detail */}
      {expanded && quote && !quote.error && (
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t pt-2.5 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Open</span>
            <span className="tabular-nums">${fmtLarge(quote.o)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Prev close</span>
            <span className="tabular-nums">${fmtLarge(quote.pc)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">High</span>
            <span className="tabular-nums text-green-500">${fmtLarge(quote.h)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Low</span>
            <span className="tabular-nums text-red-500">${fmtLarge(quote.l)}</span>
          </div>
          <div className="flex justify-between col-span-2">
            <span className="text-muted-foreground">Day change</span>
            <span className={cn('tabular-nums font-medium', positive ? 'text-green-500' : 'text-red-500')}>
              {positive ? '+' : ''}${fmt(change)} ({positive ? '+' : ''}{fmt(changePct)}%)
            </span>
          </div>
          {closed && (
            <div className="col-span-2">
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground font-medium">Market closed</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function StocksSidePanel() {
  const { config, save, ready } = useConfig()
  const { apiKey, symbols, refreshInterval } = config
  const { quotes, candles, loading, lastUpdated, refresh } = useStocksData({ symbols, apiKey, refreshInterval })

  const [newSymbol, setNewSymbol] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [showSettings, setShowSettings] = useState(false)

  const debounceRef = useRef(null)

  function toggleExpand(sym) {
    setExpanded((prev) => (prev === sym ? null : sym))
  }

  function addSymbol() {
    const sym = newSymbol.trim().toUpperCase()
    if (!sym || symbols.includes(sym) || symbols.length >= MAX_FREE) return
    save({ ...config, symbols: [...symbols, sym] })
    setNewSymbol('')
  }

  function removeSymbol(sym) {
    save({ ...config, symbols: symbols.filter((s) => s !== sym) })
    if (expanded === sym) setExpanded(null)
  }

  function handleNewSymbolKey(e) {
    if (e.key === 'Enter') addSymbol()
  }

  if (!ready) return null

  if (!apiKey) {
    return <SetupView config={config} onSave={save} />
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">Stocks</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={refresh}
            disabled={loading}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent transition-colors disabled:opacity-40"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          </button>
          <button
            onClick={() => setShowSettings((v) => !v)}
            className={cn(
              'rounded-lg px-2 py-1 text-xs transition-colors',
              showSettings ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'
            )}
          >
            {showSettings ? 'Done' : 'Settings'}
          </button>
        </div>
      </div>

      {showSettings ? (
        /* Settings panel */
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">API Key</label>
            <input
              type="password"
              placeholder="Finnhub API key"
              value={apiKey}
              onChange={(e) => save({ ...config, apiKey: e.target.value })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Refresh</label>
            <select
              value={String(refreshInterval)}
              onChange={(e) => save({ ...config, refreshInterval: Number(e.target.value) })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="60">Every minute</option>
              <option value="300">Every 5 minutes</option>
              <option value="900">Every 15 minutes</option>
              <option value="1800">Every 30 minutes</option>
            </select>
          </div>
          <p className="text-[10px] text-muted-foreground rounded-lg border border-border bg-muted/50 p-2">
            Market data may be delayed up to 15 minutes. Not financial advice.
          </p>
        </div>
      ) : (
        <>
          {/* Add symbol bar */}
          <div className="flex gap-2 border-b px-3 py-2 shrink-0">
            <input
              type="text"
              placeholder={symbols.length >= MAX_FREE ? `Max ${MAX_FREE} symbols` : 'Add symbol…'}
              value={newSymbol}
              onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
              onKeyDown={handleNewSymbolKey}
              disabled={symbols.length >= MAX_FREE}
              className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            />
            <button
              onClick={addSymbol}
              disabled={!newSymbol.trim() || symbols.length >= MAX_FREE}
              className="rounded-lg border border-input px-2.5 py-1.5 text-muted-foreground hover:bg-accent disabled:opacity-40 transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Symbol list */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {!symbols.length && (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <TrendingUp className="h-6 w-6 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">Type a ticker above to add it</p>
                <p className="text-xs text-muted-foreground">e.g. AAPL, SPY, BINANCE:BTCUSDT</p>
              </div>
            )}
            {symbols.map((sym) => (
              <div key={sym} className="relative group">
                <SymbolCard
                  sym={sym}
                  quote={quotes[sym]}
                  sparkPrices={candles[sym]?.prices ?? []}
                  expanded={expanded === sym}
                  onToggle={() => toggleExpand(sym)}
                />
                <button
                  onClick={(e) => { e.stopPropagation(); removeSymbol(sym) }}
                  className="absolute right-2 top-2 hidden group-hover:flex items-center justify-center rounded p-0.5 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Footer */}
          {lastUpdated && (
            <div className="shrink-0 border-t px-4 py-2">
              <p className="text-[10px] text-muted-foreground text-center">
                Updated {new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Data may be delayed 15 min
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
