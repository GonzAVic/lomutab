import React, { useRef, useState } from 'react'

const SCALE = 0.5
const W = 1280
const H = 800
const PANEL_W = 320

// ── Inline SVG icons ──────────────────────────────────────────────────────────
const IconSun     = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
const IconMoon    = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
const IconMonitor = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
const IconZap     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
const IconCheck   = () => <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>

const SIDE_PANEL_FEATURES = [
  { id: 'calculator',  name: 'Calculator',  icon: 'calc',      on: true  },
  { id: 'bookmarks',   name: 'Bookmarks',   icon: 'bookmark',  on: true  },
  { id: 'notes',       name: 'Notes',       icon: 'notes',     on: true  },
  { id: 'qr-code',     name: 'QR Code',     icon: 'qr',        on: true  },
  { id: 'clipboard',   name: 'Clipboard',   icon: 'clipboard', on: true  },
  { id: 'tab-manager', name: 'Tab Manager', icon: 'tabs',      on: false },
  { id: 'pomodoro',    name: 'Pomodoro',    icon: 'timer',     on: true  },
  { id: 'stocks',      name: 'Stocks',      icon: 'chart',     on: false },
  { id: 'screenshot',  name: 'Screenshot',  icon: 'camera',    on: false },
]

function FeatureIcon({ icon }) {
  const s = { width: 13, height: 13, fill: 'none', stroke: '#6b7280', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const icons = {
    calc:      <svg viewBox="0 0 24 24" style={s}><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10"/><line x1="12" y1="10" x2="12" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="8" y1="18" x2="12" y2="18"/></svg>,
    bookmark:  <svg viewBox="0 0 24 24" style={s}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>,
    notes:     <svg viewBox="0 0 24 24" style={s}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg>,
    qr:        <svg viewBox="0 0 24 24" style={s}><rect x="2" y="2" width="8" height="8" rx="1"/><rect x="14" y="2" width="8" height="8" rx="1"/><rect x="2" y="14" width="8" height="8" rx="1"/><rect x="4" y="4" width="4" height="4"/><rect x="16" y="4" width="4" height="4"/><rect x="4" y="16" width="4" height="4"/></svg>,
    clipboard: <svg viewBox="0 0 24 24" style={s}><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="15" y2="16"/></svg>,
    tabs:      <svg viewBox="0 0 24 24" style={s}><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>,
    timer:     <svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 14 15"/><path d="M9.5 2.5h5M12 2.5v2"/></svg>,
    chart:     <svg viewBox="0 0 24 24" style={s}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>,
    camera:    <svg viewBox="0 0 24 24" style={s}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>,
  }
  return icons[icon] ?? null
}

function Toggle({ on }) {
  return (
    <div style={{ width: 36, height: 20, borderRadius: 10, background: on ? '#6366f1' : '#e5e7eb', position: 'relative', flexShrink: 0 }}>
      <div style={{ position: 'absolute', top: 2, left: on ? 18 : 2, width: 16, height: 16, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.2)', transition: 'left 0.15s' }} />
    </div>
  )
}

// ── Background dashboard (same as WidgetPickerScreenshot) ─────────────────────
function DashboardBg() {
  const gap = 8, pad = 10
  const avail = W - PANEL_W - pad * 2
  const col = (avail - gap * 3) / 4
  const card = { background: 'hsl(240 10% 7%)', border: '1px solid hsl(240 6% 14%)', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column' }
  const hdr  = { height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(240 6% 14%)', fontSize: 11, fontWeight: 500, color: 'hsl(240 5% 65%)', flexShrink: 0 }

  return (
    <div style={{
      width: W - PANEL_W, height: H - 40, background: 'hsl(240 10% 4%)',
      display: 'grid',
      gridTemplateColumns: `repeat(4, ${col}px)`,
      gridTemplateRows: '168px 168px 1fr',
      gap, padding: pad,
      opacity: 0.45, filter: 'blur(1.5px)',
    }}>
      <div style={{ ...card, gridColumn: 1, gridRow: 1 }}><div style={hdr}>Clock</div><div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 12px' }}><div style={{ fontSize: 44, fontWeight: 700, color: 'hsl(0 0% 98%)', letterSpacing: '-0.04em', lineHeight: 1 }}>14:27</div><div style={{ fontSize: 11, color: 'hsl(240 5% 65%)', marginTop: 6 }}>Saturday, May 10</div></div></div>
      <div style={{ ...card, gridColumn: 1, gridRow: 2 }}><div style={hdr}>Bookmarks</div><div style={{ flex: 1, padding: '8px 12px' }}>{['Figma','GitHub','Linear','Notion'].map(b => <div key={b} style={{ fontSize: 12, color: 'hsl(0 0% 98%)', padding: '3px 0', borderBottom: '1px solid hsl(240 6% 14%)' }}>{b}</div>)}</div></div>
      <div style={{ ...card, gridColumn: '2 / 4', gridRow: '1 / 3' }}><div style={hdr}>Notes</div><div style={{ flex: 1, padding: '10px 12px' }}><div style={{ fontSize: 16, fontWeight: 700, color: 'hsl(0 0% 98%)', marginBottom: 8 }}>Sprint Planning</div>{['Finalize API schema', 'Design review', 'Set up staging env'].map(t => <div key={t} style={{ fontSize: 12, color: 'hsl(240 5% 65%)', padding: '2px 0', display: 'flex', alignItems: 'center', gap: 6 }}><div style={{ width: 4, height: 4, borderRadius: '50%', background: '#6366f1' }}/>{t}</div>)}</div></div>
      <div style={{ ...card, gridColumn: 4, gridRow: '1 / 3' }}><div style={hdr}>Color Tools</div><div style={{ flex: 1, padding: '10px 12px' }}><div style={{ width: '100%', height: 60, background: 'linear-gradient(90deg, #6366f1, #f43f5e, #34d399)', borderRadius: 6, marginBottom: 8 }}/><div style={{ fontSize: 11, color: 'hsl(240 5% 65%)' }}>#6366f1</div></div></div>
      <div style={{ ...card, gridColumn: '1 / 3', gridRow: 3 }}><div style={hdr}>Pomodoro</div><div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}><div style={{ fontSize: 38, fontWeight: 700, color: 'hsl(0 0% 98%)' }}>25:00</div><div style={{ fontSize: 11, color: 'hsl(240 5% 65%)' }}>Focus · session 1 / 4</div></div></div>
      <div style={{ ...card, gridColumn: '3 / 5', gridRow: 3 }}><div style={hdr}>Calculator</div><div style={{ flex: 1, padding: '8px 12px', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 4, alignContent: 'start' }}>{['C','±','%','÷','7','8','9','×','4','5','6','-','1','2','3','+'].map((k,i) => <div key={i} style={{ background: 'hsl(240 4% 16%)', borderRadius: 6, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: 'hsl(0 0% 98%)' }}>{k}</div>)}</div></div>
    </div>
  )
}

// ── Settings panel ────────────────────────────────────────────────────────────
function SettingsPanel() {
  const bg     = '#ffffff'
  const border = '#e5e7eb'
  const muted  = '#6b7280'
  const text   = '#111827'
  const primary = '#6366f1'

  function Section({ title, children }) {
    return (
      <div style={{ marginBottom: 24 }}>
        <p style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: muted, margin: '0 0 10px' }}>{title}</p>
        {children}
      </div>
    )
  }

  return (
    <div style={{ width: PANEL_W, height: H - 40, background: bg, borderLeft: '1px solid ' + border, display: 'flex', flexDirection: 'column', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div style={{ height: 48, display: 'flex', alignItems: 'center', padding: '0 16px', borderBottom: '1px solid ' + border, flexShrink: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: text }}>Settings</span>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px' }}>

        {/* Appearance */}
        <Section title="Appearance">
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { label: 'Light',  Icon: IconSun,     active: false },
              { label: 'Dark',   Icon: IconMoon,    active: true  },
              { label: 'System', Icon: IconMonitor, active: false },
            ].map(({ label, Icon, active }) => (
              <div key={label} style={{
                flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
                padding: '10px 0', borderRadius: 12, border: `1px solid ${active ? primary : border}`,
                background: active ? primary + '0d' : 'transparent',
                color: active ? primary : muted, cursor: 'pointer', fontSize: 10, fontWeight: 500,
              }}>
                <Icon />
                {label}
              </div>
            ))}
          </div>
        </Section>

        {/* Account */}
        <Section title="Account">
          <div style={{ border: '1px solid ' + border, borderRadius: 12, padding: 14, background: '#f9fafb' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: primary + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: primary }}><IconZap /></span>
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: text, margin: 0 }}>Upgrade to Pro</p>
            </div>
            {[
              'Color Tools & Tab Manager',
              'Weather & Stocks widgets',
              'Unlimited notes & clipboard',
              'Inspector & Screen Capture',
            ].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                <span style={{ color: primary }}><IconCheck /></span>
                <span style={{ fontSize: 11, color: muted }}>{f}</span>
              </div>
            ))}
            <div style={{ marginTop: 10, padding: '7px 0', background: primary, borderRadius: 8, textAlign: 'center', fontSize: 11, fontWeight: 600, color: 'white', cursor: 'pointer' }}>
              Get Pro · $4.99/mo
            </div>
          </div>
        </Section>

        {/* Side Panel */}
        <Section title="Side Panel">
          <div style={{ border: '1px solid ' + border, borderRadius: 12, overflow: 'hidden' }}>
            {SIDE_PANEL_FEATURES.map((w, i) => (
              <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderBottom: i < SIDE_PANEL_FEATURES.length - 1 ? '1px solid ' + border : 'none' }}>
                <div style={{ width: 26, height: 26, borderRadius: 7, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <FeatureIcon icon={w.icon} />
                </div>
                <span style={{ flex: 1, fontSize: 11.5, fontWeight: 500, color: text }}>{w.name}</span>
                <Toggle on={w.on} />
              </div>
            ))}
          </div>
        </Section>

        {/* About */}
        <Section title="About">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[['Version', '0.1.0'], ['Plan', 'Free']].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: muted }}>
                <span>{k}</span>
                <span style={{ fontFamily: 'JetBrains Mono, monospace', color: text }}>{v}</span>
              </div>
            ))}
          </div>
        </Section>

      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function SettingsScreenshot({ label = 'Screenshot 5 — Settings', filename = 'lomutab-screenshot-5-settings.png' }) {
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

          {/* Content */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            <DashboardBg />
            <SettingsPanel />
          </div>
        </div>
      </div>
    </div>
  )
}
