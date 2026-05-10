import React, { useRef, useState } from 'react'

const SCALE = 0.5
const W = 1280
const H = 800
const DRAWER_W = 384

// ── Widget list for the picker drawer ────────────────────────────────────────
const WIDGETS_IN_PICKER = [
  { id: 'clock',       name: 'Clock',        desc: 'Live time and date with timezone support',      icon: 'clock',      pro: false },
  { id: 'world-clock', name: 'World Clock',  desc: 'Multiple timezones at a glance',               icon: 'globe',      pro: false },
  { id: 'calculator',  name: 'Calculator',   desc: 'Calculator and unit converter',                 icon: 'calc',       pro: false },
  { id: 'bookmarks',   name: 'Bookmarks',    desc: 'Quick access to your bookmarks and folders',   icon: 'bookmark',   pro: false },
  { id: 'notes',       name: 'Notes',        desc: 'Rich text notes with autosave',                icon: 'notes',      pro: false },
  { id: 'weather',     name: 'Weather',      desc: 'Current weather for any city',                 icon: 'cloud',      pro: false },
  { id: 'pomodoro',    name: 'Pomodoro',     desc: '25/5 focus timer with session tracking',       icon: 'timer',      pro: false },
  { id: 'calendar',    name: 'Calendar',     desc: 'Monthly calendar with today highlighted',      icon: 'calendar',   pro: false },
  { id: 'color-tools', name: 'Color Tools',  desc: 'HEX, RGB and HSL color converter with palette', icon: 'pipette',  pro: false },
  { id: 'tab-manager', name: 'Tab Manager',  desc: 'Open tabs grouped by domain',                  icon: 'tabs',       pro: true  },
  { id: 'stocks',      name: 'Stocks',       desc: 'Live stock and crypto prices with sparklines', icon: 'chart',      pro: true  },
]

