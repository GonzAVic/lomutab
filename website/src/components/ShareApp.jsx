import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { DocReadOnlyEditor } from '@/widgets/docs/DocReadOnlyEditor'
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

// ── Local copy + library helpers ──────────────────────────────────────────────

function nanoid(len = 10) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(len)))
    .map(b => chars[b % chars.length])
    .join('')
}

function saveLocal(id, data) {
  try { localStorage.setItem(`lomu_local_${id}`, JSON.stringify(data)) } catch {}
}

function loadLocal(id) {
  try { return JSON.parse(localStorage.getItem(`lomu_local_${id}`)) } catch { return null }
}

const LIBRARY_KEY = 'lomu_library'

function addToLibrary(id, name, type) {
  try {
    const lib = JSON.parse(localStorage.getItem(LIBRARY_KEY) || '[]')
    lib.unshift({ id, name, type, createdAt: Date.now() })
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(lib))
  } catch {}
}

// ── Extension detection hook ──────────────────────────────────────────────────

function useExtensionId() {
  const [extensionId, setExtensionId] = useState(null)
  useEffect(() => {
    const existing = document.documentElement.dataset.lomuId
    if (existing) { setExtensionId(existing); return }
    const handler = (e) => setExtensionId(e.detail.id)
    window.addEventListener('lomu:ready', handler, { once: true })
    return () => window.removeEventListener('lomu:ready', handler)
  }, [])
  return extensionId
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getTypeFromHash(hash) {
  if (hash.startsWith('#img='))    return 'screenshot'
  if (hash.startsWith('#doc='))    return 'doc'
  if (hash.startsWith('#p='))      return 'palette'
  if (hash.startsWith('#n='))      return 'note'
  if (hash.startsWith('#d='))      return 'bookmarks'
  if (hash.startsWith('#lo='))     return 'layout'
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

// ── Copy banner & local indicator ────────────────────────────────────────────

function CopyBanner({ onCopy, extensionId }) {
  const [extState, setExtState] = useState('idle') // idle | loading | done | error

  function handleExtension() {
    if (!extensionId) return
    setExtState('loading')
    // will be called with type/data from parent via onCopy('extension')
    onCopy('extension', { onResult: (ok) => setExtState(ok ? 'done' : 'error') })
  }

  if (extensionId) {
    return (
      <div className="copy-banner">
        <div className="copy-banner-info">
          <span className="copy-banner-title">Read-only</span>
          <span className="copy-banner-sub">Choose how to save a copy.</span>
        </div>
        <div className="copy-banner-actions">
          <button
            className={`copy-banner-btn-primary${extState === 'done' ? ' cb-success' : ''}`}
            onClick={handleExtension}
            disabled={extState === 'loading' || extState === 'done'}
          >
            <svg width="13" height="13" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
              <rect x="0" y="0" width="100" height="100" rx="22"/><rect x="22" y="22" width="22" height="22" rx="6" fill="white" opacity="0.95"/><rect x="56" y="22" width="22" height="22" rx="6" fill="white" opacity="0.7"/><rect x="22" y="56" width="22" height="22" rx="6" fill="white" opacity="0.55"/><rect x="56" y="56" width="22" height="22" rx="6" fill="white" opacity="0.85"/>
            </svg>
            {extState === 'loading' ? 'Adding…' : extState === 'done' ? '✓ Added to LomuTab' : extState === 'error' ? 'Failed — try again' : 'Add to LomuTab'}
          </button>
          <button className="copy-banner-btn-secondary" onClick={() => onCopy('browser')}>
            Save to browser
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="copy-banner">
      <div className="copy-banner-info">
        <span className="copy-banner-title">Read-only</span>
        <span className="copy-banner-sub">Create a local copy to edit this content on your device.</span>
      </div>
      <div className="copy-banner-actions">
        <button className="copy-banner-btn-primary" onClick={() => onCopy('browser')}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
          Save to browser
        </button>
        <a className="copy-banner-install" href="https://chrome.google.com/webstore" target="_blank" rel="noopener noreferrer">
          Have LomuTab? Add directly to your new tab →
        </a>
      </div>
    </div>
  )
}

function LocalIndicator({ onSave, saved }) {
  return (
    <div className="local-indicator">
      <span className="local-indicator-dot" />
      <span className="local-indicator-label">Your copy</span>
      <span className="local-indicator-sep">·</span>
      <span className="local-indicator-status">{saved ? 'Saved' : 'Saving…'}</span>
    </div>
  )
}

// ── Note view ─────────────────────────────────────────────────────────────────

function NoteEditor({ html, editable = false, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: html || '',
    editable,
    immediatelyRender: false,
    onUpdate: onChange ? ({ editor }) => onChange(editor.getHTML()) : undefined,
  })

  return <EditorContent editor={editor} className="tiptap" />
}


function NoteView({ data, cta, isLocal, localId, onCopy, extensionId }) {
  const [saved, setSaved] = useState(true)

  function handleChange(html) {
    setSaved(false)
    const updated = { ...data, html }
    saveLocal(localId, updated)
    setSaved(true)
  }

  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">{isLocal ? 'Your copy' : 'Shared note'}</p>
          <h1 className="collection-title">{data.name || 'Note'}</h1>
          {isLocal
            ? <LocalIndicator saved={saved} />
            : <CopyBanner extensionId={extensionId} onCopy={(mode, opts) => onCopy(mode, 'note', data, opts)} />
          }
          <div className={`note-card${isLocal ? ' note-card-editable' : ''}`}>
            <NoteEditor html={data.html || ''} editable={isLocal} onChange={isLocal ? handleChange : undefined} />
          </div>
        </div>
      </div>
      {!isLocal && <CTASection pick={cta} />}
    </>
  )
}

// ── Embed button ─────────────────────────────────────────────────────────────

function EmbedButton({ shareUrl }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    const embedUrl = shareUrl.includes('?')
      ? shareUrl + '&embed=1'
      : shareUrl + '?embed=1'
    const code = `<iframe src="${embedUrl}" width="100%" height="600" style="border:1px solid #e2e8f0;border-radius:8px;" frameborder="0"></iframe>`
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button className="badge-btn" onClick={copy}>
      {copied ? (
        <>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          Copied!
        </>
      ) : (
        <>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
          Copy embed code
        </>
      )}
    </button>
  )
}

