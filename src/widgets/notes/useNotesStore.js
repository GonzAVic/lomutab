import { useState, useEffect, useCallback, useRef } from 'react'
import { storage } from '@/shared/storage'

const META_KEY = 'notes_meta'

function makeId() {
  return `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
}

export const noteContentKey = (id) => `note_content_${id}`

function applyMeta(meta, setNotes) {
  if (!meta?.order || !meta?.notes) return
  setNotes(meta.order.map((id) => meta.notes[id]).filter(Boolean))
}

export function useNotesStore() {
  const [notes, setNotes] = useState([])
  const myWriteIds = useRef(new Set())

  useEffect(() => {
    storage.getLocal([META_KEY]).then((data) => {
      applyMeta(data[META_KEY], setNotes)
    })

    function onChanged(changes, area) {
      if (area !== 'local' || !changes[META_KEY]) return
      const newVal = changes[META_KEY].newValue
      if (!newVal) return
      if (myWriteIds.current.has(newVal._wid)) {
        myWriteIds.current.delete(newVal._wid)
        return
      }
      applyMeta(newVal, setNotes)
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onChanged)
      return () => chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [])

  const writeMeta = useCallback((updater) => {
    storage.getLocal([META_KEY]).then((data) => {
      const prev = data[META_KEY] || { notes: {}, order: [] }
      const next = updater(prev)
      const wid = `${Date.now()}-${Math.random()}`
      myWriteIds.current.add(wid)
      storage.setLocal({ [META_KEY]: { ...next, _wid: wid } })
      applyMeta(next, setNotes)
    })
  }, [])

  const createNote = useCallback(
    (name = 'Untitled') => {
      const id = makeId()
      writeMeta((prev) => ({
        notes: { ...prev.notes, [id]: { id, name, updatedAt: Date.now() } },
        order: [id, ...prev.order],
      }))
      return id
    },
    [writeMeta]
  )

  const renameNote = useCallback(
    (id, name) => {
      writeMeta((prev) => ({
        ...prev,
        notes: { ...prev.notes, [id]: { ...prev.notes[id], name, updatedAt: Date.now() } },
      }))
    },
    [writeMeta]
  )

  const deleteNote = useCallback(
    (id) => {
      storage.setLocal({ [noteContentKey(id)]: null })
      writeMeta((prev) => ({
        notes: Object.fromEntries(Object.entries(prev.notes).filter(([k]) => k !== id)),
        order: prev.order.filter((i) => i !== id),
      }))
    },
    [writeMeta]
  )

  return { notes, createNote, renameNote, deleteNote }
}

// Handles load + debounced save + cross-context sync for a single note's content.
// Pass a saveRef.current setter pattern to avoid stale closure in useEditor's onUpdate.
export function useNoteContent(noteId, editor) {
  const myWriteIds = useRef(new Set())
  const saveTimer = useRef(null)
  const noteIdRef = useRef(noteId)
  noteIdRef.current = noteId

  // Load content when noteId changes
  useEffect(() => {
    if (!editor || !noteId) return
    storage.getLocal([noteContentKey(noteId)]).then((data) => {
      const saved = data[noteContentKey(noteId)]
      // Support both old (raw TiptapJSON) and new ({ content, _wid }) format
      // false = don't emit onUpdate, avoids triggering a spurious save on load
      editor.commands.setContent(saved?.content ?? saved ?? '', false)
    })
  }, [editor, noteId])

  // Listen for cross-context content updates
  useEffect(() => {
    if (!editor || !noteId) return
    const key = noteContentKey(noteId)

    function onChanged(changes, area) {
      if (area !== 'local' || !changes[key]) return
      const newVal = changes[key].newValue
      if (!newVal) return
      if (myWriteIds.current.has(newVal._wid)) {
        myWriteIds.current.delete(newVal._wid)
        return
      }
      // false = don't emit onUpdate — prevents the cross-tab save feedback loop
      editor.commands.setContent(newVal.content ?? newVal, false)
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onChanged)
      return () => chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [editor, noteId])

  useEffect(() => () => clearTimeout(saveTimer.current), [])

  // Stable callback — reads noteIdRef so it's safe to use in useEditor's onUpdate
  return useCallback(
    (content) => {
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        const id = noteIdRef.current
        if (!id) return
        const wid = `${Date.now()}-${Math.random()}`
        myWriteIds.current.add(wid)
        storage.setLocal({ [noteContentKey(id)]: { content, _wid: wid } })
      }, 800)
    },
    []
  )
}
