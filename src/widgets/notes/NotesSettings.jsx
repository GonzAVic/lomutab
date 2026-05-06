import React, { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { useNotesStore } from './useNotesStore'

export default function NotesSettings({ config, onChange }) {
  const { fontSize = 'sm', noteId } = config
  const { notes, createNote, renameNote, deleteNote } = useNotesStore()
  const [renaming, setRenaming] = useState(null)

  function handleCreate() {
    const id = createNote('Untitled')
    onChange({ ...config, noteId: id })
  }

  function handleRenameSubmit() {
    if (renaming?.value.trim()) renameNote(renaming.id, renaming.value.trim())
    setRenaming(null)
  }

  function handleDelete(id) {
    deleteNote(id)
    if (noteId === id) onChange({ ...config, noteId: null })
  }

  const activeNote = notes.find((n) => n.id === noteId)

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Note</label>
        {notes.length > 0 ? (
          <Select value={noteId ?? ''} onValueChange={(v) => onChange({ ...config, noteId: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Select a note…" />
            </SelectTrigger>
            <SelectContent>
              {notes.map((n) => (
                <SelectItem key={n.id} value={n.id}>
                  {n.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <p className="text-xs text-muted-foreground">No notes yet. Create one below.</p>
        )}
        <Button variant="outline" size="sm" className="w-full" onClick={handleCreate}>
          <Plus className="mr-2 h-3.5 w-3.5" /> New note
        </Button>
      </div>

      {activeNote && (
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Rename</label>
          {renaming?.id === noteId ? (
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-md border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                value={renaming.value}
                onChange={(e) => setRenaming({ ...renaming, value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameSubmit()
                  if (e.key === 'Escape') setRenaming(null)
                }}
                autoFocus
              />
              <Button size="sm" onClick={handleRenameSubmit}>
                Save
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setRenaming({ id: noteId, value: activeNote.name })}
            >
              <Pencil className="mr-2 h-3.5 w-3.5" /> Rename "{activeNote.name}"
            </Button>
          )}
        </div>
      )}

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

      {activeNote && (
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Danger zone</label>
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={() => handleDelete(noteId)}
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete this note
          </Button>
        </div>
      )}
    </div>
  )
}