// ── Badge button ──────────────────────────────────────────────────────────────

function BadgeButton({ docName }) {
  const [copied, setCopied] = useState(false)

  function shieldsLabel(name) {
    return encodeURIComponent(
      (name || 'docs').replace(/-/g, '--').replace(/_/g, '__').replace(/\s+/g, '_').slice(0, 40)
    )
  }

  function copy() {
    const url = window.location.href
    const label = shieldsLabel(docName)
    const badgeImg = `https://img.shields.io/badge/docs-${label}-6366f1?style=flat-square`
    const md = `[![${docName || 'Docs'} on LomuTab](${badgeImg})](${url})`
    navigator.clipboard.writeText(md).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button className="badge-btn" onClick={copy}>
      {copied ? (
        <>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          Copied!
        </>
      ) : (
        <>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>
          Copy README badge
        </>
      )}
    </button>
  )
}

// ── Doc view ──────────────────────────────────────────────────────────────────

function DocView({ data, cta, isLocal, localId, onCopy, extensionId, isEmbed }) {
  const [saved, setSaved] = useState(true)
  const shareUrl = typeof window !== 'undefined' ? window.location.href.replace(/[?&]embed=1/, '') : ''

  function handleChange(html) {
    setSaved(false)
    const updated = { ...data, html }
    saveLocal(localId, updated)
    setSaved(true)
  }

  if (isEmbed) {
    return (
      <div className="container">
        <div className="share-main">
          <h1 className="collection-title" style={{ fontSize: 22, marginBottom: 16 }}>{data.name || 'Document'}</h1>
          <DocReadOnlyEditor html={data.html || ''} />
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="share-watermark"
            style={{ marginTop: 24, display: 'inline-flex' }}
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
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">{isLocal ? 'Your copy' : 'Shared document'}</p>
          <h1 className="collection-title">{data.name || 'Document'}</h1>
          {isLocal
            ? <LocalIndicator saved={saved} />
            : <>
                <CopyBanner extensionId={extensionId} onCopy={(mode, opts) => onCopy(mode, 'doc', data, opts)} />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <EmbedButton shareUrl={shareUrl} />
                  <BadgeButton docName={data.name} />
                </div>
              </>
          }
          <div style={{ marginTop: 24 }}>
            <DocReadOnlyEditor
              html={data.html || ''}
              editable={isLocal}
              onChange={isLocal ? handleChange : undefined}
            />
          </div>
        </div>
      </div>
      {!isLocal && <CTASection pick={cta} />}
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

// ── Layout view ───────────────────────────────────────────────────────────────

const WIDGET_META = {
  clock:          { emoji: '🕐', name: 'Clock' },
  'world-clock':  { emoji: '🌍', name: 'World Clock' },
  calendar:       { emoji: '📅', name: 'Calendar' },
  calculator:     { emoji: '🔢', name: 'Calculator' },
  bookmarks:      { emoji: '🔖', name: 'Bookmarks' },
  notes:          { emoji: '📝', name: 'Notes' },
  pomodoro:       { emoji: '🍅', name: 'Pomodoro' },
  weather:        { emoji: '🌤', name: 'Weather' },
  stocks:         { emoji: '📈', name: 'Stocks' },
  'color-tools':  { emoji: '🎨', name: 'Color Tools' },
  'tab-manager':  { emoji: '📑', name: 'Tab Manager' },
  docs:           { emoji: '📄', name: 'Docs' },
  'http-triggers':{ emoji: '⚡', name: 'Webhook Buttons' },
  inspector:      { emoji: '🔍', name: 'Inspector' },
  clipboard:      { emoji: '📋', name: 'Clipboard' },
  screenshot:     { emoji: '📷', name: 'Screenshot' },
  'qr-code':      { emoji: '▣', name: 'QR Code' },
}

function LayoutView({ data, cta, extensionId }) {
  const [importState, setImportState] = useState(null)
  const widgets = data.widgets ?? []

  function handleImport() {
    if (!extensionId) return
    setImportState('loading')
    window.chrome?.runtime?.sendMessage(extensionId, {
      type: 'LOMU_IMPORT_LAYOUT',
      widgets,
    }, (response) => {
      setImportState(response?.ok ? 'success' : 'error')
    })
  }

  if (!widgets.length) {
    return <EmptyView title="Empty layout" sub="This layout has no widgets." cta={cta} />
  }

  return (
    <>
      <div className="container">
        <div className="share-main">
          <p className="collection-label">Shared layout</p>
          <h1 className="collection-title">{data.name || 'Dashboard Layout'}</h1>
          <p className="collection-count">{widgets.length} widget{widgets.length !== 1 ? 's' : ''}</p>

          {extensionId ? (
            <button
              className={`import-btn${importState === 'success' ? ' import-success' : ''}`}
              style={{ display: 'inline-flex' }}
              disabled={importState === 'loading' || importState === 'success'}
              onClick={handleImport}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
              </svg>
              {importState === 'loading' ? 'Importing…' : importState === 'success' ? '✓ Layout applied!' : importState === 'error' ? 'Failed — try again' : 'Import this layout'}
            </button>
          ) : (
            <a className="install-prompt" href="https://chromewebstore.google.com/detail/lomutab/fmpbbobgkmdhahmdhdfleolejmfphdce" target="_blank" rel="noopener noreferrer" style={{ display: 'flex' }}>
              <svg className="install-prompt-glyph" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <rect x="0" y="0" width="100" height="100" rx="22" fill="#6366f1"/>
                <rect x="22" y="22" width="22" height="22" rx="6" fill="#fff" opacity="0.95"/>
                <rect x="56" y="22" width="22" height="22" rx="6" fill="#fff" opacity="0.7"/>
                <rect x="22" y="56" width="22" height="22" rx="6" fill="#fff" opacity="0.55"/>
                <rect x="56" y="56" width="22" height="22" rx="6" fill="#fff" opacity="0.85"/>
              </svg>
              <div className="install-prompt-text">
                <span className="install-prompt-title">Import this layout into Chrome in one click</span>
                <span className="install-prompt-sub">Install LomuTab — free, no account needed →</span>
              </div>
            </a>
          )}

          <div className="bookmarks-grid" style={{ marginTop: '1.5rem' }}>
            {widgets.map((w, i) => {
              const meta = WIDGET_META[w.widgetId] ?? { emoji: '🧩', name: w.widgetId }
              return (
                <div key={i} className="bookmark-card" style={{ cursor: 'default' }}>
                  <div className="bookmark-favicon-fallback">{meta.emoji}</div>
                  <div className="bookmark-info">
                    <div className="bookmark-title">{meta.name}</div>
                    <div className="bookmark-domain">{w.w}×{w.h}</div>
                  </div>
                </div>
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
  const extensionId = useExtensionId()
  const isEmbed = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('embed') === '1'

  useEffect(() => {
    if (isEmbed) document.documentElement.classList.add('embed-mode')
  }, [isEmbed])

  function resolveView(hash, cta) {
    // Local copy stored in localStorage
    if (hash.startsWith('#local=')) {
      const id = hash.slice(7)
      const saved = loadLocal(id)
      if (!saved) {
        setView({ type: 'empty', title: 'Copy not found', sub: 'This local copy no longer exists on this device.', cta })
        return
      }
      document.title = `${saved.name || (saved.type === 'doc' ? 'Document' : 'Note')} · LomuTab`
      setView({ type: saved.type, data: saved, cta, isLocal: true, localId: id })
      return
    }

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

    if (hashType === 'layout' || data.type === 'layout') {
      document.title = `${data.name || 'Dashboard Layout'} · LomuTab`
      setView({ type: 'layout', data, cta })
      return
    }

    if (hashType === 'bookmarks' || Array.isArray(data.items)) {
      document.title = `${data.title || 'Collection'} · LomuTab`
      setView({ type: 'bookmarks', data, cta })
      return
    }

    setView({ type: 'empty', title: 'Nothing to show', sub: 'This collection appears to be empty or the link is invalid.', cta })
  }

  useEffect(() => {
    const cta = CTA_OPTIONS[Math.floor(Math.random() * CTA_OPTIONS.length)]
    const s = new URLSearchParams(window.location.search).get('s')
    if (s) {
      // Doc stored in Supabase — fetch hash and resolve
      supabase
        .from('shared_docs')
        .select('hash')
        .eq('id', s)
        .single()
        .then(({ data, error }) => {
          if (error || !data) {
            setView({ type: 'empty', title: 'Not found', sub: 'This link has expired or does not exist.', cta })
            return
          }
          resolveView(data.hash, cta)
        })
      return
    }
    resolveView(window.location.hash, cta)
  }, [])

  function handleCopy(mode, type, data, opts = {}) {
    if (mode === 'extension' && extensionId) {
      const msgType = type === 'doc' ? 'LOMU_IMPORT_DOC' : 'LOMU_IMPORT_NOTE'
      window.chrome?.runtime?.sendMessage(
        extensionId,
        { type: msgType, name: data.name, html: data.html },
        (res) => opts.onResult?.(res?.ok ?? false)
      )
      return
    }

    // browser copy
    const id = nanoid()
    const payload = { ...data, type }
    saveLocal(id, payload)
    addToLibrary(id, data.name || (type === 'doc' ? 'Document' : 'Note'), type)
    window.dispatchEvent(new CustomEvent('lomu:library-updated'))
    const newHash = `#local=${id}`
    history.replaceState(null, '', newHash)
    const cta = CTA_OPTIONS[Math.floor(Math.random() * CTA_OPTIONS.length)]
    resolveView(newHash, cta)
  }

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
      {view.type === 'doc'        && <DocView data={view.data} cta={view.cta} isLocal={view.isLocal} localId={view.localId} onCopy={handleCopy} extensionId={extensionId} isEmbed={isEmbed} />}
      {view.type === 'palette'    && <PaletteView data={view.data} cta={view.cta} />}
      {view.type === 'note'       && <NoteView data={view.data} cta={view.cta} isLocal={view.isLocal} localId={view.localId} onCopy={handleCopy} extensionId={extensionId} />}
      {view.type === 'bookmarks'  && <BookmarksView data={view.data} cta={view.cta} />}
      {view.type === 'layout'     && <LayoutView data={view.data} cta={view.cta} extensionId={extensionId} />}
      {(view.type === 'empty' || (!view.type && view.title)) && <EmptyView title={view.title} sub={view.sub} cta={view.cta} />}
      <ShareWatermark />
    </>
  )
}
