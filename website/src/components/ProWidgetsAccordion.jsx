import React, { useState, useEffect } from 'react'
import ColorToolsWidget from '@/widgets/color-tools/ColorToolsWidget'
import WeatherWidget from '@/widgets/weather/WeatherWidget'
import StocksWidget from '@/widgets/stocks/StocksWidget'
import TabManagerWidget from '@/widgets/tab-manager/TabManagerWidget'

// ── Mock data ────────────────────────────────────────────────────────────────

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
  { id: 3, url: 'https://linear.app/team/board',  title: 'Sprint Board — Linear',     favIconUrl: '' },
  { id: 4, url: 'https://linear.app/team/inbox',  title: 'Inbox — Linear',            favIconUrl: '' },
  { id: 5, url: 'https://figma.com/file/abc/DS',  title: 'Design System — Figma',     favIconUrl: '' },
  { id: 6, url: 'https://vercel.com/dashboard',   title: 'Dashboard — Vercel',        favIconUrl: '' },
  { id: 7, url: 'https://vercel.com/deployments', title: 'Deployments — Vercel',      favIconUrl: '' },
]

// ── Mocks ────────────────────────────────────────────────────────────────────

function mockFetch() {
  if (window.__lomuFetchMocked) return
  window.__lomuFetchMocked = true
  const _orig = window.fetch

  window.fetch = (input, ...args) => {
    const url = typeof input === 'string' ? input : input?.url ?? ''

    if (url.includes('openweathermap.org')) {
      return Promise.resolve(new Response(JSON.stringify(MOCK_WEATHER), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
    }

    if (url.includes('finnhub.io')) {
      // Stocks reads from cache (localStorage via storage.js fallback),
      // so we pre-seed the cache keys directly and let the widget read them.
      // No actual fetch needed — return empty so the widget stays on cached data.
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }))
    }

    return _orig(input, ...args)
  }
}

function mockXHR() {
  // Axios v1 may use XHR in some environments — intercept openweathermap calls
  if (window.__lomuXHRMocked) return
  window.__lomuXHRMocked = true
  const NativeXHR = window.XMLHttpRequest

  class PatchedXHR {
    constructor() {
      this._real = null
      this._intercepted = false
      this.readyState = 0
      this.status = 0
      this.statusText = ''
      this.responseText = ''
      this.response = null
      this.responseType = ''
      this.responseURL = ''
      this.timeout = 0
      this.withCredentials = false
      this.upload = { addEventListener: () => {}, removeEventListener: () => {} }
      this.onreadystatechange = null
      this.onload = null
      this.onerror = null
      this.ontimeout = null
      this.onloadend = null
    }

    open(method, url) {
      if (url.includes('openweathermap.org')) {
        this._intercepted = true
        this.readyState = 1
      } else {
        this._real = new NativeXHR()
        this._real.open(method, url)
      }
    }

    setRequestHeader(n, v) { this._real?.setRequestHeader(n, v) }
    getAllResponseHeaders() {
      return this._intercepted
        ? 'content-type: application/json\r\n'
        : (this._real?.getAllResponseHeaders() ?? '')
    }
    getResponseHeader(n) {
      if (this._intercepted) return n.toLowerCase() === 'content-type' ? 'application/json' : null
      return this._real?.getResponseHeader(n) ?? null
    }

    send(body) {
      if (this._intercepted) {
        const text = JSON.stringify(MOCK_WEATHER)
        setTimeout(() => {
          this.readyState = 4
          this.status = 200
          this.statusText = 'OK'
          this.responseText = text
          this.response = this.responseType === 'json' ? MOCK_WEATHER : text
          this.responseURL = 'https://api.openweathermap.org/data/2.5/weather'
          this.onreadystatechange?.call(this)
          this.onload?.call(this)
          this.onloadend?.call(this)
        }, 150)
        return
      }
      if (this._real) {
        if (this.responseType) this._real.responseType = this.responseType
        if (this.timeout)      this._real.timeout      = this.timeout
        this._real.withCredentials = this.withCredentials

        this._real.onreadystatechange = () => {
          this.readyState = this._real.readyState
          if (this._real.readyState === 4) {
            this.status      = this._real.status
            this.statusText  = this._real.statusText
            this.responseURL = this._real.responseURL
            try { this.responseText = this._real.responseText } catch {}
            try { this.response     = this._real.response     } catch {}
          }
          this.onreadystatechange?.call(this)
        }
        this._real.onload    = () => this.onload?.call(this)
        this._real.onerror   = () => this.onerror?.call(this)
        this._real.ontimeout = () => this.ontimeout?.call(this)
        this._real.onloadend = () => this.onloadend?.call(this)
        this._real.send(body)
      }
    }

    abort() { this._real?.abort() }
    addEventListener(t, h, o)    { this._real?.addEventListener(t, h, o) }
    removeEventListener(t, h, o) { this._real?.removeEventListener(t, h, o) }
  }

  Object.defineProperty(PatchedXHR, 'UNSENT',           { value: 0 })
  Object.defineProperty(PatchedXHR, 'OPENED',           { value: 1 })
  Object.defineProperty(PatchedXHR, 'HEADERS_RECEIVED', { value: 2 })
  Object.defineProperty(PatchedXHR, 'LOADING',          { value: 3 })
  Object.defineProperty(PatchedXHR, 'DONE',             { value: 4 })

  window.XMLHttpRequest = PatchedXHR
}

