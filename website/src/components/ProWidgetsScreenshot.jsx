import React, { useRef, useState, useEffect } from 'react'
import ColorToolsWidget from '@/widgets/color-tools/ColorToolsWidget'
import WeatherWidget from '@/widgets/weather/WeatherWidget'
import StocksWidget from '@/widgets/stocks/StocksWidget'
import TabManagerWidget from '@/widgets/tab-manager/TabManagerWidget'

const SCALE = 0.5
const W = 1280
const H = 800

// ── Mock data (same as ProWidgetsAccordion) ───────────────────────────────────
const MOCK_WEATHER = {
  name: 'San Francisco',
  sys: { country: 'US' },
  main: { temp: 18, feels_like: 16, humidity: 72 },
  weather: [{ description: 'partly cloudy', icon: '02d' }],
  wind: { speed: 4.2 },
}
const MOCK_QUOTES = {
  AAPL: { c: 189.30, dp:  1.24, d:  2.32, h: 191.05, l: 187.50, o: 188.00, pc: 186.98, fetchedAt: Date.now(), error: null },
  MSFT: { c: 415.60, dp: -0.38, d: -1.59, h: 418.20, l: 413.10, o: 417.30, pc: 417.19, fetchedAt: Date.now(), error: null },
  NVDA: { c: 875.40, dp:  2.11, d: 18.10, h: 880.00, l: 860.00, o: 862.50, pc: 857.30, fetchedAt: Date.now(), error: null },
}
const MOCK_CANDLES = {
  AAPL: { prices: [183, 185, 184, 187, 186, 189, 189], fetchedAt: Date.now() },
  MSFT: { prices: [410, 412, 416, 414, 418, 415, 416], fetchedAt: Date.now() },
  NVDA: { prices: [840, 850, 855, 862, 870, 868, 875], fetchedAt: Date.now() },
}
const DEMO_TABS = [
  { id: 1, url: 'https://github.com/anthropics/claude-code',        title: 'claude-code — GitHub',      favIconUrl: 'https://github.com/favicon.ico' },
  { id: 2, url: 'https://github.com/anthropics/anthropic-sdk-js',   title: 'anthropic-sdk-js — GitHub', favIconUrl: 'https://github.com/favicon.ico' },
  { id: 3, url: 'https://linear.app/team/board',                    title: 'Sprint Board — Linear',     favIconUrl: '' },
  { id: 4, url: 'https://linear.app/team/inbox',                    title: 'Inbox — Linear',            favIconUrl: '' },
  { id: 5, url: 'https://figma.com/file/abc/DS',                    title: 'Design System — Figma',     favIconUrl: '' },
  { id: 6, url: 'https://vercel.com/dashboard',                     title: 'Dashboard — Vercel',        favIconUrl: '' },
]

