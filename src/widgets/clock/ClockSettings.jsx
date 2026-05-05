import React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

const TIMEZONES = ['local', ...Intl.supportedValuesOf('timeZone')]

export default function ClockSettings({ config, onChange }) {
  const { timezone = 'local', format = '24h', showDate = true, showSeconds = true } = config

  function set(key, value) {
    onChange({ ...config, [key]: value })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Time format</label>
        <Select value={format} onValueChange={(v) => set('format', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="24h">24-hour</SelectItem>
            <SelectItem value="12h">12-hour (AM/PM)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Timezone</label>
        <Select value={timezone} onValueChange={(v) => set('timezone', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {TIMEZONES.map((tz) => (
              <SelectItem key={tz} value={tz}>
                {tz === 'local' ? 'Local (system)' : tz}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between">
        <label htmlFor="clock-show-date" className="text-sm font-medium">Show date</label>
        <Switch
          id="clock-show-date"
          checked={showDate}
          onCheckedChange={(v) => set('showDate', v)}
        />
      </div>

      <div className="flex items-center justify-between">
        <label htmlFor="clock-show-seconds" className="text-sm font-medium">Show seconds</label>
        <Switch
          id="clock-show-seconds"
          checked={showSeconds}
          onCheckedChange={(v) => set('showSeconds', v)}
        />
      </div>
    </div>
  )
}
