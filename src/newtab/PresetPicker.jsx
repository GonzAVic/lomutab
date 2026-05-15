import React from 'react'
import { PRESETS } from './presets'

export default function PresetPicker({ onSelect, onSkip }) {
  return (
    <div className="flex h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Pick a starter layout</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Choose a preset to get going instantly. You can change anything afterwards.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onSelect(preset)}
              className="group flex flex-col gap-3 rounded-xl border bg-card p-4 text-left transition-all hover:border-primary hover:shadow-sm"
            >
              <span className="text-2xl">{preset.emoji}</span>
              <div>
                <p className="text-sm font-semibold">{preset.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground leading-snug">
                  {preset.description}
                </p>
              </div>
              <div className="mt-auto flex flex-wrap gap-1">
                {preset.widgets.map((w) => (
                  <span
                    key={w.widgetId}
                    className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium capitalize text-muted-foreground"
                  >
                    {w.widgetId.replace(/-/g, ' ')}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={onSkip}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Start from scratch
          </button>
        </div>
      </div>
    </div>
  )
}
