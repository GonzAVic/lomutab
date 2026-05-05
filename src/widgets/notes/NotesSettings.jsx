import React from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { storage } from '@/shared/storage'

const STORAGE_KEY = (instanceId) => `notes_content_${instanceId}`

export default function NotesSettings({ config, onChange, instanceId }) {
  const { fontSize = 'sm' } = config

  function handleClear() {
    storage.setLocal({ [STORAGE_KEY(instanceId)]: null })
    onChange({ ...config, _cleared: Date.now() })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Font size</label>
        <Select value={fontSize} onValueChange={(v) => onChange({ ...config, fontSize: v })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="xs">Extra small</SelectItem>
            <SelectItem value="sm">Small</SelectItem>
            <SelectItem value="base">Medium</SelectItem>
            <SelectItem value="lg">Large</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Content</label>
        <Button variant="destructive" className="w-full" onClick={handleClear}>
          Clear notes
        </Button>
      </div>
    </div>
  )
}
