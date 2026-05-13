import React, { useState, useCallback } from 'react'
import { Copy, Check, Plus, X, Share2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/shared/utils'
import { hexToRgb, rgbToHex, rgbToHsl, hslToRgb, formatColor } from './colorUtils'

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <button
      onClick={copy}
      className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      title={`Copy ${text}`}
    >
      {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
    </button>
  )
}

function ColorInput({ label, value, onChange, max, ...props }) {
  return (
    <div className="flex items-center gap-1">
      <span className="w-5 text-center text-[10px] font-semibold text-muted-foreground">{label}</span>
      <Input
        type="number"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(Math.min(max, Math.max(0, Number(e.target.value))))}
        className="h-7 w-full text-center text-xs"
        {...props}
      />
    </div>
  )
}

function SharePaletteButton({ palette }) {
  const [copied, setCopied] = useState(false)

  function share() {
    const payload = JSON.stringify({ type: 'palette', colors: palette })
    const encoded = btoa(unescape(encodeURIComponent(payload)))
    const url = `https://lomutab.com/share?k=palette#p=${encoded}`
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <button
      onClick={share}
      title="Copy share link"
      className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {copied ? <Check className="h-3 w-3 text-green-500" /> : <Share2 className="h-3 w-3" />}
    </button>
  )
}

export default function ColorToolsWidget({ config, onConfigChange }) {
  const { palette = [], copyFormat = 'hex' } = config
  const [hex, setHex] = useState('#6366f1')
  const [copied, setCopied] = useState(false)

  const rgb = hexToRgb(hex)
  const hsl = rgbToHsl(rgb)

  const updateFromRgb = useCallback((newRgb) => {
    setHex(rgbToHex(newRgb))
  }, [])

  const updateFromHsl = useCallback((newHsl) => {
    setHex(rgbToHex(hslToRgb(newHsl)))
  }, [])

  function updateHexInput(val) {
    const clean = val.startsWith('#') ? val : '#' + val
    if (/^#[0-9a-fA-F]{6}$/.test(clean)) setHex(clean)
  }

  function addToPalette() {
    if (palette.includes(hex)) return
    const maxSize = config.paletteSize ?? 10
    const next = [hex, ...palette].slice(0, maxSize)
    onConfigChange({ ...config, palette: next })
  }

  function removeFromPalette(color) {
    onConfigChange({ ...config, palette: palette.filter((c) => c !== color) })
  }

  function copyColor(color) {
    navigator.clipboard.writeText(formatColor(color, copyFormat))
    setCopied(color)
    setTimeout(() => setCopied(false), 1500)
  }

  const displayValue = formatColor(hex, copyFormat)

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      {/* Picker + preview */}
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border shadow-sm">
          <div className="absolute inset-0" style={{ backgroundColor: hex }} />
          <input
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
        <div className="flex flex-1 items-center gap-1">
          <Input
            value={hex}
            onChange={(e) => updateHexInput(e.target.value)}
            className="h-8 font-mono text-sm uppercase"
            maxLength={7}
          />
          <CopyButton text={displayValue} />
        </div>
        <button
          onClick={addToPalette}
          className="rounded-lg border p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title="Save to palette"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* RGB */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">RGB</span>
          <CopyButton text={`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`} />
        </div>
        <div className="grid grid-cols-3 gap-1">
          <ColorInput label="R" value={rgb.r} max={255} onChange={(v) => updateFromRgb({ ...rgb, r: v })} />
          <ColorInput label="G" value={rgb.g} max={255} onChange={(v) => updateFromRgb({ ...rgb, g: v })} />
          <ColorInput label="B" value={rgb.b} max={255} onChange={(v) => updateFromRgb({ ...rgb, b: v })} />
        </div>
      </div>

      {/* HSL */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">HSL</span>
          <CopyButton text={`hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`} />
        </div>
        <div className="grid grid-cols-3 gap-1">
          <ColorInput label="H" value={hsl.h} max={360} onChange={(v) => updateFromHsl({ ...hsl, h: v })} />
          <ColorInput label="S" value={hsl.s} max={100} onChange={(v) => updateFromHsl({ ...hsl, s: v })} />
          <ColorInput label="L" value={hsl.l} max={100} onChange={(v) => updateFromHsl({ ...hsl, l: v })} />
        </div>
      </div>

      {/* Palette */}
      {palette.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Palette</span>
            <SharePaletteButton palette={palette} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {palette.map((color) => (
              <div key={color} className="group relative">
                <button
                  onClick={() => copyColor(color)}
                  title={color}
                  className="h-7 w-7 rounded-md border shadow-sm transition-transform hover:scale-110"
                  style={{ backgroundColor: color }}
                />
                {copied === color && (
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 rounded bg-foreground px-1 py-0.5 text-[9px] text-background">
                    copied
                  </div>
                )}
                <button
                  onClick={() => removeFromPalette(color)}
                  className="absolute -right-1 -top-1 hidden h-3.5 w-3.5 items-center justify-center rounded-full bg-destructive text-destructive-foreground group-hover:flex"
                >
                  <X className="h-2 w-2" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
