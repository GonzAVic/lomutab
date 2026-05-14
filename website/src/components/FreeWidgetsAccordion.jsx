import React, { useState, useEffect } from 'react'
import ClockWidget from '@/widgets/clock/ClockWidget'
import WorldClockWidget from '@/widgets/world-clock/WorldClockWidget'
import CalendarWidget from '@/widgets/calendar/CalendarWidget'
import BookmarksWidget from '@/widgets/bookmarks/BookmarksWidget'
import NotesWidget from '@/widgets/notes/NotesWidget'
import CalculatorWidget from '@/widgets/calculator/CalculatorWidget'
import PomodoroWidget from '@/widgets/pomodoro/PomodoroWidget'

const DEMO_NOTE_ID = 'n_demo_landing'
const CONTENT_KEY = `note_content_${DEMO_NOTE_ID}`
const META_KEY = 'notes_meta'

const DEMO_NOTE_CONTENT = {
  content: {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Meeting notes' }] },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Review design mockups' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Set up API endpoints' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Plan sprint for next week' }] }] },
        ],
      },
    ],
  },
}

const DEMO_BOOKMARKS = [{
  id: '0',
  children: [{
    id: '1',
    title: 'Bookmarks Bar',
    children: [
      { id: '2', title: 'GitHub',    url: 'https://github.com' },
      { id: '3', title: 'Linear',    url: 'https://linear.app' },
      { id: '4', title: 'Figma',     url: 'https://figma.com' },
      { id: '5', title: 'Vercel',    url: 'https://vercel.com' },
      { id: '6', title: 'Notion',    url: 'https://notion.so' },
      {
        id: '7', title: 'Design',
        children: [
          { id: '8', title: 'Coolors',  url: 'https://coolors.co' },
          { id: '9', title: 'Awwwards', url: 'https://awwwards.com' },
        ],
      },
    ],
  }],
}]

function setupMocks() {
  if (!window.chrome?.bookmarks) {
    window.chrome = window.chrome || {}
    window.chrome.bookmarks = { getTree: (cb) => setTimeout(() => cb(DEMO_BOOKMARKS), 0) }
  }
  if (!localStorage.getItem(CONTENT_KEY)) {
    localStorage.setItem(CONTENT_KEY, JSON.stringify(DEMO_NOTE_CONTENT))
  }
  try {
    const raw = localStorage.getItem(META_KEY)
    const existing = raw ? JSON.parse(raw) : null
    const demoEntry = { id: DEMO_NOTE_ID, name: 'Meeting Notes', updatedAt: Date.now() }
    if (existing) {
      if (!existing.notes[DEMO_NOTE_ID]) {
        existing.notes[DEMO_NOTE_ID] = demoEntry
        existing.order = [DEMO_NOTE_ID, ...existing.order]
        localStorage.setItem(META_KEY, JSON.stringify(existing))
      }
    } else {
      localStorage.setItem(META_KEY, JSON.stringify({ notes: { [DEMO_NOTE_ID]: demoEntry }, order: [DEMO_NOTE_ID] }))
    }
  } catch { /* ignore */ }
}

const ChevronDown = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
)

function ScreenshotPreview() {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'hsl(var(--background))' }}>
      <div style={{ padding: '8px 10px', borderBottom: '1px solid hsl(var(--border))', display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
        {['↗ Arrow', 'T Text', '▭ Highlight', '■ Redact', '⌗ Crop'].map(t => (
          <span key={t} style={{ padding: '3px 8px', borderRadius: '6px', border: '1px solid hsl(var(--border))', fontSize: '11px', background: 'hsl(var(--card))', color: 'hsl(var(--foreground))', cursor: 'default' }}>{t}</span>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'hsl(var(--muted-foreground))' }}>Copy to clipboard</span>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', background: 'linear-gradient(135deg, #e0e7ff 0%, #f0f9ff 100%)', position: 'relative' }}>
        <div style={{ width: '88%', background: 'white', borderRadius: '10px', padding: '18px', boxShadow: '0 6px 24px rgba(0,0,0,0.13)', position: 'relative' }}>
          <div style={{ height: '9px', width: '55%', background: '#1f2937', borderRadius: '4px', marginBottom: '10px' }} />
          <div style={{ height: '6px', width: '85%', background: '#e5e7eb', borderRadius: '3px', marginBottom: '7px' }} />
          <div style={{ height: '6px', width: '70%', background: '#e5e7eb', borderRadius: '3px', marginBottom: '7px' }} />
          <div style={{ height: '6px', width: '78%', background: '#e5e7eb', borderRadius: '3px' }} />
          <div style={{ position: 'absolute', top: '-12px', right: '24px', background: '#6366f1', color: 'white', fontSize: '10px', fontWeight: 600, padding: '3px 8px', borderRadius: '4px', whiteSpace: 'nowrap' }}>
            Click this
          </div>
          <svg style={{ position: 'absolute', top: '-22px', right: '64px', overflow: 'visible', pointerEvents: 'none' }} width="1" height="1">
            <defs><marker id="ah" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5 Z" fill="#6366f1"/></marker></defs>
            <line x1="-30" y1="-8" x2="-8" y2="4" stroke="#6366f1" strokeWidth="2" markerEnd="url(#ah)"/>
          </svg>
        </div>
      </div>
    </div>
  )
}

function InspectorPreview() {
  const fonts = [
    { name: 'Inter', size: '16px', weight: '400', tag: 'body' },
    { name: 'Inter', size: '24px', weight: '700', tag: 'h1' },
    { name: 'JetBrains Mono', size: '13px', weight: '500', tag: 'code' },
  ]
  const colors = ['#0a0a0f', '#6366f1', '#71717a', '#ffffff', '#f9fafb', '#e5e7eb']
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'hsl(var(--background))' }}>
      <div style={{ padding: '10px 14px', borderBottom: '1px solid hsl(var(--border))' }}>
        <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'hsl(var(--muted-foreground))' }}>Font Inspector</div>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {fonts.map(f => (
          <div key={f.tag} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--foreground))' }}>{f.name}</div>
              <div style={{ fontSize: '11px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>{f.size} · {f.weight}</div>
            </div>
            <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', background: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))', fontFamily: 'monospace' }}>{f.tag}</span>
          </div>
        ))}
        <div>
          <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'hsl(var(--muted-foreground))', marginBottom: '8px' }}>Page Colors</div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {colors.map(c => (
              <div key={c} title={c} style={{ width: '24px', height: '24px', borderRadius: '6px', background: c, border: '1px solid hsl(var(--border))', cursor: 'default' }} />
            ))}
          </div>
        </div>
        <div style={{ marginTop: '4px', padding: '8px 10px', borderRadius: '8px', background: 'hsl(var(--muted))', fontSize: '11px', color: 'hsl(var(--muted-foreground))' }}>
          🔒 Spacing · Meta tags · Breakpoints — Pro
        </div>
      </div>
    </div>
  )
}

