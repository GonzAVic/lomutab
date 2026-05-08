import React, { useState, useEffect } from 'react'
import ClockWidget from '@/widgets/clock/ClockWidget'
import BookmarksWidget from '@/widgets/bookmarks/BookmarksWidget'
import PomodoroWidget from '@/widgets/pomodoro/PomodoroWidget'
import NotesWidget from '@/widgets/notes/NotesWidget'
import CalculatorWidget from '@/widgets/calculator/CalculatorWidget'
import ColorToolsWidget from '@/widgets/color-tools/ColorToolsWidget'

const DEMO_NOTE_ID = 'n_demo_landing'
const CONTENT_KEY = `note_content_${DEMO_NOTE_ID}`
const META_KEY = 'notes_meta'

const DEMO_NOTE_CONTENT = {
  content: {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'Meeting notes' }],
      },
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
      { id: '2', title: 'Figma',    url: 'https://figma.com' },
      { id: '3', title: 'GitHub',   url: 'https://github.com' },
      { id: '4', title: 'Linear',   url: 'https://linear.app' },
      { id: '5', title: 'Notion',   url: 'https://notion.so' },
      { id: '6', title: 'Vercel',   url: 'https://vercel.com' },
      {
        id: '7', title: 'Design',
        children: [
          { id: '8', title: 'Coolors',   url: 'https://coolors.co' },
          { id: '9', title: 'Awwwards',  url: 'https://awwwards.com' },
        ],
      },
    ],
  }],
}]

function setupMocks() {
  // Mock chrome.bookmarks (not available outside the extension)
  if (!window.chrome?.bookmarks) {
    window.chrome = window.chrome || {}
    window.chrome.bookmarks = {
      getTree: (cb) => setTimeout(() => cb(DEMO_BOOKMARKS), 0),
    }
  }

  // Seed demo note content into localStorage (used by storage.js fallback)
  if (!localStorage.getItem(CONTENT_KEY)) {
    localStorage.setItem(CONTENT_KEY, JSON.stringify(DEMO_NOTE_CONTENT))
  }

  // Add demo note to notes_meta without overwriting existing notes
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
      localStorage.setItem(META_KEY, JSON.stringify({
        notes: { [DEMO_NOTE_ID]: demoEntry },
        order: [DEMO_NOTE_ID],
      }))
    }
  } catch {
    // ignore parse errors
  }
}

export default function HeroDashboard() {
  const [ready, setReady] = useState(false)
  const [colorConfig, setColorConfig] = useState({
    palette: ['#6366f1', '#f43f5e', '#34d399', '#fb923c'],
    copyFormat: 'hex',
    paletteSize: 10,
  })

  useEffect(() => {
    setupMocks()
    setReady(true)
  }, [])

  if (!ready) return null

  return (
    <div className="dashboard">
      {/* Clock — col 1, row 1 */}
      <div className="dwidget dw-clock">
        <div className="dw-hdr">Clock</div>
        <div className="dw-body" style={{ padding: 0 }}>
          <ClockWidget config={{ timezone: 'local', format: '24h', showDate: true, showSeconds: false }} />
        </div>
      </div>

      {/* Bookmarks — col 1, row 2 */}
      <div className="dwidget dw-bookmarks">
        <div className="dw-hdr">Bookmarks</div>
        <div className="dw-body" style={{ padding: 0 }}>
          <BookmarksWidget config={{ rootFolderId: '1' }} />
        </div>
      </div>

      {/* Notes — col 2–3, row 1–2 */}
      <div className="dwidget dw-notes">
        <div className="dw-hdr">Notes</div>
        <div className="dw-body" style={{ padding: 0 }}>
          <NotesWidget
            config={{ fontSize: 'sm', noteId: DEMO_NOTE_ID }}
            onConfigChange={() => {}}
          />
        </div>
      </div>

      {/* Color Tools — col 4, row 1–2 */}
      <div className="dwidget dw-colortools" style={{ gridRow: '1 / 3' }}>
        <div className="dw-hdr">Color Tools</div>
        <div className="dw-body" style={{ padding: 0 }}>
          <ColorToolsWidget config={colorConfig} onConfigChange={setColorConfig} />
        </div>
      </div>

      {/* Pomodoro — col 1–2, row 3 */}
      <div className="dwidget dw-pomodoro">
        <div className="dw-hdr">Pomodoro</div>
        <div className="dw-body" style={{ padding: 0 }}>
          <PomodoroWidget config={{ workDuration: 25, breakDuration: 5, longBreakDuration: 15, sessionsUntilLongBreak: 4 }} />
        </div>
      </div>

      {/* Calculator — col 3–4, row 3 */}
      <div className="dwidget dw-calc" style={{ gridColumn: '3 / 5' }}>
        <div className="dw-hdr">Calculator</div>
        <div className="dw-body" style={{ padding: 0 }}>
          <CalculatorWidget />
        </div>
      </div>
    </div>
  )
}
