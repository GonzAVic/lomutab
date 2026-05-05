import React, { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'

dayjs.extend(utc)
dayjs.extend(timezone)

function getNow(tz) {
  return tz === 'local' ? dayjs() : dayjs().tz(tz)
}

export default function ClockWidget({ config }) {
  const { timezone: tz = 'local', format = '24h', showDate = true, showSeconds = true } = config
  const [now, setNow] = useState(() => getNow(tz))

  useEffect(() => {
    setNow(getNow(tz))
    const id = setInterval(() => setNow(getNow(tz)), 1000)
    return () => clearInterval(id)
  }, [tz])

  const timeFormat =
    format === '12h'
      ? showSeconds ? 'h:mm:ss A' : 'h:mm A'
      : showSeconds ? 'HH:mm:ss' : 'HH:mm'

  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 select-none p-3">
      <p className="text-5xl font-bold tabular-nums tracking-tight leading-none">
        {now.format(timeFormat)}
      </p>
      {showDate && (
        <p className="mt-1 text-sm text-muted-foreground">
          {now.format('dddd, MMMM D')}
        </p>
      )}
      {tz !== 'local' && (
        <p className="text-xs text-muted-foreground/50">{tz}</p>
      )}
    </div>
  )
}
