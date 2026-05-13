import React, { useState, useEffect } from 'react'

const LIBRARY_KEY = 'lomu_library'

function getLibrary() {
  try { return JSON.parse(localStorage.getItem(LIBRARY_KEY) || '[]') } catch { return [] }
}

function removeFromLibrary(id) {
  try {
    const lib = getLibrary().filter(item => item.id !== id)
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(lib))
    localStorage.removeItem(`lomu_local_${id}`)
  } catch {}
}

function timeAgo(ts) {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  const h = Math.floor(diff / 3600000)
  const d = Math.floor(diff / 86400000)
  if (d > 0) return `${d}d ago`
  if (h > 0) return `${h}h ago`
  if (m > 0) return `${m}m ago`
  return 'just now'
}

function DocIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="8" y1="13" x2="16" y2="13"/>
      <line x1="8" y1="17" x2="13" y2="17"/>
    </svg>
  )
}

function NoteIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  )
}

export default function LibraryDrawer() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])

  function refresh() { setItems(getLibrary()) }

  useEffect(() => {
    refresh()
    const openHandler = () => { refresh(); setOpen(true) }
    const updateHandler = () => refresh()
    window.addEventListener('lomu:open-library', openHandler)
    window.addEventListener('lomu:library-updated', updateHandler)
    return () => {
      window.removeEventListener('lomu:open-library', openHandler)
      window.removeEventListener('lomu:library-updated', updateHandler)
    }
  }, [])

  function handleDelete(e, id) {
    e.preventDefault()
    e.stopPropagation()
    removeFromLibrary(id)
    refresh()
  }

  if (!open) return null

  return (
    <>
      <div className="lib-overlay" onClick={() => setOpen(false)} />
      <div className="lib-drawer">
        <div className="lib-header">
          <div>
            <p className="lib-eyebrow">Browser library</p>
            <h2 className="lib-title">My copies</h2>
          </div>
          <button className="lib-close" onClick={() => setOpen(false)} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="lib-empty">
            <p className="lib-empty-title">No copies yet</p>
            <p className="lib-empty-sub">Open a shared doc or note and click "Save to browser" to create a local copy.</p>
          </div>
        ) : (
          <ul className="lib-list">
            {items.map(item => (
              <li key={item.id} className="lib-item">
                <a className="lib-item-link" href={`/share#local=${item.id}`} onClick={() => setOpen(false)}>
                  <span className="lib-item-icon">
                    {item.type === 'doc' ? <DocIcon /> : <NoteIcon />}
                  </span>
                  <span className="lib-item-body">
                    <span className="lib-item-name">{item.name || (item.type === 'doc' ? 'Document' : 'Note')}</span>
                    <span className="lib-item-meta">{item.type} · {timeAgo(item.createdAt)}</span>
                  </span>
                </a>
                <button className="lib-item-delete" onClick={(e) => handleDelete(e, item.id)} aria-label="Delete">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="lib-footer">Saved in this browser only · <a href="/share">lomutab.com/share</a></p>
      </div>
    </>
  )
}