const WIDGETS = [
  {
    id: 'clock',
    name: 'Clock', meta: 'Live time',
    desc: 'Live time with timezone support and 12h / 24h format.',
    caption: 'Live — updates every second.',
    height: 220,
    config: { timezone: 'local', format: '24h', showDate: true, showSeconds: true },
    Component: ClockWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>,
  },
  {
    id: 'world-clock',
    name: 'World Clock', meta: 'Multi-timezone',
    desc: 'Multiple timezones at a glance, with day-offset indicators when it\'s already tomorrow somewhere.',
    caption: 'All clocks tick live.',
    height: 300,
    config: {
      clocks: [
        { label: 'New York', timezone: 'America/New_York' },
        { label: 'London',   timezone: 'Europe/London' },
        { label: 'Dubai',    timezone: 'Asia/Dubai' },
        { label: 'Tokyo',    timezone: 'Asia/Tokyo' },
      ],
      format: '24h',
    },
    Component: WorldClockWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/></svg>,
  },
  {
    id: 'calendar',
    name: 'Calendar', meta: 'Monthly view',
    desc: 'Monthly view with today highlighted and your week-start preference.',
    caption: 'Current month — today is highlighted.',
    height: 280,
    config: { startOnMonday: true },
    Component: CalendarWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/></svg>,
  },
  {
    id: 'bookmarks',
    name: 'Bookmarks', meta: 'With favicons',
    desc: 'Quick access to your bookmarks and folders, rendered with their real favicons.',
    caption: 'Uses your real Chrome bookmarks — folders and favicons included.',
    height: 300,
    config: { rootFolderId: '1' },
    Component: BookmarksWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>,
  },
  {
    id: 'notes',
    name: 'Notes', meta: 'Rich text',
    desc: 'Write and save notes instantly — always there when you open a tab.',
    caption: 'Rich text with autosave.',
    height: 300,
    config: { fontSize: 'sm', noteId: DEMO_NOTE_ID },
    Component: NotesWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  },
  {
    id: 'calculator',
    name: 'Calculator', meta: '+ unit converter',
    desc: 'Full calculator and unit converter — length, weight, temperature, all built in.',
    caption: 'Fully interactive — try it.',
    height: 400,
    config: {},
    Component: CalculatorWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="8" y2="18"/><line x1="12" y1="18" x2="12" y2="18"/><line x1="16" y1="18" x2="16" y2="18"/></svg>,
  },
  {
    id: 'pomodoro',
    name: 'Pomodoro', meta: '25 / 5',
    desc: '25/5 focus timer with circular progress and daily session tracking.',
    caption: 'Live timer — fully interactive.',
    height: 320,
    config: { workDuration: 25, breakDuration: 5, longBreakDuration: 15, sessionsUntilLongBreak: 4, autoStart: false },
    Component: PomodoroWidget,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 15 15"/><line x1="9" y1="2" x2="15" y2="2"/></svg>,
  },
  {
    id: 'screenshot',
    name: 'Screenshot', meta: 'Annotate & copy',
    desc: 'Capture the active tab, annotate with arrows, text and redactions, then copy to clipboard — all without leaving Chrome.',
    caption: 'Capture, annotate and export — fully free, no limits.',
    height: 280,
    config: {},
    Component: ScreenshotPreview,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>,
  },
  {
    id: 'inspector',
    name: 'Inspector', meta: 'Font & color',
    desc: 'Inspect fonts, sizes, weights and color palette of any page — without opening DevTools.',
    caption: 'Free: font inspector + page colors. Spacing, meta tags and breakpoints on Pro.',
    height: 310,
    config: {},
    Component: InspectorPreview,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>,
  },
]

export default function FreeWidgetsAccordion() {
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
                <span className="widget-tag free">Free</span>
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
                    className="widget-demo-frame light"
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
