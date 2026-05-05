import React from 'react'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

function DurationInput({ label, value, onChange, min = 1, max = 120 }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value))))}
          className="h-8 w-16 text-center"
        />
        <span className="text-xs text-muted-foreground">min</span>
      </div>
    </div>
  )
}

export default function PomodoroSettings({ config, onChange }) {
  const {
    workDuration = 25,
    breakDuration = 5,
    longBreakDuration = 15,
    sessionsUntilLongBreak = 4,
    autoStart = false,
  } = config

  function set(key, value) {
    onChange({ ...config, [key]: value })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Durations</p>
        <DurationInput label="Focus" value={workDuration} onChange={(v) => set('workDuration', v)} />
        <DurationInput label="Short break" value={breakDuration} onChange={(v) => set('breakDuration', v)} />
        <DurationInput label="Long break" value={longBreakDuration} onChange={(v) => set('longBreakDuration', v)} />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Behavior</p>
        <DurationInput
          label="Sessions until long break"
          value={sessionsUntilLongBreak}
          onChange={(v) => set('sessionsUntilLongBreak', v)}
          min={1}
          max={10}
        />
        <div className="flex items-center justify-between">
          <label htmlFor="pomo-autostart" className="text-sm font-medium">Auto-start next session</label>
          <Switch
            id="pomo-autostart"
            checked={autoStart}
            onCheckedChange={(v) => set('autoStart', v)}
          />
        </div>
      </div>
    </div>
  )
}
