import React, { useState, useEffect, useRef } from 'react'
import { Bookmark, Check, Folder, FolderPlus, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

function flattenFolders(nodes, depth = 0) {
  const result = []
  for (const node of nodes) {
    if (!node.url) {
      result.push({ id: node.id, title: node.title || 'Untitled', depth })
      if (node.children) result.push(...flattenFolders(node.children, depth + 1))
    }
  }
  return result
}

function loadFolders(setFolders) {
  chrome.bookmarks.getTree((results) => setFolders(flattenFolders(results)))
}

export default function BookmarksSidePanel({ currentTab }) {
  const [title, setTitle] = useState('')
  const [folderId, setFolderId] = useState('1')
  const [folders, setFolders] = useState([])
  const [saved, setSaved] = useState(false)
  const [recents, setRecents] = useState([])

  const [creatingFolder, setCreatingFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const newFolderInputRef = useRef(null)

  useEffect(() => {
    loadFolders(setFolders)
  }, [])

  useEffect(() => {
    if (currentTab?.title) setTitle(currentTab.title)
    setSaved(false)
  }, [currentTab?.url])

  useEffect(() => {
    if (creatingFolder) newFolderInputRef.current?.focus()
  }, [creatingFolder])

  function handleSave() {
    if (!currentTab?.url || !title.trim()) return
    chrome.bookmarks.create({ title: title.trim(), url: currentTab.url, parentId: folderId }, (bookmark) => {
      setSaved(true)
      setRecents((prev) => [{ title: bookmark.title, url: bookmark.url }, ...prev].slice(0, 5))
      setTimeout(() => setSaved(false), 2000)
    })
  }

  function handleCreateFolder() {
    const name = newFolderName.trim()
    if (!name) return
    chrome.bookmarks.create({ title: name, parentId: folderId }, (newFolder) => {
      setNewFolderName('')
      setCreatingFolder(false)
      loadFolders(setFolders)
      setFolderId(newFolder.id)
    })
  }

  function handleNewFolderKeyDown(e) {
    if (e.key === 'Enter') handleCreateFolder()
    if (e.key === 'Escape') {
      setCreatingFolder(false)
      setNewFolderName('')
    }
  }

  const isNewTab = !currentTab?.url || currentTab.url.startsWith('chrome://')
  const selectedFolder = folders.find((f) => f.id === folderId)

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      {/* Current page preview */}
      <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3">
        {currentTab?.favIconUrl ? (
          <img src={currentTab.favIconUrl} className="h-4 w-4 shrink-0 rounded-sm" alt="" />
        ) : (
          <Bookmark className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
        <span className="truncate text-xs text-muted-foreground">
          {currentTab?.url ?? 'No page active'}
        </span>
      </div>

      {isNewTab ? (
        <p className="text-center text-sm text-muted-foreground py-8">
          Navigate to a page to save it as a bookmark.
        </p>
      ) : (
        <>
          {/* Title input */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Page title…"
            />
          </div>

          {/* Folder selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Folder</label>
              <button
                onClick={() => setCreatingFolder((v) => !v)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                title="New folder"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                New folder
              </button>
            </div>

            <Select value={folderId} onValueChange={setFolderId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {folders.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {'  '.repeat(f.depth)}{f.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Inline new folder input */}
            {creatingFolder && (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    ref={newFolderInputRef}
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    onKeyDown={handleNewFolderKeyDown}
                    placeholder={`Folder name inside "${selectedFolder?.title ?? '…'}"`}
                    className="w-full rounded-md border bg-background px-3 py-1.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
                <Button size="sm" onClick={handleCreateFolder} disabled={!newFolderName.trim()}>
                  Create
                </Button>
                <button
                  onClick={() => { setCreatingFolder(false); setNewFolderName('') }}
                  className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Save button */}
          <Button onClick={handleSave} disabled={saved || !title.trim()} className="w-full">
            {saved ? (
              <><Check className="mr-2 h-4 w-4" /> Saved!</>
            ) : (
              <><Bookmark className="mr-2 h-4 w-4" /> Save bookmark</>
            )}
          </Button>
        </>
      )}

      {/* Recent saves */}
      {recents.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Recent saves
          </p>
          {recents.map((r, i) => (
            <div key={i} className="flex items-center gap-2 rounded-md border px-3 py-2">
              <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium">{r.title}</p>
                <p className="truncate text-[10px] text-muted-foreground">{r.url}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
