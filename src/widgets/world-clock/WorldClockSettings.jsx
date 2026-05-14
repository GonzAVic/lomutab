import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import ProGate from '@/shared/ProGate'
import { usePro } from '@/shared/ProContext'

const TIMEZONES = Intl.supportedValuesOf('timeZone')

const PRESETS = [
  { label: 'New York', timezone: 'America/New_York' },
  { label: 'London', timezone: 'Europe/London' },
  { label: 'Paris', timezone: 'Europe/Paris' },
  { label: 'Dubai', timezone: 'Asia/Dubai' },
  { label: 'Tokyo', timezone: 'Asia/Tokyo' },
  { label: 'Sydney', timezone: 'Australia/Sydney' },
  { label: 'Los Angeles', timezone: 'America/Los_Angeles' },
  { label: 'Chicago', timezone: 'America/Chicago' },
  { label: 'São Paulo', timezone: 'America/Sao_Paulo' },
  { label: 'Mexico City', timezone: 'America/Mexico_City' },
]

export default function WorldClockSettings({ config, onChange }) {
  const { clocks = [], format = '24h' } = config
  const { isPro } = usePro()
  const [newLabel, setNewLabel] = useState('')
  const [newTz, setNewTz] = useState('')

  function set(key, value) {
    onChange({ ...config, [key]: value })
  }

  function addClock() {
    if (!newTz) return
    if (!isPro && clocks.length >= 3) return
    const label = newLabel.trim() || newTz.split('/').pop().replace(/_/g, ' ')
    set('clocks', [...clocks, { label, timezone: newTz }])
    setNewLabel('')
    setNewTz('')
  }

  function addPreset(preset) {
    if (clocks.some((c) => c.timezone === preset.timezone)) return
    if (!isPro && clocks.length >= 3) return
    set('clocks', [...clocks, preset])
  }

  function removeClock(index) {
    set('clocks', clocks.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      {/* Format */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Time format</label>
        <Select value={format} onValueChange={(v) => set('format', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="24h">24-hour</SelectItem>
            <SelectItem value="12h">12-hour (AM/PM)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Current clocks */}
      {clocks.length > 0 && (
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Your clocks</label>
          <div className="space-y-1">
            {clocks.map((clock, i) => (
              <div key={i} className="flex items-center justify-between rounded-md border px-3 py-2">
                <div>
                  <p className="text-sm font-medium">{clock.label}</p>
                  <p className="text-xs text-muted-foreground">{clock.timezone}</p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => removeClock(i)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upgrade prompt when free limit reached */}
      <ProGate feature="worldclock:max" label="World Clock" variant="inline" count={clocks.length}>
        <span />
      </ProGate>

      {/* Add custom */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Add timezone</label>
        <Select value={newTz} onValueChange={setNewTz}>
          <SelectTrigger>
            <SelectValue placeholder="Select timezone…" />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {TIMEZONES.map((tz) => (
              <SelectItem key={tz} value={tz}>{tz}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          placeholder="Label (optional, e.g. Home)"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addClock()}
        />
        <Button className="w-full" size="sm" onClick={addClock} disabled={!newTz}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          Add
        </Button>
      </div>

      {/* Presets */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Quick add</label>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const added = clocks.some((c) => c.timezone === p.timezone)
            return (
              <button
                key={p.timezone}
                onClick={() => addPreset(p)}
                disabled={added}
                className="rounded-full border px-2.5 py-0.5 text-xs transition-colors hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
