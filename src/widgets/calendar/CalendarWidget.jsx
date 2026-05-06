import React, { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/utils'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function getCalendarDays(year, month, startOnMonday) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrev = new Date(year, month, 0).getDate()

  // Offset: if startOnMonday, shift Sunday (0) to end
  const offset = startOnMonday ? (firstDay === 0 ? 6 : firstDay - 1) : firstDay

  const days = []

  // Previous month padding
  for (let i = offset - 1; i >= 0; i--) {
    days.push({ day: daysInPrev - i, currentMonth: false })
  }

  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    days.push({ day: d, currentMonth: true })
  }

  // Next month padding
  const remaining = 42 - days.length
  for (let d = 1; d <= remaining; d++) {
    days.push({ day: d, currentMonth: false })
  }

  return days
}

export default function CalendarWidget({ config }) {
  const { startOnMonday = true } = config
  const today = new Date()
  const [viewYear, setViewYear] = useState(today.getFullYear())
  const [viewMonth, setViewMonth] = useState(today.getMonth())

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }

  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  const days = getCalendarDays(viewYear, viewMonth, startOnMonday)
  const weekDays = startOnMonday
    ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
    : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

  const isToday = (day, currentMonth) =>
    currentMonth &&
    day === today.getDate() &&
    viewMonth === today.getMonth() &&
    viewYear === today.getFullYear()

  return (
    <div className="flex h-full flex-col p-3 gap-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={prevMonth}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-sm font-semibold">
          {MONTHS[viewMonth]} {viewYear}
        </span>
        <button
          onClick={nextMonth}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Grid */}
      <div className="flex-1">
        <div className="grid grid-cols-7 gap-y-0.5">
          {/* Week day headers */}
          {weekDays.map((d) => (
            <div key={d} className="pb-1 text-center text-[10px] font-semibold uppercase text-muted-foreground">
              {d}
            </div>
          ))}

          {/* Days */}
          {days.map((item, i) => (
            <div
              key={i}
              className={cn(
                'flex items-center justify-center rounded-full text-xs aspect-square',
                item.currentMonth ? 'text-foreground' : 'text-muted-foreground/30',
                isToday(item.day, item.currentMonth) && 'bg-primary text-primary-foreground font-bold'
              )}
            >
              {item.day}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