function seedStocksCache() {
  // storage.js falls back to localStorage outside extension context.
  // Pre-seed the cache keys so useStocksData reads mock data immediately.
  try {
    localStorage.setItem('stocks_quotes_cache',  JSON.stringify(MOCK_QUOTES))
    localStorage.setItem('stocks_candles_cache', JSON.stringify(MOCK_CANDLES))
  } catch {}
}

function setupMocks() {
  window.chrome = window.chrome || {}
  if (!window.chrome.tabs) {
    window.chrome.tabs = {
      query:   (_o, cb)  => setTimeout(() => cb(DEMO_TABS), 0),
      remove:  () => {},
      update:  () => {},
      highlight: () => {},
      onCreated:   { addListener: () => {}, removeListener: () => {} },
      onUpdated:   { addListener: () => {}, removeListener: () => {} },
      onRemoved:   { addListener: () => {}, removeListener: () => {} },
      onActivated: { addListener: () => {}, removeListener: () => {} },
    }
  }
  mockFetch()
  mockXHR()
  seedStocksCache()
}

// ── Static previews for side-panel / chrome-api widgets ─────────────────────

function WebhookPreview() {
  const buttons = [
    { label: 'Deploy to Prod', method: 'POST', ok: true,  ago: '2m ago' },
    { label: 'Ping Health',    method: 'GET',  ok: true,  ago: '5m ago' },
    { label: 'Clear Cache',    method: 'POST', ok: false, ago: '12m ago' },
    { label: 'Run Tests',      method: 'POST', ok: null,  ago: null },
    { label: 'Notify Slack',   method: 'POST', ok: true,  ago: 'just now' },
    { label: 'Restart Worker', method: 'PUT',  ok: null,  ago: null },
  ]
  const methodColor = { POST: '#22c55e', GET: '#3b82f6', PUT: '#f59e0b' }
  return (
    <div style={{ height: '100%', display: 'grid', gap: '8px', padding: '10px', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', alignContent: 'start', background: 'hsl(var(--background))' }}>
      {buttons.map(b => (
        <div key={b.label} style={{ display: 'flex', flexDirection: 'column', gap: '5px', padding: '10px', borderRadius: '10px', border: `1px solid ${b.ok === true ? 'rgba(34,197,94,0.25)' : b.ok === false ? 'rgba(239,68,68,0.2)' : 'hsl(var(--border))'}`, background: 'hsl(var(--card))', cursor: 'default' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'hsl(var(--foreground))', lineHeight: 1.3 }}>{b.label}</span>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.4 }}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          </div>
          <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 5px', borderRadius: '4px', background: `${methodColor[b.method]}18`, color: methodColor[b.method], width: 'fit-content' }}>{b.method}</span>
          {b.ago && <span style={{ fontSize: '10px', color: b.ok ? '#22c55e' : '#ef4444', marginTop: 'auto' }}>{b.ok ? `200 · ${b.ago}` : `Error · ${b.ago}`}</span>}
        </div>
      ))}
    </div>
  )
}

function DocsPreview() {
  const docs = [
    { name: 'API Integration Guide',  preview: 'Step 1: Set up authentication…', ago: '2h ago' },
    { name: 'Onboarding Flow',         preview: 'Click "Get started" on the…',   ago: '1d ago' },
    { name: 'Sprint Retrospective',    preview: 'What went well: shipped the…',   ago: '3d ago' },
    { name: 'Deployment Checklist',    preview: 'Run tests, bump version, tag…',  ago: '5d ago' },
  ]
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'hsl(var(--background))' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid hsl(var(--border))' }}>
        <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'hsl(var(--muted-foreground))' }}>Docs</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {docs.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 14px', borderBottom: '1px solid hsl(var(--border))', cursor: 'default' }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: '2px', flexShrink: 0, opacity: 0.5 }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</div>
              <div style={{ fontSize: '11px', color: 'hsl(var(--muted-foreground))', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '2px' }}>{d.preview}</div>
              <div style={{ fontSize: '10px', color: 'hsl(var(--muted-foreground))', opacity: 0.6, marginTop: '2px' }}>{d.ago}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Widget list ───────────────────────────────────────────────────────────────

const ChevronDown = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
)

