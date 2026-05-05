import React, { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

dayjs.extend(utc)
dayjs.extend(timezone)

function getTime(tz) {
  return dayjs().tz(tz)
}

function dayOffset(tz) {
  const localDay = dayjs().startOf('day')
  const tzDay = dayjs().tz(tz).startOf('day')
  const diff = tzDay.diff(localDay, 'day')
  if (diff === 0) return null
  return diff > 0 ? `+${diff}d` : `${diff}d`
}

export default function WorldClockWidget({ config }) {
  const { clocks = [], format = '24h' } = config
  const [, setTick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const timeFormat = format === '12h' ? 'h:mm A' : 'HH:mm'

  if (clocks.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-sm text-muted-foreground text-center">
          No timezones added yet. Open settings to add some.
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col divide-y overflow-y-auto">
      {clocks.map((clock, i) => {
        const now = getTime(clock.timezone)
        const offset = dayOffset(clock.timezone)
        return (
          <div key={i} className="flex items-center justify-between px-4 py-2.5 min-h-[48px]">
            <span className="text-sm font-medium truncate mr-2">{clock.label}</span>
            <div className="flex items-baseline gap-1.5 shrink-0">
              {offset && (
                <span className="text-xs text-muted-foreground">{offset}</span>
              )}
              <span className="text-base tabular-nums font-semibold">
                {now.format(timeFormat)}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