function setupMocks() {
  window.chrome = window.chrome || {}
  if (!window.chrome.tabs) {
    window.chrome.tabs = {
      query:   (_o, cb)  => setTimeout(() => cb(DEMO_TABS), 0),
      remove:  () => {}, update: () => {}, highlight: () => {},
      onUpdated:   { addListener: () => {}, removeListener: () => {} },
      onRemoved:   { addListener: () => {}, removeListener: () => {} },
      onActivated: { addListener: () => {}, removeListener: () => {} },
    }
  }

  if (!window.__lomuFetchMocked) {
    window.__lomuFetchMocked = true
    const _orig = window.fetch
    window.fetch = (input, ...args) => {
      const url = typeof input === 'string' ? input : input?.url ?? ''
      if (url.includes('openweathermap.org')) {
        return Promise.resolve(new Response(JSON.stringify(MOCK_WEATHER), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      }
      if (url.includes('finnhub.io')) {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }))
      }
      return _orig(input, ...args)
    }
  }

  if (!window.__lomuXHRMocked) {
    window.__lomuXHRMocked = true
    const NativeXHR = window.XMLHttpRequest
    class PatchedXHR {
      constructor() {
        this._real = null; this._intercepted = false; this.readyState = 0; this.status = 0
        this.statusText = ''; this.responseText = ''; this.response = null; this.responseType = ''
        this.responseURL = ''; this.timeout = 0; this.withCredentials = false
        this.upload = { addEventListener: () => {}, removeEventListener: () => {} }
        this.onreadystatechange = null; this.onload = null; this.onerror = null; this.ontimeout = null; this.onloadend = null
      }
      open(method, url) {
        if (url.includes('openweathermap.org')) { this._intercepted = true; this.readyState = 1 }
        else { this._real = new NativeXHR(); this._real.open(method, url) }
      }
      setRequestHeader(n, v) { this._real?.setRequestHeader(n, v) }
      getAllResponseHeaders() { return this._intercepted ? 'content-type: application/json\r\n' : (this._real?.getAllResponseHeaders() ?? '') }
      getResponseHeader(n) { if (this._intercepted) return n.toLowerCase() === 'content-type' ? 'application/json' : null; return this._real?.getResponseHeader(n) ?? null }
      send(body) {
        if (this._intercepted) {
          const text = JSON.stringify(MOCK_WEATHER)
          setTimeout(() => {
            this.readyState = 4; this.status = 200; this.statusText = 'OK'
            this.responseText = text; this.response = this.responseType === 'json' ? MOCK_WEATHER : text
            this.responseURL = 'https://api.openweathermap.org/data/2.5/weather'
            this.onreadystatechange?.call(this); this.onload?.call(this); this.onloadend?.call(this)
          }, 150)
          return
        }
        if (this._real) {
          if (this.responseType) this._real.responseType = this.responseType
          if (this.timeout)      this._real.timeout = this.timeout
          this._real.withCredentials = this.withCredentials
          this._real.onreadystatechange = () => {
            this.readyState = this._real.readyState
            if (this._real.readyState === 4) {
              this.status = this._real.status; this.statusText = this._real.statusText
              this.responseURL = this._real.responseURL
              try { this.responseText = this._real.responseText } catch {}
              try { this.response = this._real.response } catch {}
            }
            this.onreadystatechange?.call(this)
          }
          this._real.onload = () => this.onload?.call(this)
          this._real.onerror = () => this.onerror?.call(this)
          this._real.ontimeout = () => this.ontimeout?.call(this)
          this._real.onloadend = () => this.onloadend?.call(this)
          this._real.send(body)
        }
      }
      abort() { this._real?.abort() }
      addEventListener(t, h, o) { this._real?.addEventListener(t, h, o) }
      removeEventListener(t, h, o) { this._real?.removeEventListener(t, h, o) }
    }
    ;[['UNSENT',0],['OPENED',1],['HEADERS_RECEIVED',2],['LOADING',3],['DONE',4]].forEach(([k,v]) => Object.defineProperty(PatchedXHR, k, { value: v }))
    window.XMLHttpRequest = PatchedXHR
  }

  try {
    localStorage.setItem('stocks_quotes_cache',  JSON.stringify(MOCK_QUOTES))
    localStorage.setItem('stocks_candles_cache', JSON.stringify(MOCK_CANDLES))
  } catch {}
}

