import React, { useState, useEffect, useRef } from 'react'
import { X, ChevronRight, ChevronDown, Copy } from 'lucide-react'
import { cn } from '@/shared/utils'

function getDomain(url) {
  try { return new URL(url).hostname } catch { return 'other' }
}

function Favicon({ url, favIconUrl }) {
  const letter = getDomain(url)?.[0]?.toUpperCase() ?? '?'
  if (favIconUrl) {
    return (
      <img
        src={favIconUrl}
        className="h-3.5 w-3.5 shrink-0 rounded-sm"
        alt=""
        onError={(e) => { e.target.replaceWith(Object.assign(document.createElement('span'), { textContent: letter, className: 'h-3.5 w-3.5 shrink-0 rounded-sm bg-muted text-[8px] font-bold flex items-center justify-center text-muted-foreground' })) }}
      />
    )
  }
  return (
    <span className="h-3.5 w-3.5 shrink-0 rounded-sm bg-muted text-[8px] font-bold flex items-center justify-center text-muted-foreground">
      {letter}
    </span>
  )
}

export default function TabManagerWidget() {
  const [tabs, setTabs] = useState([])
  const [expanded, setExpanded] = useState(new Set())
  const timerRef = useRef(null)

  function refresh() {
    chrome.tabs.query({}, (allTabs) => {
      setTabs(
        allTabs.filter(
          (t) => t.url && !t.url.startsWith('chrome://') && !t.url.startsWith('chrome-extension://')
        )
      )
    })
  }

  useEffect(() => {
    refresh()
    function debounced() {
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(refresh, 300)
    }
    chrome.tabs.onCreated.addListener(debounced)
    chrome.tabs.onRemoved.addListener(debounced)
    chrome.tabs.onUpdated.addListener(debounced)
    return () => {
      clearTimeout(timerRef.current)
      chrome.tabs.onCreated.removeListener(debounced)
      chrome.tabs.onRemoved.removeListener(debounced)
      chrome.tabs.onUpdated.removeListener(debounced)
    }
  }, [])

  function closeTab(e, tabId) {
    e.stopPropagation()
    chrome.tabs.remove(tabId)
  }

  function focusTab(tab) {
    chrome.tabs.update(tab.id, { active: true })
    chrome.windows.update(tab.windowId, { focused: true })
  }

  function toggleDomain(domain) {
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(domain) ? next.delete(domain) : next.add(domain)
      return next
    })
  }

  // Group by domain, sorted by tab count desc
  const groupMap = {}
  tabs.forEach((tab) => {
    const domain = getDomain(tab.url)
    if (!groupMap[domain]) groupMap[domain] = []
    groupMap[domain].push(tab)
  })
  const groups = Object.keys(groupMap).sort((a, b) => groupMap[b].length - groupMap[a].length)

  // Detect duplicate URLs (keep first occurrence, mark the rest)
  const seenUrls = new Set()
  const dupeIds = new Set()
  tabs.forEach((tab) => {
    if (seenUrls.has(tab.url)) dupeIds.add(tab.id)
    else seenUrls.add(tab.url)
  })

  function closeDuplicates() {
    chrome.tabs.remove([...dupeIds])
  }

  return (
    <div className="flex h-full flex-col text-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-3 py-2 shrink-0 gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">
          <span className="font-semibold text-foreground">{tabs.length}</span> tabs
          &nbsp;·&nbsp;
          <span className="font-semibold text-foreground">{groups.length}</span> sites
        </span>
        {dupeIds.size > 0 && (
          <button
            onClick={closeDuplicates}
            className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium text-orange-500 hover:bg-orange-500/10 transition-colors shrink-0"
            title="Close duplicate tabs"
          >
            <Copy className="h-2.5 w-2.5" />
            {dupeIds.size} dupes
          </button>
        )}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {groups.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs text-muted-foreground">No tabs open</p>
          </div>
        )}

        {groups.map((domain) => {
          const domainTabs = groupMap[domain]
          const isExpanded = expanded.has(domain)

          return (
            <div key={domain}>
              {/* Domain header row */}
              <div
                className="group flex items-center gap-1.5 px-3 py-1.5 cursor-pointer select-none hover:bg-accent/50 transition-colors"
                onClick={() => toggleDomain(domain)}
              >
                {isExpanded
                  ? <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
                  : <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                }
                <span className="flex-1 min-w-0 truncate text-xs font-medium">{domain}</span>
                <span className="text-[10px] text-muted-foreground tabular-nums mr-1">
                  {domainTabs.length}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); chrome.tabs.remove(domainTabs.map((t) => t.id)) }}
                  className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
                  title={`Close all ${domain} tabs`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>

              {/* Individual tab rows */}
              {isExpanded && domainTabs.map((tab) => (
                <div
                  key={tab.id}
                  className={cn(
                    'group flex items-center gap-2 pl-7 pr-2 py-1 cursor-pointer hover:bg-accent/30 transition-colors',
                    tab.active && 'bg-primary/5'
                  )}
                  onClick={() => focusTab(tab)}
                >
                  <Favicon url={tab.url} favIconUrl={tab.favIconUrl} />
                  <span
                    className={cn(
                      'flex-1 min-w-0 truncate text-xs',
                      tab.active ? 'font-medium text-primary' : 'text-foreground/80'
                    )}
                  >
                    {tab.title || tab.url}
                  </span>
                  {dupeIds.has(tab.id) && (
                    <span className="shrink-0 text-[9px] font-medium text-orange-500">dupe</span>
                  )}
                  <button
                    onClick={(e) => closeTab(e, tab.id)}
                    className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all shrink-0"
                    title="Close tab"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
