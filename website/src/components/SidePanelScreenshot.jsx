import React, { useRef, useState } from 'react'

const SCALE = 0.5
const W = 1280
const H = 800

const PANEL_W = 340
const PAGE_W = W - PANEL_W

// ── Inline SVG icons ──────────────────────────────────────────────────────────
const IconClipboard = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8" y="2" width="8" height="4" rx="1"/>
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    <line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="15" y2="16"/>
  </svg>
)
const IconNotes = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/>
  </svg>
)
const IconTimer = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 14 15"/><path d="M9.5 2.5h5M12 2.5v2"/>
  </svg>
)
const IconCalc = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="2" width="16" height="20" rx="2"/>
    <line x1="8" y1="6" x2="16" y2="6"/>
    <line x1="8" y1="10" x2="8" y2="10"/><line x1="12" y1="10" x2="12" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/>
    <line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="8" y1="18" x2="12" y2="18"/>
  </svg>
)
const IconBookmark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
  </svg>
)
const IconQR = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="8" height="8" rx="1"/><rect x="14" y="2" width="8" height="8" rx="1"/><rect x="2" y="14" width="8" height="8" rx="1"/>
    <rect x="4" y="4" width="4" height="4"/><rect x="16" y="4" width="4" height="4"/><rect x="4" y="16" width="4" height="4"/>
    <line x1="14" y1="14" x2="14" y2="14"/><line x1="18" y1="14" x2="22" y2="14"/><line x1="14" y1="18" x2="18" y2="18"/>
  </svg>
)

const PANEL_ICONS = [
  { id: 'clipboard', Icon: IconClipboard, label: 'Clipboard' },
  { id: 'notes',     Icon: IconNotes,     label: 'Notes' },
  { id: 'pomodoro',  Icon: IconTimer,     label: 'Pomodoro' },
  { id: 'calc',      Icon: IconCalc,      label: 'Calculator' },
  { id: 'bookmarks', Icon: IconBookmark,  label: 'Bookmarks' },
  { id: 'qr',        Icon: IconQR,        label: 'QR Code' },
]

// Everyday clipboard history from browsing different sites throughout the day
const CLIPBOARD_ITEMS = [
  { text: '200g spaghetti, 100g pancetta, 3 eggs, 50g Parmesan, black pepper', time: 'just now' },
  { text: 'Cook 8–10 min until al dente. Reserve 1 cup pasta water before draining.', time: '3 min ago' },
  { text: 'Shopping list: eggs, pancetta, Parmesan, spaghetti, black pepper', time: '11 min ago' },
  { text: 'SAVE15 — 15% off your grocery order, expires tonight', time: '24 min ago' },
  { text: 'Dr. Martínez — Thursday 10:30 AM. Confirm appointment by tomorrow.', time: '42 min ago' },
  { text: 'Flight AA1847 · Jun 14 · departs 07:20 · Gate B12 · Terminal 2', time: '1 hr ago' },
  { text: 'Happy anniversary! Dinner reservation tonight at 8 PM — Osteria del Mercato, Via Roma 12', time: '2 hr ago' },
]

