import React, { useState } from 'react'
import { Pipette, Copy, Check, Trash2 } from 'lucide-react'
import { cn } from '@/shared/utils'

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return { r, g, b }
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h, s, l = (max + min) / 2
  if (max === min) { h = s = 0 } else {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break
      case g: h = ((b - r) / d + 2) / 6; break
      default: h = ((r - g) / d + 4) / 6
    }
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  }
}

function formatColor(hex, fmt) {
  const { r, g, b } = hexToRgb(hex)
  if (fmt === 'hex') return hex.toUpperCase()
  if (fmt === 'rgb') return `rgb(${r}, ${g}, ${b})`
  const { h, s, l } = rgbToHsl(r, g, b)
  return `hsl(${h}, ${s}%, ${l}%)`
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }
  return (
    <button onClick={copy} className="rounded p-1 hover:bg-muted transition-colors">
      {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
    </button>
  )
}

export default function ColorPicker() {
  const [history, setHistory] = useState([])
  const [picking, setPicking] = useState(false)
  const [fmt, setFmt] = useState('hex')

  async function pick() {
    if (!window.EyeDropper) return
    setPicking(true)
    try {
      const dropper = new EyeDropper()
      const result = await dropper.open()
      setHistory(prev => {
        const hex = result.sRGBHex.toLowerCase()
        if (prev[0]?.hex === hex) return prev
        return [{ hex, id: Date.now() }, ...prev].slice(0, 20)
      })
    } catch {
      // user cancelled
    } finally {
      setPicking(false)
    }
  }

  const supported = typeof window !== 'undefined' && 'EyeDropper' in window

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Color Picker</p>
          <p className="text-[10px] text-muted-foreground">Pick from any pixel on screen</p>
        </div>
        <button
          onClick={pick}
          disabled={!supported || picking}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
            picking
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground',
            !supported && 'opacity-40 cursor-not-allowed'
          )}
        >
          <Pipette className="h-3.5 w-3.5" />
          {picking ? 'Picking…' : 'Pick color'}
        </button>
      </div>

      {/* Format toggle */}
      {history.length > 0 && (
        <div className="flex gap-1 border-b px-4 py-1.5 shrink-0">
          {['hex', 'rgb', 'hsl'].map(f => (
            <button
              key={f}
              onClick={() => setFmt(f)}
              className={cn(
                'rounded px-2 py-0.5 text-[10px] font-mono font-medium uppercase transition-colors',
                fmt === f ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
              )}
            >
              {f}
            </button>
          ))}
          <button
            onClick={() => setHistory([])}
            className="ml-auto rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
            title="Clear history"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Color history */}
      <div className="flex-1 overflow-y-auto">
        {!supported && (
          <div className="flex h-full items-center justify-center px-4">
            <p className="text-xs text-muted-foreground text-center">EyeDropper API not available in this browser</p>
          </div>
        )}

        {supported && history.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs text-muted-foreground text-center">
              Click "Pick color" then click<br/>any pixel on screen
            </p>
          </div>
        )}

        {history.map((entry) => {
          const formatted = formatColor(entry.hex, fmt)
          const { r, g, b } = hexToRgb(entry.hex)
          const lightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255
          const textColor = lightness > 0.6 ? '#000000' : '#ffffff'

          return (
            <div
              key={entry.id}
              className="group flex items-center gap-3 px-4 py-2.5 border-b last:border-0 hover:bg-muted/30 transition-colors"
            >
              {/* Swatch */}
              <div
                className="h-8 w-8 shrink-0 rounded-lg border shadow-sm"
                style={{ background: entry.hex }}
              />

              {/* Value */}
              <span className="flex-1 font-mono text-xs">{formatted}</span>

              {/* Copy */}
              <CopyButton text={formatted} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
