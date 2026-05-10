import React, { useRef, useState } from 'react'

// Target: 440×280 px
// Designed at 2× (880×560), displayed at 0.5 scale = 440×280 preview
// Download: remove transform, capture at 880×560, then scale canvas to 440×280
const W = 880
const H = 560
const SCALE = 0.5

const FEATURES = [
  { label: 'Clock',       icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
  { label: 'Notes',       icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg> },
  { label: 'Bookmarks',   icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg> },
  { label: 'Pomodoro',    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 14 15"/><path d="M9.5 2.5h5M12 2.5v2"/></svg> },
  { label: 'Weather',     icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 18a4 4 0 0 0 .9-7.9 6 6 0 0 0-11.6-1.4A5 5 0 0 0 7 18z"/></svg> },
  { label: 'Tab Manager', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg> },
]

// The LomuTab logo mark (4 squares)
function Logo({ size = 52 }) {
  const r = size * 0.22
  const sq = size * 0.22
  const gap = size * 0.12
  const off = (size - sq * 2 - gap) / 2
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <rect x="0" y="0" width="100" height="100" rx="22" fill="#6366f1"/>
      <rect x="22" y="22" width="22" height="22" rx="6" fill="#ffffff" opacity="0.95"/>
      <rect x="56" y="22" width="22" height="22" rx="6" fill="#ffffff" opacity="0.7"/>
      <rect x="22" y="56" width="22" height="22" rx="6" fill="#ffffff" opacity="0.55"/>
      <rect x="56" y="56" width="22" height="22" rx="6" fill="#ffffff" opacity="0.85"/>
    </svg>
  )
}

// Mini dashboard preview (right side of tile)
function MiniDashboard() {
  const card = (children, style = {}) => (
    <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column', ...style }}>
      {children}
    </div>
  )
  const hdr = (title) => (
    <div style={{ height: 22, display: 'flex', alignItems: 'center', padding: '0 8px', borderBottom: '1px solid rgba(255,255,255,0.07)', fontSize: 9, fontWeight: 500, color: 'rgba(255,255,255,0.4)', flexShrink: 0 }}>{title}</div>
  )

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 8, width: 320, height: 360 }}>
      {card(<>
        {hdr('Clock')}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 10px' }}>
          <div style={{ fontSize: 32, fontWeight: 800, color: 'white', letterSpacing: '-0.04em', lineHeight: 1 }}>14:27</div>
          <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>Saturday, May 10</div>
        </div>
      </>)}
      {card(<>
        {hdr('Notes')}
        <div style={{ flex: 1, padding: '8px 10px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'white', marginBottom: 6 }}>Sprint Planning</div>
          {['Finalize API schema', 'Design review', 'Set up staging'].map(t => (
            <div key={t} style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
              <div style={{ width: 3, height: 3, borderRadius: '50%', background: '#6366f1', flexShrink: 0 }}/>
              {t}
            </div>
          ))}
        </div>
      </>)}
      {card(<>
        {hdr('Bookmarks')}
        <div style={{ flex: 1, padding: '6px 10px' }}>
          {['Figma','GitHub','Linear','Notion'].map(b => (
            <div key={b} style={{ fontSize: 10, color: 'rgba(255,255,255,0.65)', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{b}</div>
          ))}
        </div>
      </>)}
      {card(<>
        {hdr('Pomodoro')}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'white', letterSpacing: '-0.04em' }}>25:00</div>
          <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', marginTop: 3 }}>Focus · 1 / 4</div>
        </div>
      </>)}
    </div>
  )
}

export default function SmallPromoTile({ label = 'Small Promo Tile', filename = 'lomutab-small-promo-440x280.png' }) {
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

      // Capture at full design size (880×560), then scale canvas to 440×280
      wrap.style.width = `${W}px`
      wrap.style.height = `${H}px`
      wrap.style.overflow = 'visible'
      inner.style.transform = 'none'
      await new Promise(r => setTimeout(r, 150))

      const bigCanvas = await html2canvas(inner, { width: W, height: H, scale: 1, useCORS: true, backgroundColor: null, logging: false })

      // Scale down to exact 440×280
      const outCanvas = document.createElement('canvas')
      outCanvas.width  = W / 2
      outCanvas.height = H / 2
      const ctx = outCanvas.getContext('2d')
      ctx.drawImage(bigCanvas, 0, 0, W / 2, H / 2)

      inner.style.transform = `scale(${SCALE})`
      wrap.style.width  = `${W * SCALE}px`
      wrap.style.height = `${H * SCALE}px`
      wrap.style.overflow = 'hidden'

      const link = document.createElement('a')
      link.download = filename
      link.href = outCanvas.toDataURL('image/png')
      link.click()
    } catch (e) { console.error(e) }
    setDownloading(false)
  }

  return (
    <div className="asset-card">
      <div className="asset-card-header">
        <div>
          <p className="asset-label">{label}</p>
          <p className="asset-meta">440 × 280 px · PNG</p>
        </div>
        <button className="asset-download-btn" onClick={download} disabled={downloading}>
          {downloading
            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
            : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          }
          {downloading ? 'Rendering…' : 'Download PNG'}
        </button>
      </div>

      {/* Preview: 880×560 → scale(0.5) → 440×280 */}
      <div ref={wrapRef} style={{ width: W * SCALE, height: H * SCALE, overflow: 'hidden', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 8px 40px rgba(0,0,0,0.4)', flexShrink: 0 }}>
        <div ref={innerRef} style={{
          width: W, height: H,
          transform: `scale(${SCALE})`, transformOrigin: 'top left',
          background: '#0a0a10',
          position: 'relative',
          overflow: 'hidden',
          fontFamily: 'Inter, system-ui, sans-serif',
          display: 'flex',
          alignItems: 'center',
        }}>
          {/* Background glow */}
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 30% 50%, rgba(99,102,241,0.22) 0%, transparent 60%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 80% 80%, rgba(244,63,94,0.08) 0%, transparent 50%)', pointerEvents: 'none' }} />

          {/* Left side: branding + features */}
          <div style={{ flex: 1, padding: '48px 52px', display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
            {/* Logo + name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
              <Logo size={56} />
              <span style={{ fontSize: 30, fontWeight: 800, color: 'white', letterSpacing: '-0.03em' }}>LomuTab</span>
            </div>

            {/* Tagline */}
            <p style={{ fontSize: 22, fontWeight: 700, color: 'white', lineHeight: 1.25, letterSpacing: '-0.02em', margin: '0 0 8px' }}>
              Your new tab,<br />your way.
            </p>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', margin: '0 0 36px', lineHeight: 1.5 }}>
              Modular widgets. Free. No account.
            </p>

            {/* Feature pills */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {FEATURES.map(({ label, icon }) => (
                <div key={label} style={{
                  display: 'flex', alignItems: 'center', gap: 7,
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 8, padding: '6px 12px',
                  color: 'rgba(255,255,255,0.75)',
                }}>
                  {icon}
                  <span style={{ fontSize: 12, fontWeight: 500 }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right side: mini dashboard */}
          <div style={{ padding: '40px 44px 40px 0', position: 'relative', zIndex: 1 }}>
            <MiniDashboard />
          </div>
        </div>
      </div>
    </div>
  )
}
