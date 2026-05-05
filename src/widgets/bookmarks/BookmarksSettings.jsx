import React, { useState, useEffect } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

function flattenFolders(nodes, depth = 0) {
  const result = []
  for (const node of nodes) {
    if (!node.url) {
      result.push({ id: node.id, title: node.title || 'Untitled', depth })
      if (node.children) {
        result.push(...flattenFolders(node.children, depth + 1))
      }
    }
  }
  return result
}

export default function BookmarksSettings({ config, onChange }) {
  const { cols = 4, showLabels = true, rootFolderId = '1' } = config
  const [folders, setFolders] = useState([])

  useEffect(() => {
    chrome.bookmarks.getTree((results) => {
      setFolders(flattenFolders(results))
    })
  }, [])

  function set(key, value) {
    onChange({ ...config, [key]: value })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Default folder</label>
        <Select value={rootFolderId} onValueChange={(v) => set('rootFolderId', v)}>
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
      </div>

    </div>
  )
}