// ── Recipe web page mock ──────────────────────────────────────────────────────
function WebPageMock() {
  const bg   = '#ffffff'
  const text = '#111827'
  const muted = '#6b7280'
  const line  = '#e5e7eb'
  const orange = '#f97316'

  const Star = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill={orange} stroke="none">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  )

  const INGREDIENTS = [
    '200g spaghetti',
    '100g pancetta or guanciale',
    '3 large eggs + 1 yolk',
    '50g Pecorino Romano (grated)',
    '50g Parmigiano-Reggiano',
    'Freshly ground black pepper',
  ]

  const STEPS = [
    'Bring a large pot of heavily salted water to a rolling boil.',
    'Fry pancetta in a cold pan over medium heat until crispy, about 8 min.',
    'Whisk eggs, yolk and grated cheese together in a bowl until smooth.',
    'Cook pasta al dente (1 min less than package). Reserve 1 cup pasta water.',
  ]

  return (
    <div style={{ width: PAGE_W, height: H - 40, background: bg, display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'Inter, sans-serif' }}>
      {/* Nav */}
      <div style={{ height: 56, borderBottom: '1px solid ' + line, display: 'flex', alignItems: 'center', padding: '0 28px', gap: 24, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, background: orange, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
          </div>
          <span style={{ fontSize: 16, fontWeight: 800, color: text, letterSpacing: '-0.02em' }}>TastyKitchen</span>
        </div>
        <div style={{ display: 'flex', gap: 20, marginLeft: 8 }}>
          {['Recipes', 'Meal Plan', 'Videos', 'Community'].map((t, i) => (
            <span key={t} style={{ fontSize: 13, color: i === 0 ? orange : muted, fontWeight: i === 0 ? 600 : 400, cursor: 'pointer' }}>{t}</span>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ width: 200, height: 32, background: '#f9fafb', border: '1px solid ' + line, borderRadius: 20, display: 'flex', alignItems: 'center', padding: '0 12px', gap: 7 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={muted} strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>Search recipes…</span>
        </div>
        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#92400e' }}>S</span>
        </div>
      </div>

      {/* Breadcrumb */}
      <div style={{ padding: '10px 28px', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {['Home', 'Pasta', 'Italian'].map((b, i) => (
          <React.Fragment key={b}>
            {i > 0 && <span style={{ fontSize: 11, color: '#d1d5db' }}>›</span>}
            <span style={{ fontSize: 11, color: i < 2 ? '#6366f1' : muted, cursor: 'pointer' }}>{b}</span>
          </React.Fragment>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 28px 20px' }}>
        {/* Title + rating */}
        <h1 style={{ fontSize: 26, fontWeight: 800, color: text, letterSpacing: '-0.02em', margin: '0 0 10px' }}>Authentic Pasta Carbonara</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 2 }}>
            {[0,1,2,3,4].map(i => <Star key={i} />)}
          </div>
          <span style={{ fontSize: 12, color: muted }}>4.9 · 2,841 reviews</span>
          <span style={{ width: 1, height: 12, background: line }} />
          <span style={{ fontSize: 12, color: muted }}>⏱ 30 min</span>
          <span style={{ fontSize: 12, color: muted }}>👥 2 servings</span>
          <span style={{ fontSize: 12, color: '#16a34a', fontWeight: 600 }}>Easy</span>
        </div>

        {/* Photo + meta */}
        <div style={{ display: 'flex', gap: 20, marginBottom: 20 }}>
          {/* Food photo (gradient rectangle) */}
          <div style={{ width: 320, height: 210, borderRadius: 12, background: 'linear-gradient(135deg, #fed7aa 0%, #fb923c 35%, #ea580c 65%, #c2410c 100%)', flexShrink: 0, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(0,0,0,0.4)', borderRadius: 6, padding: '4px 10px' }}>
              <span style={{ fontSize: 11, color: 'white', fontWeight: 500 }}>📸 by Sofia Romano</span>
            </div>
          </div>
          {/* Blurb */}
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13.5, color: muted, lineHeight: 1.65, marginBottom: 14 }}>
              The real Roman carbonara — no cream, no shortcuts. Just eggs, cheese, cured pork and pasta water working together into a silky, rich sauce that coats every strand of spaghetti perfectly.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[['Prep time','10 min'],['Cook time','20 min'],['Calories','420 kcal'],['Difficulty','Easy']].map(([k,v]) => (
                <div key={k} style={{ background: '#f9fafb', borderRadius: 8, padding: '8px 12px' }}>
                  <div style={{ fontSize: 10, color: muted, marginBottom: 2 }}>{k}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: text }}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Ingredients + Instructions side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 20 }}>
          {/* Ingredients */}
          <div>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: text, marginBottom: 12, paddingBottom: 8, borderBottom: '2px solid ' + orange }}>Ingredients</h2>
            {INGREDIENTS.map(ing => (
              <div key={ing} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: '1px solid ' + line }}>
                <div style={{ width: 16, height: 16, borderRadius: 4, border: '2px solid #d1d5db', flexShrink: 0 }} />
                <span style={{ fontSize: 12.5, color: text }}>{ing}</span>
              </div>
            ))}
          </div>
          {/* Instructions */}
          <div>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: text, marginBottom: 12, paddingBottom: 8, borderBottom: '2px solid ' + orange }}>Instructions</h2>
            {STEPS.map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: orange, color: 'white', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                <p style={{ fontSize: 12.5, color: muted, lineHeight: 1.6, margin: 0 }}>{step}</p>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', background: '#fff7ed', borderRadius: 8, border: '1px solid #fed7aa' }}>
              <span style={{ fontSize: 14 }}>💡</span>
              <span style={{ fontSize: 11.5, color: '#92400e' }}>Remove pan from heat before adding the egg mixture to avoid scrambling.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Side panel mock ───────────────────────────────────────────────────────────
function SidePanelMock() {
  const border  = '#e5e7eb'
  const muted   = '#6b7280'
  const text    = '#111827'
  const primary = '#6366f1'

  return (
    <div style={{ width: PANEL_W, height: H - 40, background: '#ffffff', borderLeft: '1px solid ' + border, display: 'flex', flexDirection: 'column', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div style={{ height: 48, display: 'flex', alignItems: 'center', padding: '0 16px', borderBottom: '1px solid ' + border, flexShrink: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: primary }}>LomuTab</span>
      </div>

      {/* Icon toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, padding: '6px 10px', borderBottom: '1px solid ' + border, flexShrink: 0 }}>
        {PANEL_ICONS.map(({ id, Icon, label }, i) => (
          <div key={id} title={label} style={{ width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: i === 0 ? primary : 'transparent', color: i === 0 ? 'white' : muted, cursor: 'pointer' }}>
            <Icon />
          </div>
        ))}
      </div>

      {/* Clipboard header */}
      <div style={{ padding: '10px 16px 8px', borderBottom: '1px solid ' + border, flexShrink: 0 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: text, margin: 0 }}>Clipboard History</p>
        <p style={{ fontSize: 10, color: muted, margin: '2px 0 0' }}>Captured across all your tabs</p>
      </div>

      {/* Items */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {CLIPBOARD_ITEMS.map((item, i) => (
          <div key={i} style={{ padding: '10px 16px', borderBottom: '1px solid ' + border + '80', cursor: 'pointer' }}>
            <p style={{ fontSize: 11.5, color: text, lineHeight: 1.5, margin: '0 0 3px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', wordBreak: 'break-word' }}>{item.text}</p>
            <p style={{ fontSize: 10, color: muted, margin: 0 }}>{item.time}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function SidePanelScreenshot({ label = 'Screenshot 2 — Side Panel', filename = 'lomutab-screenshot-2-sidepanel.png' }) {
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

      <div ref={wrapRef} style={{ width: W * SCALE, height: H * SCALE, overflow: 'hidden', borderRadius: 10, border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 8px 40px rgba(0,0,0,0.12)', flexShrink: 0 }}>
        <div ref={innerRef} style={{ width: W, height: H, transform: `scale(${SCALE})`, transformOrigin: 'top left', background: '#f3f4f6', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, system-ui, sans-serif' }}>
          {/* Browser chrome */}
          <div style={{ height: 40, background: '#2c2c3a', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 0, padding: '0 14px', flexShrink: 0 }}>
            <div style={{ display: 'flex', gap: 7, marginRight: 14 }}>
              {['#ff5f57','#ffbd2e','#28c840'].map(c => <span key={c} style={{ width: 12, height: 12, borderRadius: '50%', background: c, display: 'block' }} />)}
            </div>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 0, flex: 1, overflow: 'hidden', alignItems: 'flex-end', height: '100%' }}>
              {[
                { label: 'tastyrecipes.com — Carbonara', active: true  },
                { label: 'New Tab',                      active: false },
                { label: 'Amazon — Grocery',             active: false },
              ].map(({ label: tl, active }) => (
                <div key={tl} style={{
                  padding: '0 14px', height: active ? 34 : 30, display: 'flex', alignItems: 'center',
                  background: active ? '#ffffff' : 'rgba(255,255,255,0.06)',
                  borderRadius: active ? '8px 8px 0 0' : '6px 6px 0 0',
                  marginRight: 2, alignSelf: 'flex-end', flexShrink: 0,
                }}>
                  <span style={{ fontSize: 11, color: active ? '#111827' : 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: 'Inter, sans-serif' }}>{tl}</span>
                </div>
              ))}
            </div>
            {/* Address bar */}
            <div style={{ width: 260, height: 26, background: 'rgba(255,255,255,0.1)', borderRadius: 6, display: 'flex', alignItems: 'center', padding: '0 10px', gap: 6, flexShrink: 0 }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter, sans-serif' }}>tastyrecipes.com/pasta-carbonara</span>
            </div>
          </div>

          {/* Content: page + side panel */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
            <WebPageMock />
            <SidePanelMock />
          </div>
        </div>
      </div>
    </div>
  )
}