const WIDGETS = [
  {
    id: 'color-tools',
    name: 'Color Tools', meta: 'HEX / RGB / HSL',
    desc: 'HEX, RGB and HSL converter with a saved palette. Pick a color, copy any format in one click.',
    caption: 'Fully interactive — try the color picker.',
    height: 380,
    config: { palette: [], paletteSize: 10, copyFormat: 'hex' },
    Component: ColorToolsWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8" cy="9" r="1.2"/><circle cx="15" cy="8" r="1.2"/><circle cx="17" cy="13" r="1.2"/><path d="M12 21a3 3 0 0 0 0-6c-1.5 0-2 1-3 1s-2-.5-2-2a3 3 0 0 1 3-3"/></svg>,
  },
  {
    id: 'tab-manager',
    name: 'Tab Manager', meta: 'Group by domain',
    desc: 'See all open tabs grouped by site. Close duplicates, jump to any tab, and cut through the chaos.',
    caption: 'Demo tabs — the real thing reads your actual open tabs.',
    height: 340,
    config: {},
    Component: TabManagerWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>,
  },
  {
    id: 'weather',
    name: 'Weather', meta: 'Live · 10 min refresh',
    desc: 'Current weather for any city — temperature, humidity, wind. Auto-detects your location or set a city manually.',
    caption: 'Live data in the extension via your own OpenWeatherMap API key.',
    height: 220,
    config: { apiKey: 'DEMO', city: 'San Francisco', units: 'metric' },
    Component: WeatherWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 18a4 4 0 0 0 .9-7.9 6 6 0 0 0-11.6-1.4A5 5 0 0 0 7 18z"/></svg>,
  },
  {
    id: 'stocks',
    name: 'Stocks', meta: 'Live prices + sparkline',
    desc: 'Track stocks and crypto with live prices, change percentage and a 7-day sparkline.',
    caption: 'Live data in the extension via your own free Finnhub API key.',
    height: 260,
    config: { apiKey: 'DEMO', symbols: ['AAPL', 'MSFT', 'NVDA'], refreshInterval: 60 },
    Component: StocksWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>,
  },
  {
    id: 'webhook-buttons',
    name: 'Webhook Buttons', meta: 'n8n · Make · HASS',
    desc: 'One-click HTTP buttons for n8n, Make, Home Assistant or any endpoint. Configure method, headers, and JSON body per trigger.',
    caption: 'Free: up to 3 triggers. Pro: unlimited triggers + custom headers.',
    height: 260,
    config: null,
    Component: WebhookPreview,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  },
  {
    id: 'docs',
    name: 'Docs', meta: 'Step-by-step guides',
    desc: 'Write rich documents with images, headings and step blocks in the side panel — then share via link. Competes directly with Scribe and Notion, without a subscription.',
    caption: 'Unlimited documents. Share via lomutab.com/share — no account needed.',
    height: 280,
    config: null,
    Component: DocsPreview,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  },
]

// ── Component ─────────────────────────────────────────────────────────────────

export default function ProWidgetsAccordion() {
  const [ready, setReady] = useState(false)
  const [openId, setOpenId] = useState(null)
  const [mounted, setMounted] = useState({})
  const [configs, setConfigs] = useState(
    Object.fromEntries(WIDGETS.map(w => [w.id, w.config]))
  )

  useEffect(() => {
    setupMocks()
    setReady(true)
  }, [])

  function toggle(id) {
    if (openId === id) {
      setOpenId(null)
    } else {
      setMounted(prev => ({ ...prev, [id]: true }))
      setOpenId(id)
    }
  }

  function updateConfig(id, next) {
    setConfigs(prev => ({ ...prev, [id]: next }))
  }

  return (
    <div className="widgets-list">
      {WIDGETS.map(({ id, name, meta, icon, desc, caption, Component, height }) => {
        const isOpen = openId === id
        return (
          <div key={id} className={`widget-item${isOpen ? ' open' : ''}`} data-widget={id}>
            <div className="widget-row">
              <div className="widget-icon">{icon}</div>
              <div className="widget-name">{name}<span className="meta">{meta}</span></div>
              <div className="widget-desc">{desc}</div>
              <div className="widget-actions">
                <span className="widget-tag pro">Pro</span>
                <button
                  className="widget-preview-btn"
                  aria-expanded={isOpen}
                  onClick={() => toggle(id)}
                >
                  <ChevronDown />
                  <span>Preview</span>
                </button>
              </div>
            </div>
            <div className="widget-inline-preview">
              <div className="wip-inner">
                <div className="wip-browser">
                  <div className="wip-bar">
                    <div className="wip-dots"><span/><span/><span/></div>
                    <span className="wip-label">{name}</span>
                  </div>
                  <div
                    className="widget-demo-frame dark"
                    style={{ borderRadius: 0, height, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                  >
                    {ready && mounted[id] && (
                      configs[id]
                        ? <Component config={configs[id]} onConfigChange={next => updateConfig(id, next)} />
                        : <Component />
                    )}
                  </div>
                </div>
                <p className="wip-caption">{caption}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
