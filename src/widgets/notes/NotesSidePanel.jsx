import React, { useState, useEffect, useRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { Bold, Italic, Heading2, List, ListOrdered, Code, Plus, Pencil, Trash2, Share2, Check, CheckSquare } from 'lucide-react'
import { cn } from '@/shared/utils'
import { useNotesStore, useNoteContent } from './useNotesStore'
import { buildNoteShareUrl } from './shareNote'
import ProGate from '@/shared/ProGate'
import { usePro } from '@/shared/ProContext'

function ToolbarButton({ onClick, active, children, title }) {
  return (
    <button
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      title={title}
      className={cn(
        'rounded p-1 transition-colors hover:bg-accent',
        active ? 'bg-accent text-foreground' : 'text-muted-foreground'
      )}
    >
      {children}
    </button>
  )
}

function ShareNoteButton({ editor, noteName }) {
  const [copied, setCopied] = useState(false)

  function share() {
    if (!editor) return
    const url = buildNoteShareUrl(noteName || 'Note', editor.getHTML())
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <button
      onMouseDown={(e) => e.preventDefault()}
      onClick={share}
      title="Copy share link"
      className="rounded p-1 transition-colors hover:bg-accent text-muted-foreground"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Share2 className="h-3.5 w-3.5" />}
    </button>
  )
}

export default function NotesSidePanel() {
  const { notes, createNote, renameNote, deleteNote } = useNotesStore()
  const { isPro } = usePro()
  const [activeId, setActiveId] = useState(null)
  const [renaming, setRenaming] = useState(null)

  // Auto-select first note when list loads
  useEffect(() => {
    if (!activeId && notes.length > 0) setActiveId(notes[0].id)
  }, [notes, activeId])

  const saveRef = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Start writing…' }),
      CharacterCount,
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    editorProps: {
      attributes: {
        class: 'h-full w-full outline-none prose prose-sm max-w-none dark:prose-invert text-sm',
      },
    },
    onUpdate({ editor }) {
      saveRef.current?.(editor.getJSON())
    },
  })

  const save = useNoteContent(activeId, editor)
  saveRef.current = save

  function handleCreate() {
    if (!isPro && notes.length >= 4) return
    const id = createNote('Untitled')
    setActiveId(id)
  }

  function handleDelete(id) {
    deleteNote(id)
    if (activeId === id) {
      const remaining = notes.filter((n) => n.id !== id)
      setActiveId(remaining[0]?.id ?? null)
    }
  }

  function submitRename() {
    if (renaming?.value.trim()) renameNote(renaming.id, renaming.value.trim())
    setRenaming(null)
  }

  const charCount = editor?.storage.characterCount.characters() ?? 0
  const activeNote = notes.find((n) => n.id === activeId)

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-2.5 shrink-0">
        <span className="text-sm font-semibold">Notes</span>
        <button
          onClick={handleCreate}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title="New note"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Notes list */}
      {notes.length > 0 && (
        <div className="shrink-0 border-b divide-y overflow-y-auto" style={{ maxHeight: '160px' }}>
          {notes.map((note) => (
            <div
              key={note.id}
              className={cn(
                'group flex items-center gap-2 px-4 py-2 cursor-pointer transition-colors',
                activeId === note.id ? 'bg-accent' : 'hover:bg-accent/50'
              )}
              onClick={() => setActiveId(note.id)}
            >
              {renaming?.id === note.id ? (
                <input
                  className="flex-1 min-w-0 bg-transparent text-sm outline-none"
                  value={renaming.value}
                  onChange={(e) => setRenaming({ ...renaming, value: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitRename()
                    if (e.key === 'Escape') setRenaming(null)
                  }}
                  onBlur={submitRename}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="flex-1 min-w-0 truncate text-sm">{note.name}</span>
              )}
              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button
                  onClick={(e) => { e.stopPropagation(); setRenaming({ id: note.id, value: note.name }) }}
                  className="rounded p-1 hover:bg-background/80"
                  title="Rename"
                >
                  <Pencil className="h-3 w-3 text-muted-foreground" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(note.id) }}
                  className="rounded p-1 hover:bg-background/80"
                  title="Delete"
                >
                  <Trash2 className="h-3 w-3 text-muted-foreground" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upgrade prompt when free limit reached */}
      <ProGate feature="notes:max" label="Notes" variant="inline" count={notes.length}>
        <span />
      </ProGate>

      {/* Empty state */}
      {notes.length === 0 && (
        <div className="flex flex-1 items-center justify-center p-6 text-center">
          <div>
            <p className="text-sm text-muted-foreground">No notes yet.</p>
            <button onClick={handleCreate} className="mt-2 text-sm text-primary hover:underline">
              Create your first note
            </button>
          </div>
        </div>
      )}

      {/* Editor */}
      {activeNote && (
        <>
          <div className="flex items-center gap-0.5 border-b px-3 py-1.5 shrink-0">
            <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor?.isActive('bold')} title="Bold">
              <Bold className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor?.isActive('italic')} title="Italic">
              <Italic className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor?.isActive('heading', { level: 2 })} title="Heading">
              <Heading2 className="h-3.5 w-3.5" />
            </ToolbarButton>
            <div className="mx-1 h-4 w-px bg-border" />
            <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor?.isActive('bulletList')} title="Bullet list">
              <List className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor?.isActive('orderedList')} title="Numbered list">
              <ListOrdered className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().toggleTaskList().run()} active={editor?.isActive('taskList')} title="Checklist">
              <CheckSquare className="h-3.5 w-3.5" />
            </ToolbarButton>
            <div className="mx-1 h-4 w-px bg-border" />
            <ToolbarButton onClick={() => editor.chain().focus().toggleCode().run()} active={editor?.isActive('code')} title="Inline code">
              <Code className="h-3.5 w-3.5" />
            </ToolbarButton>
            <div className="ml-auto flex items-center gap-1">
              <ShareNoteButton editor={editor} noteName={activeNote.name} />
              <span className="text-[10px] text-muted-foreground tabular-nums">{charCount}</span>
            </div>
          </div>

          <EditorContent
            editor={editor}
            className="flex-1 overflow-y-auto px-4 py-3 [&_.tiptap]:h-full [&_.tiptap]:outline-none [&_.tiptap_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.tiptap_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.tiptap_p.is-editor-empty:first-child::before]:pointer-events-none [&_.tiptap_p.is-editor-empty:first-child::before]:float-left [&_.tiptap_p.is-editor-empty:first-child::before]:h-0"
          />
        </>
      )}
    </div>
  )
}
