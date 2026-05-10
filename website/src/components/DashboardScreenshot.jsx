import React, { useRef, useState, useEffect } from 'react'
import ClockWidget from '@/widgets/clock/ClockWidget'
import BookmarksWidget from '@/widgets/bookmarks/BookmarksWidget'
import PomodoroWidget from '@/widgets/pomodoro/PomodoroWidget'
import NotesWidget from '@/widgets/notes/NotesWidget'
import CalculatorWidget from '@/widgets/calculator/CalculatorWidget'
import ColorToolsWidget from '@/widgets/color-tools/ColorToolsWidget'

const DEMO_NOTE_ID = 'n_assets_demo'
const CONTENT_KEY = `note_content_${DEMO_NOTE_ID}`
const META_KEY = 'notes_meta'

const DEMO_NOTE_CONTENT = {
  content: {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Sprint Planning' }] },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Finalize API schema with backend team' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Design review for onboarding flow' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Set up staging environment' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Write unit tests for auth module' }] }] },
        ],
      },
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Ideas' }] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Add dark mode toggle to user preferences. Consider keyboard shortcut (⌘ + Shift + D).' }] },
    ],
  },
}

const DEMO_BOOKMARKS = [{
  id: '0',
  children: [{
    id: '1',
    title: 'Bookmarks Bar',
    children: [
      { id: '2', title: 'Figma',   url: 'https://figma.com' },
      { id: '3', title: 'GitHub',  url: 'https://github.com' },
      { id: '4', title: 'Linear',  url: 'https://linear.app' },
      { id: '5', title: 'Notion',  url: 'https://notion.so' },
      { id: '6', title: 'Vercel',  url: 'https://vercel.com' },
      {
        id: '7', title: 'Design',
        children: [
          { id: '8', title: 'Coolors',  url: 'https://coolors.co' },
          { id: '9', title: 'Dribbble', url: 'https://dribbble.com' },
        ],
      },
    ],
  }],
}]

function setupMocks() {
  window.chrome = window.chrome || {}
  if (!window.chrome.bookmarks) {
    window.chrome.bookmarks = {
      getTree: (cb) => setTimeout(() => cb(DEMO_BOOKMARKS), 0),
    }
  }
  if (!localStorage.getItem(CONTENT_KEY)) {
    localStorage.setItem(CONTENT_KEY, JSON.stringify(DEMO_NOTE_CONTENT))
  }
  try {
    const raw = localStorage.getItem(META_KEY)
    const existing = raw ? JSON.parse(raw) : null
    const entry = { id: DEMO_NOTE_ID, name: 'Sprint Planning', updatedAt: Date.now() }
    if (existing) {
      if (!existing.notes[DEMO_NOTE_ID]) {
        existing.notes[DEMO_NOTE_ID] = entry
        existing.order = [DEMO_NOTE_ID, ...existing.order]
        localStorage.setItem(META_KEY, JSON.stringify(existing))
      }
    } else {
      localStorage.setItem(META_KEY, JSON.stringify({
        notes: { [DEMO_NOTE_ID]: entry },
        order: [DEMO_NOTE_ID],
      }))
    }
  } catch {}
}

const SCALE = 0.5
const W = 1280
const H = 800

