import React, { useState, useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import { StepBlock } from '@/widgets/docs/StepBlock'
import ColorToolsWidget from '@/widgets/color-tools/ColorToolsWidget'
import ClockWidget from '@/widgets/clock/ClockWidget'
import PomodoroWidget from '@/widgets/pomodoro/PomodoroWidget'
import CalendarWidget from '@/widgets/calendar/CalendarWidget'

// ── Share watermark ───────────────────────────────────────────────────────────

function ShareWatermark() {
  return (
    <a
      className="share-watermark"
      href="https://chromewebstore.google.com/detail/lomutab/fmpbbobgkmdhahmdhdfleolejmfphdce"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Made with LomuTab — Get it free on Chrome"
    >
      <svg className="share-watermark-glyph" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="0" y="0" width="100" height="100" rx="22" fill="#6366f1"/>
        <rect x="22" y="22" width="22" height="22" rx="6" fill="#fff" opacity="0.95"/>
        <rect x="56" y="22" width="22" height="22" rx="6" fill="#fff" opacity="0.7"/>
        <rect x="22" y="56" width="22" height="22" rx="6" fill="#fff" opacity="0.55"/>
        <rect x="56" y="56" width="22" height="22" rx="6" fill="#fff" opacity="0.85"/>
      </svg>
      <div className="share-watermark-text">
        <span className="share-watermark-label">Made with</span>
        <span className="share-watermark-brand">LomuTab</span>
      </div>
    </a>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getTypeFromHash(hash) {
  if (hash.startsWith('#img='))    return 'screenshot'
  if (hash.startsWith('#doc='))    return 'doc'
  if (hash.startsWith('#p='))      return 'palette'
  if (hash.startsWith('#n='))      return 'note'
  if (hash.startsWith('#d='))      return 'bookmarks'
  return null
}

function fromBase64Url(raw) {
  let b64 = raw.replace(/-/g, '+').replace(/_/g, '/')
  const pad = b64.length % 4
  if (pad) b64 += '='.repeat(4 - pad)
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return JSON.parse(new TextDecoder().decode(bytes))
}

function decode(hash) {
  let raw = ''
  if (hash.startsWith('#doc='))  raw = hash.slice(5)
  else if (hash.startsWith('#d=') || hash.startsWith('#n=') || hash.startsWith('#p=')) raw = hash.slice(3)
  else raw = hash.slice(1)
  if (!raw) return null
  try { return fromBase64Url(raw) } catch {}
  try { return JSON.parse(decodeURIComponent(escape(atob(raw)))) } catch {}
  try { return JSON.parse(atob(raw)) } catch {}
  return null
}


function getFaviconUrl(url) {
  try { return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=32` }
  catch { return null }
}

function getDomain(url) {
  try { return new URL(url).hostname.replace('www.', '') }
  catch { return url }
}

// ── CTA widget options ────────────────────────────────────────────────────────

const CTA_OPTIONS = [
  {
    name: 'Clock',
    title: 'Start every tab <em>on time.</em>',
    sub: 'LomuTab puts a beautiful clock — and everything else you need — right on your new tab page. No distractions, just what matters.',
    height: 180,
    render: () => <ClockWidget config={{ timezone: 'local', format: '24h', showDate: true, showSeconds: false }} />,
  },
  {
    name: 'Pomodoro',
    title: 'Deep work, <em>built in.</em>',
    sub: 'LomuTab includes a Pomodoro timer so you can stay focused without switching apps. Start a session right from your new tab.',
    height: 300,
    render: () => <PomodoroWidget config={{ workDuration: 25, breakDuration: 5, longBreakDuration: 15, sessionsUntilLongBreak: 4, autoStart: false }} />,
  },
  {
    name: 'Calendar',
    title: 'Your month, <em>at a glance.</em>',
    sub: 'LomuTab puts a full calendar widget right on your new tab page. See your month, navigate dates, and stay on schedule without opening another app.',
    height: 320,
    render: () => <CalendarWidget config={{ startOnMonday: true }} />,
  },
  {
    name: 'Color Tools',
    title: 'Your palette, <em>always within reach.</em>',
    sub: 'Build, convert and share color palettes right from your new tab. HEX, RGB, HSL — copy any format in one click.',
    height: 380,
    render: () => <ColorToolsWidget config={{ palette: ['#6366f1','#818cf8','#f43f5e','#34d399'], copyFormat: 'hex', paletteSize: 10 }} onConfigChange={() => {}} />,
  },
]

// ── CTA section ───────────────────────────────────────────────────────────────

function CTASection({ pick }) {
  return (
    <section className="scta" style={{ display: 'block' }}>
      <div className="scta-inner">
        <div className="scta-text">
          <p className="scta-eyebrow">LomuTab</p>
          <h2 className="scta-title" dangerouslySetInnerHTML={{ __html: pick.title }} />
          <p className="scta-sub">{pick.sub}</p>
          <a className="scta-btn" href="https://chrome.google.com/webstore" target="_blank" rel="noopener noreferrer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/>
              <line x1="21.17" y1="8" x2="12" y2="8"/>
              <line x1="3.95" y1="6.06" x2="8.54" y2="14"/>
              <line x1="10.88" y1="21.94" x2="15.46" y2="14"/>
            </svg>
            Add to Chrome — it's free
          </a>
          <p className="scta-meta">Free forever · No account · One click</p>
        </div>

        <div className="scta-widget">
          <div className="scta-widget-titlebar">
            <div className="scta-widget-dots"><span /><span /><span /></div>
            <span className="scta-widget-name">{pick.name}</span>
          </div>
          <div
            className="widget-demo-frame dark"
            style={{ borderRadius: 0, height: pick.height, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          >
            {pick.render()}
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Palette view ──────────────────────────────────────────────────────────────

function PaletteView({ data, cta }) {
  const colors = data.colors ?? []
  const [config, setConfig] = useState({
    palette: colors,
    paletteSize: Math.max(colors.length, 10),
    copyFormat: 'hex',
  })

  if (!colors.length) {
    return <EmptyView title="Empty palette" sub="This palette has no colors." cta={cta} />
  }

  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">Shared palette</p>
          <h1 className="collection-title">Color Palette</h1>
          <p className="collection-count">{colors.length} color{colors.length !== 1 ? 's' : ''}</p>
          <div
            className="widget-demo-frame dark"
            style={{ borderRadius: 12, height: 420, display: 'flex', flexDirection: 'column', overflow: 'hidden', marginTop: 8 }}
          >
            <ColorToolsWidget config={config} onConfigChange={setConfig} />
          </div>
        </div>
      </div>
      <CTASection pick={cta} />
    </>
  )
}

// ── Note view ─────────────────────────────────────────────────────────────────

function NoteEditor({ html }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: html || '',
    editable: false,
    immediatelyRender: false,
  })

  return <EditorContent editor={editor} className="tiptap" />
}

function DocEditor({ html }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ inline: false, allowBase64: true }),
      StepBlock,
    ],
    content: html || '',
    editable: false,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'outline-none prose prose-sm max-w-none dark:prose-invert text-sm',
      },
    },
  })

  return <EditorContent editor={editor} />
}

function NoteView({ data, cta }) {
  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">Shared note</p>
          <h1 className="collection-title">{data.name || 'Note'}</h1>
          <div className="note-card">
            <NoteEditor html={data.html || ''} />
          </div>
        </div>
      </div>
      <CTASection pick={cta} />
    </>
  )
}

// ── Doc view ──────────────────────────────────────────────────────────────────

function DocView({ data, cta }) {
  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">Shared document</p>
          <h1 className="collection-title">{data.name || 'Document'}</h1>
          <div className="note-card">
            <DocEditor html={data.html || ''} />
          </div>
        </div>
      </div>
      <CTASection pick={cta} />
    </>
  )
}

// ── Bookmarks view ────────────────────────────────────────────────────────────

function BookmarksView({ data, cta }) {
  const [importState, setImportState] = useState('idle') // idle | loading | success | error
  const [extensionId, setExtensionId] = useState(null)

  useEffect(() => {
    const existingId = document.documentElement.dataset.lomuId
    if (existingId) { setExtensionId(existingId); return }
    const handler = (e) => setExtensionId(e.detail.id)
    window.addEventListener('lomu:ready', handler, { once: true })
    return () => window.removeEventListener('lomu:ready', handler)
  }, [])

  function handleImport() {
    if (!extensionId) return
    setImportState('loading')
    window.chrome?.runtime?.sendMessage(extensionId, {
      type: 'LOMU_IMPORT_BOOKMARKS',
      title: data.title,
      items: data.items,
    }, (response) => {
      setImportState(response?.ok ? 'success' : 'error')
    })
  }

  if (!data?.items?.length) {
    return <EmptyView title="Empty collection" sub="This collection has no bookmarks." cta={cta} />
  }

  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">Shared collection</p>
          <h1 className="collection-title">{data.title}</h1>
          <p className="collection-count">{data.items.length} bookmark{data.items.length !== 1 ? 's' : ''}</p>

          {extensionId ? (
            <button
              className={`import-btn${importState === 'success' ? ' import-success' : ''}`}
              style={{ display: 'inline-flex' }}
              disabled={importState === 'loading' || importState === 'success'}
              onClick={handleImport}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
              </svg>
              {importState === 'loading' ? 'Adding…' : importState === 'success' ? '✓ Added to Bookmarks' : importState === 'error' ? 'Failed — try again' : 'Add to my Bookmarks'}
            </button>
          ) : (
            <a className="install-prompt" href="https://chrome.google.com/webstore" target="_blank" rel="noopener noreferrer" style={{ display: 'flex' }}>
              <svg className="install-prompt-glyph" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <rect x="0" y="0" width="100" height="100" rx="22" fill="#6366f1"/>
                <rect x="22" y="22" width="22" height="22" rx="6" fill="#fff" opacity="0.95"/>
                <rect x="56" y="22" width="22" height="22" rx="6" fill="#fff" opacity="0.7"/>
                <rect x="22" y="56" width="22" height="22" rx="6" fill="#fff" opacity="0.55"/>
                <rect x="56" y="56" width="22" height="22" rx="6" fill="#fff" opacity="0.85"/>
              </svg>
              <div className="install-prompt-text">
                <span className="install-prompt-title">Add this collection to Chrome in one click</span>
                <span className="install-prompt-sub">Install LomuTab — free, no account needed →</span>
              </div>
            </a>
          )}

          <div className="bookmarks-grid">
            {data.items.map(({ title, url }, i) => {
              const src = getFaviconUrl(url)
              const fallback = (title?.[0] ?? '?').toUpperCase()
              return (
                <a key={i} className="bookmark-card" href={url} target="_blank" rel="noopener noreferrer">
                  {src
                    ? <img className="bookmark-favicon" src={src} alt="" onError={e => { e.target.replaceWith(Object.assign(document.createElement('div'), { className: 'bookmark-favicon-fallback', textContent: fallback })) }} />
                    : <div className="bookmark-favicon-fallback">{fallback}</div>
                  }
                  <div className="bookmark-info">
                    <div className="bookmark-title">{title || getDomain(url)}</div>
                    <div className="bookmark-domain">{getDomain(url)}</div>
                  </div>
                </a>
              )
            })}
          </div>
        </div>
      </div>
      <CTASection pick={cta} />
    </>
  )
}

// ── Screenshot view ───────────────────────────────────────────────────────────

function ScreenshotView({ b64, cta }) {
  let clean = b64.replace(/-/g, '+').replace(/_/g, '/')
  const pad = clean.length % 4
  if (pad) clean += '='.repeat(4 - pad)
  const dataURL = 'data:image/webp;base64,' + clean
  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">Share Image</p>
          <h1 className="collection-title">Share Image</h1>
          <img className="screenshot-img" src={dataURL} alt="Shared screenshot" />
          <a className="screenshot-download" href={dataURL} download="screenshot.webp">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download
          </a>
        </div>
      </div>
      <CTASection pick={cta} />
    </>
  )
}

// ── Empty / error ─────────────────────────────────────────────────────────────

function EmptyView({ title, sub, cta }) {
  return (
    <>
      <div className="container">
        <div className="share-main">
          <div className="share-empty">
            <h2>{title}</h2>
            <p>{sub}</p>
          </div>
        </div>
      </div>
      {cta && <CTASection pick={cta} />}
    </>
  )
}

// ── Root ──────────────────────────────────────────────────────────────────────

export default function ShareApp() {
  const [view, setView] = useState(null)

  useEffect(() => {
    const hash = window.location.hash
    const cta = CTA_OPTIONS[Math.floor(Math.random() * CTA_OPTIONS.length)]
    const hashType = getTypeFromHash(hash)

    if (hashType === 'screenshot') {
      setView({ type: 'screenshot', b64: hash.slice(5), cta })
      document.title = 'Share Image · LomuTab'
      return
    }

    const data = decode(hash)

    if (!data) {
      setView({ type: 'empty', title: 'Nothing to show', sub: 'This link appears to be invalid or expired.', cta })
      return
    }

    if (hashType === 'doc') {
      document.title = `${data.name || 'Document'} · LomuTab`
      setView({ type: 'doc', data, cta })
      return
    }

    if (hashType === 'palette') {
      document.title = 'Color Palette · LomuTab'
      setView({ type: 'palette', data, cta })
      return
    }

    if (hashType === 'note') {
      document.title = `${data.name || 'Note'} · LomuTab`
      setView({ type: 'note', data, cta })
      return
    }

    if (hashType === 'bookmarks' || Array.isArray(data.items)) {
      document.title = `${data.title || 'Collection'} · LomuTab`
      setView({ type: 'bookmarks', data, cta })
      return
    }

    setView({ type: 'empty', title: 'Nothing to show', sub: 'This collection appears to be empty or the link is invalid.', cta })
  }, [])

  if (!view) {
    return (
      <>
        <div className="container"><div className="share-main"><p className="share-loading">Loading…</p></div></div>
        <ShareWatermark />
      </>
    )
  }

  return (
    <>
      {view.type === 'screenshot' && <ScreenshotView b64={view.b64} cta={view.cta} />}
      {view.type === 'doc'        && <DocView data={view.data} cta={view.cta} />}
      {view.type === 'palette'    && <PaletteView data={view.data} cta={view.cta} />}
      {view.type === 'note'       && <NoteView data={view.data} cta={view.cta} />}
      {view.type === 'bookmarks'  && <BookmarksView data={view.data} cta={view.cta} />}
      {(view.type === 'empty' || (!view.type && view.title)) && <EmptyView title={view.title} sub={view.sub} cta={view.cta} />}
      <ShareWatermark />
    </>
  )
}
