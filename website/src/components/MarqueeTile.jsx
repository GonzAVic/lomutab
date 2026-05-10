import React, { useRef, useState } from 'react'

// Target: 1400×560 px
// Designed at 1400×560, displayed at scale(0.5) = 700×280 preview
const W = 1400
const H = 560
const SCALE = 0.5

function Logo({ size = 64 }) {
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

const CHECK = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
)

// ── Dashboard preview (right side) ───────────────────────────────────────────
function DashboardPreview() {
  const gap = 8, pad = 12
  const PW = 760  // preview width
  const PH = H    // full height
  const cols = 4
  const rows = [160, 160, 200]
  const colW = (PW - pad * 2 - gap * (cols - 1)) / cols

  const card = { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }
  const hdr  = { height: 30, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid rgba(255,255,255,0.06)', fontSize: 10, fontWeight: 500, color: 'rgba(255,255,255,0.35)', flexShrink: 0 }

  return (
    <div style={{
      width: PW, height: PH, background: 'transparent',
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, ${colW}px)`,
      gridTemplateRows: rows.map(r => r + 'px').join(' '),
      gap, padding: pad,
      alignContent: 'start',
    }}>
      {/* Clock */}
      <div style={{ ...card, gridColumn: 1, gridRow: 1 }}>
        <div style={hdr}>Clock</div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 12px' }}>
          <div style={{ fontSize: 38, fontWeight: 800, color: 'white', letterSpacing: '-0.04em', lineHeight: 1 }}>14:27</div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 5 }}>Saturday, May 10</div>
        </div>
      </div>

      {/* Notes spans 2 cols × 2 rows */}
      <div style={{ ...card, gridColumn: '2 / 4', gridRow: '1 / 3' }}>
        <div style={hdr}>Notes</div>
        <div style={{ flex: 1, padding: '10px 12px' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 8 }}>Sprint Planning</div>
          {['Finalize API schema with backend team', 'Design review for onboarding flow', 'Set up staging environment', 'Write unit tests for auth module'].map(t => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5 }}>
              <div style={{ width: 4, height: 4, borderRadius: '50%', background: '#6366f1', flexShrink: 0 }}/>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Color Tools spans 1 col × 2 rows */}
      <div style={{ ...card, gridColumn: 4, gridRow: '1 / 3' }}>
        <div style={hdr}>Color Tools</div>
        <div style={{ flex: 1, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ width: '100%', height: 44, background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #f43f5e)', borderRadius: 8 }}/>
          {['#6366f1  →  RGB(99, 102, 241)', '#8b5cf6  →  HSL(262, 83%, 58%)'].map(s => (
            <div key={s} style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', fontFamily: 'JetBrains Mono, monospace' }}>{s}</div>
          ))}
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            {['#6366f1','#8b5cf6','#f43f5e','#34d399','#fb923c'].map(c => (
              <div key={c} style={{ width: 20, height: 20, borderRadius: 5, background: c }}/>
            ))}
          </div>
        </div>
      </div>

      {/* Bookmarks */}
      <div style={{ ...card, gridColumn: 1, gridRow: 2 }}>
        <div style={hdr}>Bookmarks</div>
        <div style={{ flex: 1, padding: '6px 12px' }}>
          {['Figma','GitHub','Linear','Notion'].map(b => (
            <div key={b} style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>{b}</div>
          ))}
        </div>
      </div>

      {/* Pomodoro */}
      <div style={{ ...card, gridColumn: '1 / 3', gridRow: 3 }}>
        <div style={hdr}>Pomodoro</div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: 44, fontWeight: 800, color: 'white', letterSpacing: '-0.04em', lineHeight: 1 }}>25:00</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginTop: 6 }}>Focus session · 1 of 4</div>
        </div>
      </div>

      {/* Calculator */}
      <div style={{ ...card, gridColumn: '3 / 5', gridRow: 3 }}>
        <div style={hdr}>Calculator</div>
        <div style={{ flex: 1, padding: '8px 12px', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 5, alignContent: 'start' }}>
          {['C','±','%','÷','7','8','9','×','4','5','6','-','1','2','3','+','0','.',<svg key="eq" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><line x1="5" y1="9" x2="19" y2="9"/><line x1="5" y1="15" x2="19" y2="15"/></svg>,'='].map((k, i) => (
            <div key={i} style={{ background: i === 19 ? '#6366f1' : 'rgba(255,255,255,0.07)', borderRadius: 6, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'white' }}>{k}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function MarqueeTile({ label = 'Marquee Promotional Tile', filename = 'lomutab-marquee-1400x560.png' }) {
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
          <p className="asset-meta">1400 × 560 px · PNG</p>
        </div>
        <button className="asset-download-btn" onClick={download} disabled={downloading}>
          {downloading
            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
            : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          }
          {downloading ? 'Rendering…' : 'Download PNG'}
        </button>
      </div>

      <div ref={wrapRef} style={{ width: W * SCALE, height: H * SCALE, overflow: 'hidden', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 40px rgba(0,0,0,0.5)', flexShrink: 0 }}>
        <div ref={innerRef} style={{
          width: W, height: H,
          transform: `scale(${SCALE})`, transformOrigin: 'top left',
          background: '#09090f',
          display: 'flex',
          fontFamily: 'Inter, system-ui, sans-serif',
          overflow: 'hidden',
          position: 'relative',
        }}>
          {/* Background glows */}
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 25% 50%, rgba(99,102,241,0.28) 0%, transparent 55%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 85% 30%, rgba(139,92,246,0.12) 0%, transparent 45%)', pointerEvents: 'none' }} />

          {/* Left: branding */}
          <div style={{ width: 640, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 72px', position: 'relative', zIndex: 1, flexShrink: 0 }}>
            {/* Logo row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 36 }}>
              <Logo size={64} />
              <span style={{ fontSize: 36, fontWeight: 800, color: 'white', letterSpacing: '-0.03em' }}>LomuTab</span>
            </div>

            {/* Headline */}
            <h1 style={{ fontSize: 44, fontWeight: 800, color: 'white', lineHeight: 1.15, letterSpacing: '-0.03em', margin: '0 0 14px' }}>
              Your new tab,<br />
              <span style={{ color: '#818cf8' }}>your way.</span>
            </h1>

            <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)', margin: '0 0 36px', lineHeight: 1.55 }}>
              A modular widget dashboard that replaces your new tab.<br />
              Free. No account. Everything stays on your device.
            </p>

            {/* Feature list */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                'Clock, Notes, Bookmarks, Pomodoro, Calendar, Calculator',
                'Color Tools, Weather, Stocks & Tab Manager (Pro)',
                'Side panel with Clipboard, QR Code & Inspector',
              ].map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  {CHECK}
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.4 }}>{f}</span>
                </div>
              ))}
            </div>

            {/* Badge */}
            <div style={{ marginTop: 36, display: 'flex', gap: 10 }}>
              <span style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 600 }}>Free tier available</span>
              <span style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 500 }}>Chrome MV3 · Open Source</span>
            </div>
          </div>

          {/* Divider */}
          <div style={{ width: 1, alignSelf: 'stretch', background: 'linear-gradient(to bottom, transparent, rgba(255,255,255,0.08) 20%, rgba(255,255,255,0.08) 80%, transparent)', margin: '0 4px', flexShrink: 0 }} />

          {/* Right: dashboard preview */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', overflow: 'hidden', position: 'relative', zIndex: 1 }}>
            <DashboardPreview />
          </div>
        </div>
      </div>
    </div>
  )
}
