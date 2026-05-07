import React, { useState, useEffect, useCallback } from 'react'
import { Clipboard, Copy, Check, Trash2, X } from 'lucide-react'
import { cn } from '@/shared/utils'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

const MAX_FREE = 20
const STORAGE_KEY = 'clipboard_history'

function useClipboardHistory() {
  const [history, setHistory] = useState([])

  const load = useCallback(() => {
    chrome.storage.local.get([STORAGE_KEY], (data) => {
      setHistory(data[STORAGE_KEY] ?? [])
    })
  }, [])

  useEffect(() => {
    load()
    const listener = (changes) => {
      if (changes[STORAGE_KEY]) setHistory(changes[STORAGE_KEY].newValue ?? [])
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [load])

  function remove(ts) {
    chrome.storage.local.get([STORAGE_KEY], (data) => {
      const next = (data[STORAGE_KEY] ?? []).filter((e) => e.ts !== ts)
      chrome.storage.local.set({ [STORAGE_KEY]: next })
    })
  }

  function clearAll() {
    chrome.storage.local.set({ [STORAGE_KEY]: [] })
  }

  return { history, remove, clearAll }
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }
  return (
    <button onClick={copy} className="rounded p-1 hover:bg-muted transition-colors shrink-0">
      {copied
        ? <Check className="h-3 w-3 text-green-500" />
        : <Copy className="h-3 w-3 text-muted-foreground" />}
    </button>
  )
}

export default function ClipboardSidePanel() {
  const { history, remove, clearAll } = useClipboardHistory()
  const visible = history.slice(0, MAX_FREE)

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Clipboard History</p>
          <p className="text-[10px] text-muted-foreground">Last {MAX_FREE} copies across all tabs</p>
        </div>
        {history.length > 0 && (
          <button
            onClick={clearAll}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
            title="Clear all"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {visible.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <Clipboard className="h-8 w-8 text-muted-foreground/30" />
            <p className="text-xs text-muted-foreground">
              Nothing copied yet.<br />Copy text on any page and it'll appear here.
            </p>
          </div>
        ) : (
          visible.map((entry) => (
            <div
              key={entry.ts}
              className="group flex items-start gap-2 px-4 py-2.5 border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
              onClick={() => navigator.clipboard.writeText(entry.text)}
            >
              <div className="flex-1 min-w-0">
                <p className="text-xs leading-relaxed line-clamp-3 break-words">{entry.text}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{dayjs(entry.ts).fromNow()}</p>
              </div>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5">
                <CopyButton text={entry.text} />
                <button
                  onClick={(e) => { e.stopPropagation(); remove(entry.ts) }}
                  className="rounded p-1 hover:bg-muted transition-colors"
                >
                  <X className="h-3 w-3 text-muted-foreground" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