// ── Widget cell ───────────────────────────────────────────────────────────────
function Cell({ title, children, style }) {
  return (
    <div style={{
      background: 'hsl(240 10% 7%)',
      border: '1px solid hsl(240 6% 14%)',
      borderRadius: 12,
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
      ...style,
    }}>
      <div style={{ height: 36, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px', borderBottom: '1px solid hsl(240 6% 14%)', fontSize: 12, fontWeight: 600, color: 'hsl(240 5% 65%)', flexShrink: 0 }}>
        <span>{title}</span>
        <span style={{ fontSize: 9, fontWeight: 700, color: '#6366f1', background: 'rgba(99,102,241,0.12)', padding: '2px 6px', borderRadius: 4, letterSpacing: '0.05em' }}>PRO</span>
      </div>
      <div style={{ flex: 1, overflow: 'hidden' }}>{children}</div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ProWidgetsScreenshot({ label = 'Screenshot 4 — Pro Widgets', filename = 'lomutab-screenshot-4-prowidgets.png' }) {
  const wrapRef = useRef(null)
  const innerRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [colorConfig, setColorConfig] = useState({ palette: ['#6366f1','#f43f5e','#34d399','#fb923c'], copyFormat: 'hex', paletteSize: 10 })

  useEffect(() => {
    setupMocks()
    setReady(true)
  }, [])

  async function download() {
    if (downloading || !innerRef.current || !wrapRef.current) return
    setDownloading(true)
    try {
      const { default: html2canvas } = await import('html2canvas')
      const inner = innerRef.current
      const wrap = wrapRef.current

      wrap.style.width = `${W}px`
      wrap.style.height = `${H}px`
      wrap.style.overflow = 'visible'
      inner.style.transform = 'none'
      await new Promise(r => setTimeout(r, 300))

      const canvas = await html2canvas(inner, { width: W, height: H, scale: 1, useCORS: true, backgroundColor: null, logging: false })

      inner.style.transform = `scale(${SCALE})`
      wrap.style.width = `${W * SCALE}px`
      wrap.style.height = `${H * SCALE}px`
      wrap.style.overflow = 'hidden'

      const link = document.createElement('a')
      link.download = filename
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (e) { console.error(e) }
    setDownloading(false)
  }

  const gap = 10, pad = 12
  const rows = ['1fr', '1fr']
  const cols = ['1fr', '1fr']

  return (
    <div className="asset-card">
      <div className="asset-card-header">
        <div>
          <p className="asset-label">{label}</p>
          <p className="asset-meta">1280 × 800 px · PNG</p>
        </div>
        <button className="asset-download-btn" onClick={download} disabled={!ready || downloading}>
          {downloading
            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
            : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          }
          {downloading ? 'Rendering…' : 'Download PNG'}
        </button>
      </div>

      <div ref={wrapRef} style={{ width: W * SCALE, height: H * SCALE, overflow: 'hidden', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 40px rgba(0,0,0,0.4)', flexShrink: 0 }}>
        <div ref={innerRef} style={{ width: W, height: H, transform: `scale(${SCALE})`, transformOrigin: 'top left', background: 'hsl(240 10% 4%)', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, system-ui, sans-serif' }}>
          {/* Browser chrome */}
          <div style={{ height: 40, background: '#1a1a24', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px', flexShrink: 0 }}>
            <div style={{ display: 'flex', gap: 7 }}>
              {['#ff5f57','#ffbd2e','#28c840'].map(c => <span key={c} style={{ width: 12, height: 12, borderRadius: '50%', background: c, display: 'block' }} />)}
            </div>
            <div style={{ flex: 1, maxWidth: 320, margin: '0 auto', background: 'rgba(255,255,255,0.06)', borderRadius: 6, height: 24, display: 'flex', alignItems: 'center', padding: '0 10px', gap: 6 }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', fontFamily: 'JetBrains Mono, monospace' }}>New Tab</span>
            </div>
          </div>

          {/* 2×2 Pro widget grid */}
          <div className="widget-demo-frame dark" style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: cols.join(' '),
            gridTemplateRows: rows.join(' '),
            gap,
            padding: pad,
          }}>
            <Cell title="Color Tools">
              {ready && <ColorToolsWidget config={colorConfig} onConfigChange={setColorConfig} />}
            </Cell>
            <Cell title="Tab Manager">
              {ready && <TabManagerWidget config={{}} onConfigChange={() => {}} />}
            </Cell>
            <Cell title="Weather">
              {ready && <WeatherWidget config={{ apiKey: 'DEMO', city: 'San Francisco', units: 'metric' }} onConfigChange={() => {}} />}
            </Cell>
            <Cell title="Stocks">
              {ready && <StocksWidget config={{ apiKey: 'DEMO', symbols: ['AAPL', 'MSFT', 'NVDA'], refreshInterval: 60 }} onConfigChange={() => {}} />}
            </Cell>
          </div>
        </div>
      </div>
    </div>
  )
}
