import React, { useState, useEffect, useCallback } from 'react'
import { KeyRound, RefreshCw, Wind, Droplets, Thermometer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getWeather } from './weatherApi'

function SetupCard({ onOpenSettings }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
      <KeyRound className="h-8 w-8 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium">API key required</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Add your OpenWeatherMap API key in settings to get started.
        </p>
      </div>
      <Button size="sm" onClick={onOpenSettings}>Open settings</Button>
    </div>
  )
}

function WeatherIcon({ icon, description }) {
  return (
    <img
      src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
      alt={description}
      width={64}
      height={64}
      className="h-16 w-16"
    />
  )
}

export default function WeatherWidget({ config, instanceId, onConfigChange }) {
  const { apiKey, city, lat, lon, units = 'metric' } = config
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    if (!apiKey) return
    setLoading(true)
    setError(null)
    try {
      const data = await getWeather({ instanceId, apiKey, city, lat, lon, units })
      setWeather(data)
    } catch (e) {
      setError(e.response?.data?.message ?? 'Failed to fetch weather.')
    } finally {
      setLoading(false)
    }
  }, [instanceId, apiKey, city, lat, lon, units])

  useEffect(() => { load() }, [load])

  if (!apiKey) {
    return <SetupCard onOpenSettings={() => onConfigChange({ ...config, _openSettings: Date.now() })} />
  }

  if (loading && !weather) {
    return (
      <div className="flex h-full items-center justify-center">
        <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <Button size="sm" variant="outline" onClick={load}>Retry</Button>
      </div>
    )
  }

  if (!weather) return null

  const unitSymbol = units === 'metric' ? '°C' : '°F'
  const windUnit = units === 'metric' ? 'm/s' : 'mph'

  return (
    <div className="flex h-full flex-col p-3">
      {/* Location + refresh */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {weather.name}, {weather.sys.country}
        </p>
        <button
          onClick={load}
          disabled={loading}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Main temp + icon */}
      <div className="flex flex-1 items-center justify-between">
        <div>
          <p className="text-5xl font-bold tabular-nums">
            {Math.round(weather.main.temp)}{unitSymbol}
          </p>
          <p className="mt-1 text-sm capitalize text-muted-foreground">
            {weather.weather[0].description}
          </p>
        </div>
        <WeatherIcon icon={weather.weather[0].icon} description={weather.weather[0].description} />
      </div>

      {/* Stats row */}
      <div className="flex justify-between border-t pt-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Thermometer className="h-3 w-3" />
          <span>Feels {Math.round(weather.main.feels_like)}{unitSymbol}</span>
        </div>
        <div className="flex items-center gap-1">
          <Droplets className="h-3 w-3" />
          <span>{weather.main.humidity}%</span>
        </div>
        <div className="flex items-center gap-1">
          <Wind className="h-3 w-3" />
          <span>{weather.wind.speed} {windUnit}</span>
        </div>
      </div>
    </div>
  )
}
