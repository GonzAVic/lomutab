import React from 'react'
import { FileText, FilePlus } from 'lucide-react'
import { useDocsStore } from './useDocsStore'

function timeAgo(ts) {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}

function openDocInPanel(docId) {
  chrome.storage.session.set({ lomu_open_doc: docId }, () => {
    chrome.windows.getCurrent((win) => {
      chrome.sidePanel.open({ windowId: win.id })
    })
  })
}

export default function DocsWidget() {
  const { docs, createDoc } = useDocsStore()

  if (docs.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
        <FileText className="h-8 w-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">No documents yet.</p>
        <button
          onClick={() => createDoc('Untitled')}
          className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <FilePlus className="h-3.5 w-3.5" />
          New document
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b px-3 py-2 shrink-0">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          Docs <span className="font-normal opacity-50">· {docs.length}</span>
        </span>
        <button
          onClick={() => createDoc('Untitled')}
          className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title="New document"
        >
          <FilePlus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y">
        {docs.map((doc) => (
          <button
            key={doc.id}
            onClick={() => openDocInPanel(doc.id)}
            className="flex w-full items-start gap-2.5 px-3 py-2.5 hover:bg-accent/50 transition-colors text-left"
          >
            <FileText className="h-3.5 w-3.5 text-muted-foreground/60 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="truncate text-sm font-medium leading-tight">{doc.name}</div>
              {doc.preview ? (
                <div className="truncate text-xs text-muted-foreground mt-0.5">{doc.preview}</div>
              ) : null}
              <div className="text-[10px] text-muted-foreground/60 mt-0.5">{timeAgo(doc.updatedAt)}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
