import React from 'react'
import { Cpu, MemoryStick, Battery, BatteryCharging, Wifi, Signal, AlertTriangle } from 'lucide-react'
import { useSystemStats } from './useSystemStats'
import { cn } from '@/shared/utils'

function Dot() {
  return <span className="text-muted-foreground/20 select-none">·</span>
}

function StatItem({ icon: Icon, label, warn, className }) {
  return (
    <span className={cn('flex items-center gap-1', warn ? 'text-orange-400/80' : '', className)}>
      <Icon className="h-2.5 w-2.5 shrink-0" />
      <span>{label}</span>
    </span>
  )
}

function RamHoverCard({ memory, tabCount }) {
  const free = (parseFloat(memory.total) - parseFloat(memory.used)).toFixed(1)
  const isCritical = memory.pct > 85

  return (
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 pointer-events-none z-50
      opacity-0 group-hover/ram:opacity-100 transition-opacity duration-150">
      <div className="rounded-lg border bg-popover text-popover-foreground shadow-lg p-3 space-y-2.5">

        {/* Title */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold">System Memory</span>
          <span className={cn('text-xs font-bold tabular-nums', isCritical ? 'text-orange-500' : 'text-muted-foreground')}>
            {memory.pct}%
          </span>
        </div>

        {/* Bar */}
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all', isCritical ? 'bg-orange-500' : 'bg-primary')}
            style={{ width: `${memory.pct}%` }}
          />
        </div>

        {/* Numbers */}
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>{memory.used} GB used</span>
          <span>{free} GB free</span>
        </div>

        {/* Critical suggestion */}
        {isCritical && (
          <div className="flex items-start gap-1.5 rounded-md bg-orange-500/10 px-2 py-1.5 text-[10px] text-orange-600 dark:text-orange-400">
            <AlertTriangle className="h-3 w-3 shrink-0 mt-px" />
            <span>
              {tabCount !== null && tabCount > 10
                ? `${tabCount} open tabs may be contributing. Try closing some.`
                : 'Low memory. Consider closing unused applications.'}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default function StatusBar() {
  const { cpu, memory, battery, network, tabCount } = useSystemStats()

  return (
    <footer className="fixed bottom-2 left-1/2 -translate-x-1/2 z-10">
      <div className="flex items-center gap-2 text-[10px] text-muted-foreground/40 select-none">

        {cpu && (
          <>
            <StatItem icon={Cpu} label={`CPU ${cpu.pct}%`} warn={cpu.pct > 80} />
            <Dot />
          </>
        )}

        {memory && (
          <>
            {/* RAM stat with hover card */}
            <div className="relative group/ram cursor-default">
              <StatItem
                icon={MemoryStick}
                label={`RAM ${memory.used}/${memory.total} GB`}
                warn={memory.pct > 85}
                className="hover:text-muted-foreground/70 transition-colors"
              />
              <RamHoverCard memory={memory} tabCount={tabCount} />
            </div>
            <Dot />
          </>
        )}

        {battery && (
          <>
            <StatItem
              icon={battery.charging ? BatteryCharging : Battery}
              label={`${battery.level}%`}
              warn={!battery.charging && battery.level < 20}
            />
            <Dot />
          </>
        )}

        {network && (
          <>
            <StatItem
              icon={network === 'Offline' ? Signal : Wifi}
              label={network}
              warn={network === 'Offline'}
            />
            <Dot />
          </>
        )}

        <span>LomuTab</span>
      </div>
    </footer>
  )
}
