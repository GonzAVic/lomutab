import { useState, useEffect, useCallback, useRef } from 'react'
import { storage } from '@/shared/storage'

const BASE = 'https://finnhub.io/api/v1'
const QUOTES_CACHE_KEY = 'stocks_quotes_cache'
const CANDLES_CACHE_KEY = 'stocks_candles_cache'
const QUOTE_TTL = 60 * 1000         // 1 min minimum
const CANDLES_TTL = 24 * 60 * 60 * 1000 // 24h

async function fetchQuote(symbol, apiKey) {
  const res = await fetch(`${BASE}/quote?symbol=${encodeURIComponent(symbol)}&token=${apiKey}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

async function fetchCandles(symbol, apiKey) {
  const to = Math.floor(Date.now() / 1000)
  const from = to - 8 * 24 * 60 * 60 // 8 days ago
  const res = await fetch(
    `${BASE}/stock/candle?symbol=${encodeURIComponent(symbol)}&resolution=D&from=${from}&to=${to}&token=${apiKey}`
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

async function loadCachedQuotes() {
  const data = await storage.getLocal([QUOTES_CACHE_KEY])
  return data[QUOTES_CACHE_KEY] ?? {}
}

async function loadCachedCandles() {
  const data = await storage.getLocal([CANDLES_CACHE_KEY])
  return data[CANDLES_CACHE_KEY] ?? {}
}

export function useStocksData({ symbols = [], apiKey = '', refreshInterval = 60 }) {
  const [quotes, setQuotes] = useState({})
  const [candles, setCandles] = useState({})
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const intervalRef = useRef(null)

  const refresh = useCallback(async () => {
    if (!apiKey || !symbols.length) return
    setLoading(true)

    const [cachedQuotes, cachedCandles] = await Promise.all([loadCachedQuotes(), loadCachedCandles()])
    const now = Date.now()

    // Fetch quotes — always refresh if interval has elapsed, use cache otherwise
    const quoteResults = { ...cachedQuotes }
    await Promise.all(
      symbols.map(async (sym) => {
        const cached = cachedQuotes[sym]
        if (cached && now - cached.fetchedAt < QUOTE_TTL) return
        try {
          const data = await fetchQuote(sym, apiKey)
          quoteResults[sym] = { ...data, fetchedAt: now, error: null }
        } catch (e) {
          quoteResults[sym] = { ...(cachedQuotes[sym] ?? {}), error: e.message, fetchedAt: cached?.fetchedAt ?? now }
        }
      })
    )

    // Fetch candles — only if cache is stale (24h TTL)
    const candleResults = { ...cachedCandles }
    await Promise.all(
      symbols.map(async (sym) => {
        const cached = cachedCandles[sym]
        if (cached && now - cached.fetchedAt < CANDLES_TTL) return
        try {
          const data = await fetchCandles(sym, apiKey)
          const prices = data.s === 'ok' ? data.c : []
          candleResults[sym] = { prices, fetchedAt: now }
        } catch {
          candleResults[sym] = cached ?? { prices: [], fetchedAt: now }
        }
      })
    )

    await Promise.all([
      storage.setLocal({ [QUOTES_CACHE_KEY]: quoteResults }),
      storage.setLocal({ [CANDLES_CACHE_KEY]: candleResults }),
    ])

    setQuotes(quoteResults)
    setCandles(candleResults)
    setLastUpdated(Date.now())
    setLoading(false)
  }, [apiKey, symbols.join(','), refreshInterval]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load from cache immediately, then fetch fresh data
  useEffect(() => {
    if (!apiKey || !symbols.length) return
    Promise.all([loadCachedQuotes(), loadCachedCandles()]).then(([q, c]) => {
      setQuotes(q)
      setCandles(c)
    })
    refresh()
  }, [apiKey, symbols.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-refresh on interval
  useEffect(() => {
    if (!apiKey || !symbols.length) return
    if (intervalRef.current) clearInterval(intervalRef.current)
    intervalRef.current = setInterval(refresh, refreshInterval * 1000)
    return () => clearInterval(intervalRef.current)
  }, [refresh, refreshInterval, apiKey, symbols.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  return { quotes, candles, loading, lastUpdated, refresh }
}
