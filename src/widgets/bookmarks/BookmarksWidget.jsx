import React, { useState, useEffect } from 'react'
import { Folder, ChevronRight, Home } from 'lucide-react'

function getFaviconUrl(url) {
  try {
    const { hostname } = new URL(url)
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`
  } catch {
    return null
  }
}

function FaviconImg({ url, name }) {
  const [errored, setErrored] = useState(false)
  const src = getFaviconUrl(url)

  if (!src || errored) {
    return (
      <div className="flex h-6 w-6 items-center justify-center rounded-sm bg-muted text-[10px] font-bold uppercase text-muted-foreground">
        {name?.[0] ?? '?'}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt=""
      width={24}
      height={24}
      className="h-6 w-6 rounded-sm object-contain"
      onError={() => setErrored(true)}
    />
  )
}

export default function BookmarksWidget({ config }) {
  const { rootFolderId = '1' } = config

  const [tree, setTree] = useState(null)
  const [stack, setStack] = useState([])
  const [items, setItems] = useState([])

  useEffect(() => {
    chrome.bookmarks.getTree((results) => {
      setTree(results)
    })
  }, [])

  useEffect(() => {
    if (!tree) return

    const folderId = stack.length > 0 ? stack[stack.length - 1].id : rootFolderId

    function findNode(nodes, id) {
      for (const node of nodes) {
        if (node.id === id) return node
        if (node.children) {
          const found = findNode(node.children, id)
          if (found) return found
        }
      }
      return null
    }

    const node = findNode(tree, folderId)
    setItems(node?.children ?? [])
  }, [tree, stack, rootFolderId])

  function enterFolder(node) {
    setStack((s) => [...s, { id: node.id, title: node.title }])
  }

  function goHome() {
    setStack([])
  }

  function goToIndex(index) {
    setStack((s) => s.slice(0, index + 1))
  }

  const folders = items.filter((i) => !i.url)
  const links = items.filter((i) => i.url)
  const sorted = [...folders, ...links]

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Breadcrumb */}
      {stack.length > 0 && (
        <div className="flex items-center gap-1 border-b px-3 py-1.5 text-xs text-muted-foreground overflow-x-auto shrink-0">
          <button onClick={goHome} className="hover:text-foreground shrink-0">
            <Home className="h-3 w-3" />
          </button>
          {stack.map((s, i) => (
            <React.Fragment key={s.id}>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <button
                onClick={() => goToIndex(i)}
                className="hover:text-foreground truncate max-w-[80px]"
              >
                {s.title}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Compact list */}
      <div className="flex-1 overflow-y-auto py-1">
        {sorted.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No bookmarks here.</p>
        ) : (
          sorted.map((item) => (
            <button
              key={item.id}
              onClick={() => item.url ? window.open(item.url, '_blank') : enterFolder(item)}
              title={item.title}
              className="flex w-full items-center gap-2.5 px-3 py-1.5 transition-colors hover:bg-accent"
            >
              {item.url ? (
                <FaviconImg url={item.url} name={item.title} />
              ) : (
                <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate text-sm">{item.title}</span>
              {!item.url && <ChevronRight className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" />}
            </button>
          ))
        )}
      </div>
    </div>
  )
}
