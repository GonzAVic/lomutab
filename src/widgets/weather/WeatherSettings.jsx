import React, { useState } from 'react'
import { MapPin } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function WeatherSettings({ config, onChange }) {
  const { apiKey = '', city = '', units = 'metric' } = config
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState(null)

  function set(key, value) {
    onChange({ ...config, [key]: value })
  }

  function useGeolocation() {
    setLocating(true)
    setGeoError(null)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        onChange({ ...config, lat: coords.latitude, lon: coords.longitude, city: '' })
        setLocating(false)
      },
      () => {
        setGeoError('Could not get location. Check browser permissions.')
        setLocating(false)
      }
    )
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">OpenWeatherMap API key</label>
        <Input
          type="password"
          placeholder="Paste your API key…"
          value={apiKey}
          onChange={(e) => set('apiKey', e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Free at openweathermap.org → API keys
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">City</label>
        <Input
          placeholder="e.g. London, Mexico City"
          value={city}
          onChange={(e) => onChange({ ...config, city: e.target.value, lat: undefined, lon: undefined })}
        />
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={useGeolocation}
          disabled={locating}
        >
          <MapPin className="mr-1.5 h-3.5 w-3.5" />
          {locating ? 'Locating…' : 'Use my location instead'}
        </Button>
        {geoError && <p className="text-xs text-destructive">{geoError}</p>}
        {config.lat && !city && (
          <p className="text-xs text-muted-foreground">
            Using GPS: {config.lat.toFixed(2)}, {config.lon.toFixed(2)}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Units</label>
        <Select value={units} onValueChange={(v) => set('units', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="metric">Metric (°C, m/s)</SelectItem>
            <SelectItem value="imperial">Imperial (°F, mph)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
