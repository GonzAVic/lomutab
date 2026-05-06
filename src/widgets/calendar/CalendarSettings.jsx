import React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function CalendarSettings({ config, onChange }) {
  const { startOnMonday = true } = config

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">First day of week</label>
      <Select
        value={startOnMonday ? 'monday' : 'sunday'}
        onValueChange={(v) => onChange({ ...config, startOnMonday: v === 'monday' })}
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="monday">Monday</SelectItem>
          <SelectItem value="sunday">Sunday</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
