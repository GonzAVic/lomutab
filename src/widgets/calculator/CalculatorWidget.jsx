import React, { useState } from 'react'
import { cn } from '@/shared/utils'
import Calculator from './Calculator'
import UnitConverter from './UnitConverter'

const MODES = ['Calculator', 'Convert']

export default function CalculatorWidget() {
  const [mode, setMode] = useState('Calculator')

  return (
    <div className="flex h-full flex-col">
      {/* Mode toggle */}
      <div className="flex gap-1 border-b px-2 pt-2 pb-0">
        {MODES.map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn(
              'px-3 pb-2 text-xs font-medium transition-colors border-b-2 -mb-px',
              mode === m
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-hidden">
        {mode === 'Calculator' ? <Calculator /> : <UnitConverter />}
      </div>
    </div>
  )
}