export default function DashboardScreenshot({ label = 'Screenshot 1 — Dashboard Overview', filename = 'lomutab-screenshot-1-dashboard.png' }) {
  const wrapRef = useRef(null)
  const innerRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [colorConfig, setColorConfig] = useState({
    palette: ['#6366f1', '#f43f5e', '#34d399', '#fb923c'],
    copyFormat: 'hex',
    paletteSize: 10,
  })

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

      // Temporarily show at full size for capture
      wrap.style.width = `${W}px`
      wrap.style.height = `${H}px`
      wrap.style.overflow = 'visible'
      inner.style.transform = 'none'

      await new Promise(r => setTimeout(r, 200))

      const canvas = await html2canvas(inner, {
        width: W,
        height: H,
        scale: 1,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      })

      // Restore display size
      inner.style.transform = `scale(${SCALE})`
      wrap.style.width = `${W * SCALE}px`
      wrap.style.height = `${H * SCALE}px`
      wrap.style.overflow = 'hidden'

      const link = document.createElement('a')
      link.download = filename
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (e) {
      console.error('html2canvas error', e)
    }
    setDownloading(false)
  }

  return (
    <div className="asset-card">
      <div className="asset-card-header">
        <div>
          <p className="asset-label">{label}</p>
          <p className="asset-meta">1280 × 800 px · PNG</p>
        </div>
        <button className="asset-download-btn" onClick={download} disabled={!ready || downloading}>
          {downloading ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          )}
          {downloading ? 'Rendering…' : 'Download PNG'}
        </button>
      </div>

      {/* Preview wrapper — displayed at 50% */}
      <div
        ref={wrapRef}
        style={{
          width: W * SCALE,
          height: H * SCALE,
          overflow: 'hidden',
          borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
          flexShrink: 0,
        }}
      >
        <div
          ref={innerRef}
          style={{
            width: W,
            height: H,
            transform: `scale(${SCALE})`,
            transformOrigin: 'top left',
            background: '#0d0d12',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          {/* Browser chrome bar */}
          <div style={{
            height: 40,
            background: '#1a1a24',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '0 18px',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', gap: 7 }}>
              {['#ff5f57','#ffbd2e','#28c840'].map(c => (
                <span key={c} style={{ width: 12, height: 12, borderRadius: '50%', background: c, display: 'block' }} />
              ))}
            </div>
            <div style={{
              flex: 1, maxWidth: 320, margin: '0 auto',
              background: 'rgba(255,255,255,0.06)',
              borderRadius: 6, height: 24,
              display: 'flex', alignItems: 'center',
              padding: '0 10px', gap: 6,
            }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', fontFamily: 'JetBrains Mono, monospace' }}>New Tab</span>
            </div>
          </div>

          {/* Dashboard grid */}
          {ready && (
            <div className="widget-demo-frame dark" style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gridTemplateRows: '168px 168px 1fr',
              gap: 8,
              padding: 10,
            }}>
              <div style={{ gridColumn: 1, gridRow: 1, background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(var(--border))', fontSize: 11, fontWeight: 500, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>Clock</div>
                <div style={{ flex: 1, overflow: 'hidden' }}><ClockWidget config={{ timezone: 'local', format: '24h', showDate: true, showSeconds: false }} /></div>
              </div>

              <div style={{ gridColumn: 1, gridRow: 2, background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(var(--border))', fontSize: 11, fontWeight: 500, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>Bookmarks</div>
                <div style={{ flex: 1, overflow: 'hidden' }}><BookmarksWidget config={{ rootFolderId: '1' }} /></div>
              </div>

              <div style={{ gridColumn: '2 / 4', gridRow: '1 / 3', background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(var(--border))', fontSize: 11, fontWeight: 500, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>Notes</div>
                <div style={{ flex: 1, overflow: 'hidden' }}><NotesWidget config={{ fontSize: 'sm', noteId: DEMO_NOTE_ID }} onConfigChange={() => {}} /></div>
              </div>

              <div style={{ gridColumn: 4, gridRow: '1 / 3', background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(var(--border))', fontSize: 11, fontWeight: 500, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>Color Tools</div>
                <div style={{ flex: 1, overflow: 'hidden' }}><ColorToolsWidget config={colorConfig} onConfigChange={setColorConfig} /></div>
              </div>

              <div style={{ gridColumn: '1 / 3', gridRow: 3, background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(var(--border))', fontSize: 11, fontWeight: 500, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>Pomodoro</div>
                <div style={{ flex: 1, overflow: 'hidden' }}><PomodoroWidget config={{ workDuration: 25, breakDuration: 5, longBreakDuration: 15, sessionsUntilLongBreak: 4 }} /></div>
              </div>

              <div style={{ gridColumn: '3 / 5', gridRow: 3, background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid hsl(var(--border))', fontSize: 11, fontWeight: 500, color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>Calculator</div>
                <div style={{ flex: 1, overflow: 'hidden' }}><CalculatorWidget /></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
