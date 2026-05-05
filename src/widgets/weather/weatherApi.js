import axios from 'axios'
import { storage } from '@/shared/storage'

const BASE = 'https://api.openweathermap.org/data/2.5/weather'
const CACHE_TTL = 10 * 60 * 1000 // 10 minutes

export async function fetchWeather({ apiKey, city, lat, lon, units }) {
  const params = { appid: apiKey, units }
  if (lat && lon) {
    params.lat = lat
    params.lon = lon
  } else {
    params.q = city
  }
  const { data } = await axios.get(BASE, { params })
  return data
}

export async function getWeather({ instanceId, apiKey, city, lat, lon, units }) {
  const cacheKey = `weather_cache_${instanceId}`
  const cached = await storage.getLocal([cacheKey])
  const entry = cached[cacheKey]

  if (entry && Date.now() - entry.cachedAt < CACHE_TTL) {
    return entry.data
  }

  const data = await fetchWeather({ apiKey, city, lat, lon, units })
  await storage.setLocal({ [cacheKey]: { data, cachedAt: Date.now() } })
  return data
}
