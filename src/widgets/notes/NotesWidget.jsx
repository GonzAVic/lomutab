import React, { useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { Bold, Italic, Heading2, List, ListOrdered, Code, Share2, Check, CheckSquare } from 'lucide-react'
import { cn } from '@/shared/utils'
import { useNoteContent, useNotesStore } from './useNotesStore'
import { buildNoteShareUrl } from './shareNote'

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

function ShareButton({ editor, noteName }) {
  const [copied, setCopied] = useState(false)

  function share() {
    if (!editor) return
    const html = editor.getHTML()
    const url = buildNoteShareUrl(noteName || 'Note', html)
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

export default function NotesWidget({ config }) {
  const { fontSize = 'sm', noteId } = config
  const { notes } = useNotesStore()
  const noteName = notes.find((n) => n.id === noteId)?.name ?? 'Note'

  // saveRef lets onUpdate always call the latest save without recreating the editor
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
        class: cn(
          'h-full w-full outline-none prose prose-sm max-w-none dark:prose-invert',
          `text-${fontSize}`
        ),
      },
    },
    onUpdate({ editor }) {
      saveRef.current?.(editor.getJSON())
    },
  })

  const save = useNoteContent(noteId, editor)
  saveRef.current = save

  useEffect(() => {
    if (!editor) return
    editor.setOptions({
      editorProps: {
        attributes: {
          class: cn(
            'h-full w-full outline-none prose prose-sm max-w-none dark:prose-invert',
            `text-${fontSize}`
          ),
        },
      },
    })
  }, [editor, fontSize])

  if (!noteId) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-center">
        <p className="text-sm text-muted-foreground leading-relaxed">
          No note selected.
          <br />
          Open settings to connect a note.
        </p>
      </div>
    )
  }

  const charCount = editor?.storage.characterCount.characters() ?? 0

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-0.5 border-b px-2 py-1 shrink-0">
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
          <ShareButton editor={editor} noteName={noteName} />
          <span className="text-[10px] text-muted-foreground tabular-nums">{charCount}</span>
        </div>
      </div>

      <EditorContent
        editor={editor}
        className="flex-1 overflow-y-auto px-3 py-2 [&_.tiptap]:h-full [&_.tiptap]:outline-none [&_.tiptap_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.tiptap_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.tiptap_p.is-editor-empty:first-child::before]:pointer-events-none [&_.tiptap_p.is-editor-empty:first-child::before]:float-left [&_.tiptap_p.is-editor-empty:first-child::before]:h-0"
      />
    </div>
  )
}
