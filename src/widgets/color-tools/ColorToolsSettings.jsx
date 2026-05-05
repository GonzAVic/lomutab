import React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function ColorToolsSettings({ config, onChange }) {
  const { paletteSize = 10, copyFormat = 'hex' } = config

  function set(key, value) {
    onChange({ ...config, [key]: value })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Copy format</label>
        <Select value={copyFormat} onValueChange={(v) => set('copyFormat', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hex">HEX (#6366f1)</SelectItem>
            <SelectItem value="rgb">RGB (rgb(99, 102, 241))</SelectItem>
            <SelectItem value="hsl">HSL (hsl(239, 84%, 67%))</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Max palette size</label>
        <Select value={String(paletteSize)} onValueChange={(v) => set('paletteSize', Number(v))}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[5, 8, 10, 15, 20].map((n) => (
              <SelectItem key={n} value={String(n)}>{n} colors</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