function WidgetIcon({ icon }) {
  const s = { width: 18, height: 18, fill: 'none', stroke: '#6366f1', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const icons = {
    clock:    <svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    globe:    <svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
    calc:     <svg viewBox="0 0 24 24" style={s}><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10"/><line x1="12" y1="10" x2="12" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="12" y2="18"/></svg>,
    bookmark: <svg viewBox="0 0 24 24" style={s}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>,
    notes:    <svg viewBox="0 0 24 24" style={s}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg>,
    cloud:    <svg viewBox="0 0 24 24" style={s}><path d="M17 18a4 4 0 0 0 .9-7.9 6 6 0 0 0-11.6-1.4A5 5 0 0 0 7 18z"/></svg>,
    timer:    <svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 14 15"/><path d="M9.5 2.5h5M12 2.5v2"/></svg>,
    calendar: <svg viewBox="0 0 24 24" style={s}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    pipette:  <svg viewBox="0 0 24 24" style={s}><path d="M19.08 4.92A5 5 0 0 0 12 4.93L3 14l4 4 9-9.1a5 5 0 0 0-.92-4.08zM3 20l1.5-1.5"/></svg>,
    tabs:     <svg viewBox="0 0 24 24" style={s}><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>,
    chart:    <svg viewBox="0 0 24 24" style={s}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>,
  }
  return icons[icon] ?? null
}

// ── Blurred background dashboard ──────────────────────────────────────────────
function DashboardBg() {
  const card = { background: 'hsl(240 10% 7%)', border: '1px solid hsl(240 6% 14%)', borderRadius: 12, overflow: 'hidden' }
  const hdr = { height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(240 6% 14%)', fontSize: 11, fontWeight: 500, color: 'hsl(240 5% 65%)', flexShrink: 0 }
  const gap = 8, pad = 10
  const availW = W - DRAWER_W - pad * 2
  const col = (availW - gap * 3) / 4

  function Card({ title, style, children }) {
    return (
      <div style={{ ...card, ...style, display: 'flex', flexDirection: 'column' }}>
        <div style={hdr}>{title}</div>
        <div style={{ flex: 1, padding: '10px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>{children}</div>
      </div>
    )
  }

  return (
    <div style={{
      width: W - DRAWER_W, height: H - 40,
      background: 'hsl(240 10% 4%)',
      display: 'grid',
      gridTemplateColumns: `repeat(4, ${col}px)`,
      gridTemplateRows: '168px 168px 1fr',
      gap,
      padding: pad,
      opacity: 0.55,
      filter: 'blur(1px)',
    }}>
      <Card title="Clock" style={{ gridColumn: 1, gridRow: 1 }}>
        <div style={{ fontSize: 42, fontWeight: 700, color: 'hsl(0 0% 98%)', letterSpacing: '-0.04em', lineHeight: 1 }}>14:27</div>
        <div style={{ fontSize: 11, color: 'hsl(240 5% 65%)', marginTop: 6 }}>Saturday, May 10</div>
      </Card>
      <Card title="Bookmarks" style={{ gridColumn: 1, gridRow: 2 }}>
        {['Figma','GitHub','Linear','Notion'].map(b => (
          <div key={b} style={{ fontSize: 12, color: 'hsl(0 0% 98%)', padding: '3px 0', borderBottom: '1px solid hsl(240 6% 14%)' }}>{b}</div>
        ))}
      </Card>
      <Card title="Notes" style={{ gridColumn: '2 / 4', gridRow: '1 / 3' }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: 'hsl(0 0% 98%)', marginBottom: 8 }}>Sprint Planning</div>
        {['Finalize API schema', 'Design review', 'Set up staging env'].map(t => (
          <div key={t} style={{ fontSize: 12, color: 'hsl(240 5% 65%)', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 4, height: 4, borderRadius: '50%', background: '#6366f1' }}/>
            {t}
          </div>
        ))}
      </Card>
      <Card title="Color Tools" style={{ gridColumn: 4, gridRow: '1 / 3' }}>
        <div style={{ width: '100%', height: 60, background: 'linear-gradient(90deg, #6366f1, #f43f5e, #34d399)', borderRadius: 6, marginBottom: 8 }} />
        <div style={{ fontSize: 11, color: 'hsl(240 5% 65%)' }}>#6366f1</div>
      </Card>
      <Card title="Pomodoro" style={{ gridColumn: '1 / 3', gridRow: 3 }}>
        <div style={{ textAlign: 'center', fontSize: 36, fontWeight: 700, color: 'hsl(0 0% 98%)' }}>25:00</div>
        <div style={{ textAlign: 'center', fontSize: 11, color: 'hsl(240 5% 65%)' }}>Focus session 1 / 4</div>
      </Card>
      <Card title="Calculator" style={{ gridColumn: '3 / 5', gridRow: 3 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
          {['C','±','%','÷','7','8','9','×','4','5','6','-','1','2','3','+'].map(k => (
            <div key={k+Math.random()} style={{ background: 'hsl(240 4% 16%)', borderRadius: 6, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'hsl(0 0% 98%)' }}>{k}</div>
          ))}
        </div>
      </Card>
    </div>
  )
}

// ── Widget Picker drawer ──────────────────────────────────────────────────────
function PickerDrawer() {
  const bg = '#ffffff'
  const border = '#e5e7eb'
  const muted = '#6b7280'
  const text = '#111827'
  const primary = '#6366f1'
  const CATS = ['All', 'Utilities', 'Productivity', 'Info']

  return (
    <div style={{ width: DRAWER_W, height: H - 40, background: bg, borderLeft: '1px solid ' + border, display: 'flex', flexDirection: 'column', fontFamily: 'Inter, sans-serif' }}>
      {/* Drawer handle + title */}
      <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid ' + border, flexShrink: 0 }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: text, margin: 0 }}>Add Widget</p>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, padding: '14px 16px', overflow: 'hidden' }}>
        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid ' + border, borderRadius: 8, padding: '8px 12px', background: '#f9fafb' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={muted} strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span style={{ fontSize: 13, color: '#9ca3af' }}>Search widgets…</span>
        </div>

        {/* Category badges */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
          {CATS.map((cat, i) => (
            <span key={cat} style={{
              padding: '3px 12px', borderRadius: 999, fontSize: 12, fontWeight: 500, cursor: 'pointer',
              background: i === 0 ? primary : 'transparent',
              color: i === 0 ? 'white' : muted,
              border: `1px solid ${i === 0 ? primary : border}`,
            }}>{cat}</span>
          ))}
        </div>

        {/* Widget list */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {WIDGETS_IN_PICKER.map((w) => (
            <button key={w.id} style={{
              display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 12px',
              border: '1px solid ' + border, borderRadius: 10, background: 'transparent',
              textAlign: 'left', cursor: 'pointer', width: '100%',
            }}>
              <div style={{ marginTop: 1, flexShrink: 0 }}><WidgetIcon icon={w.icon} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: text }}>{w.name}</span>
                  {w.pro && (
                    <span style={{ fontSize: 10, fontWeight: 700, color: primary, background: primary + '14', padding: '1px 6px', borderRadius: 4 }}>Pro</span>
                  )}
                </div>
                <p style={{ fontSize: 11.5, color: muted, margin: '2px 0 0', lineHeight: 1.4 }}>{w.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function WidgetPickerScreenshot({ label = 'Screenshot 3 — Widget Picker', filename = 'lomutab-screenshot-3-widgetpicker.png' }) {
  const wrapRef = useRef(null)
  const innerRef = useRef(null)
  const [downloading, setDownloading] = useState(false)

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
      await new Promise(r => setTimeout(r, 150))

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

  return (
    <div className="asset-card">
      <div className="asset-card-header">
        <div>
          <p className="asset-label">{label}</p>
          <p className="asset-meta">1280 × 800 px · PNG</p>
        </div>
        <button className="asset-download-btn" onClick={download} disabled={downloading}>
          {downloading
            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
            : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          }
          {downloading ? 'Rendering…' : 'Download PNG'}
        </button>
      </div>

      <div ref={wrapRef} style={{ width: W * SCALE, height: H * SCALE, overflow: 'hidden', borderRadius: 10, border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 8px 40px rgba(0,0,0,0.15)', flexShrink: 0 }}>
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

          {/* Content: dashboard + picker */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            <DashboardBg />
            <PickerDrawer />
          </div>
        </div>
      </div>
    </div>
  )
}
