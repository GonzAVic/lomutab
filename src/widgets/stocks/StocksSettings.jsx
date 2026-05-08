import React, { useState } from 'react'
import { X, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const MAX_FREE = 5

export default function StocksSettings({ config, onChange }) {
  const { apiKey = '', symbols = [], refreshInterval = 60 } = config
  const [newSymbol, setNewSymbol] = useState('')

  function set(key, value) {
    onChange({ ...config, [key]: value })
  }

  function addSymbol() {
    const sym = newSymbol.trim().toUpperCase()
    if (!sym || symbols.includes(sym) || symbols.length >= MAX_FREE) return
    onChange({ ...config, symbols: [...symbols, sym] })
    setNewSymbol('')
  }

  function removeSymbol(sym) {
    onChange({ ...config, symbols: symbols.filter((s) => s !== sym) })
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') addSymbol()
  }

  return (
    <div className="space-y-5">
      {/* API Key */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Finnhub API key</label>
        <Input
          type="password"
          placeholder="Paste your API key…"
          value={apiKey}
          onChange={(e) => set('apiKey', e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Free at{' '}
          <a
            href="https://finnhub.io"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            finnhub.io
          </a>{' '}
          → API keys (no credit card required)
        </p>
      </div>

      {/* Symbols */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Symbols</label>
          <span className="text-xs text-muted-foreground">{symbols.length} / {MAX_FREE}</span>
        </div>

        {/* Current symbols */}
        <div className="flex flex-wrap gap-1.5">
          {symbols.map((sym) => (
            <span
              key={sym}
              className="flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium"
            >
              {sym}
              <button
                onClick={() => removeSymbol(sym)}
                className="text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {symbols.length === 0 && (
            <p className="text-xs text-muted-foreground">No symbols yet.</p>
          )}
        </div>

        {/* Add symbol */}
        <div className="flex gap-2">
          <Input
            placeholder="AAPL, BTC-USD, SPY…"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={symbols.length >= MAX_FREE}
          />
          <Button
            size="icon"
            variant="outline"
            onClick={addSymbol}
            disabled={!newSymbol.trim() || symbols.length >= MAX_FREE}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {symbols.length >= MAX_FREE && (
          <p className="text-xs text-muted-foreground">Maximum {MAX_FREE} symbols on the free plan.</p>
        )}
        <p className="text-[10px] text-muted-foreground">
          Use Finnhub format for crypto: <code className="bg-muted px-1 rounded">BINANCE:BTCUSDT</code>
        </p>
      </div>

      {/* Refresh interval */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Refresh interval</label>
        <Select value={String(refreshInterval)} onValueChange={(v) => set('refreshInterval', Number(v))}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="60">Every minute</SelectItem>
            <SelectItem value="300">Every 5 minutes</SelectItem>
            <SelectItem value="900">Every 15 minutes</SelectItem>
            <SelectItem value="1800">Every 30 minutes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Disclaimer */}
      <p className="rounded-lg border border-border bg-muted/50 p-2.5 text-[10px] text-muted-foreground leading-relaxed">
        Market data may be delayed up to 15 minutes. Not financial advice.
      </p>
    </div>
  )
}
