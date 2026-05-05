import React, { useState } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { cn } from '@/shared/utils'

const CATEGORIES = {
  Length: {
    units: ['km', 'm', 'cm', 'mm', 'mi', 'ft', 'in', 'yd'],
    toBase: { km: 1000, m: 1, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048, in: 0.0254, yd: 0.9144 },
  },
  Weight: {
    units: ['kg', 'g', 'mg', 'lb', 'oz'],
    toBase: { kg: 1000, g: 1, mg: 0.001, lb: 453.592, oz: 28.3495 },
  },
  Temperature: {
    units: ['°C', '°F', 'K'],
    toBase: null,
  },
}

function convertTemp(value, from, to) {
  let celsius
  if (from === '°C') celsius = value
  else if (from === '°F') celsius = (value - 32) * 5 / 9
  else celsius = value - 273.15

  if (to === '°C') return celsius
  if (to === '°F') return celsius * 9 / 5 + 32
  return celsius + 273.15
}

function convert(value, from, to, category) {
  const num = parseFloat(value)
  if (isNaN(num)) return ''
  if (from === to) return String(num)

  if (category === 'Temperature') {
    const result = convertTemp(num, from, to)
    return String(parseFloat(result.toPrecision(10)))
  }

  const { toBase } = CATEGORIES[category]
  const base = num * toBase[from]
  const result = base / toBase[to]
  return String(parseFloat(result.toPrecision(10)))
}

export default function UnitConverter() {
  const [category, setCategory] = useState('Length')
  const [fromUnit, setFromUnit] = useState('km')
  const [toUnit, setToUnit] = useState('m')
  const [input, setInput] = useState('')

  function handleCategoryChange(cat) {
    setCategory(cat)
    const units = CATEGORIES[cat].units
    setFromUnit(units[0])
    setToUnit(units[1])
    setInput('')
  }

  const result = input !== '' ? convert(input, fromUnit, toUnit, category) : ''

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      {/* Category selector */}
      <div className="flex gap-1 rounded-lg bg-muted p-1">
        {Object.keys(CATEGORIES).map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategoryChange(cat)}
            className={cn(
              'flex-1 rounded-md py-1 text-xs font-medium transition-colors',
              category === cat ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex flex-1 flex-col justify-center gap-4">
        {/* From */}
        <div className="space-y-1.5">
          <Select value={fromUnit} onValueChange={setFromUnit}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES[category].units.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            placeholder="0"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="text-right text-lg font-semibold tabular-nums"
          />
        </div>

        <div className="text-center text-xs text-muted-foreground">↓</div>

        {/* To */}
        <div className="space-y-1.5">
          <Select value={toUnit} onValueChange={setToUnit}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES[category].units.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex h-9 items-center justify-end rounded-md border bg-muted/30 px-3">
            <span className="text-lg font-semibold tabular-nums text-foreground">
              {result !== '' ? result : <span className="text-muted-foreground">—</span>}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
