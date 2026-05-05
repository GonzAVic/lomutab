import React, { useEffect, useRef, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import { Bold, Italic, Heading2, List, ListOrdered, Code } from 'lucide-react'
import { cn } from '@/shared/utils'
import { storage } from '@/shared/storage'

const STORAGE_KEY = (instanceId) => `notes_content_${instanceId}`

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

export default function NotesWidget({ config, instanceId }) {
  const { fontSize = 'sm' } = config
  const saveTimer = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Start writing…' }),
      CharacterCount,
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
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        storage.setLocal({ [STORAGE_KEY(instanceId)]: editor.getJSON() })
      }, 500)
    },
  })

  // Load saved content on mount
  useEffect(() => {
    if (!editor) return
    storage.getLocal([STORAGE_KEY(instanceId)]).then((data) => {
      const saved = data[STORAGE_KEY(instanceId)]
      if (saved) editor.commands.setContent(saved)
    })
  }, [editor, instanceId])

  // Update font size when config changes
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

  useEffect(() => {
    return () => clearTimeout(saveTimer.current)
  }, [])

  const charCount = editor?.storage.characterCount.characters() ?? 0

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 border-b px-2 py-1 shrink-0">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor?.isActive('bold')}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor?.isActive('italic')}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          active={editor?.isActive('heading', { level: 2 })}
          title="Heading"
        >
          <Heading2 className="h-3.5 w-3.5" />
        </ToolbarButton>
        <div className="mx-1 h-4 w-px bg-border" />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          active={editor?.isActive('bulletList')}
          title="Bullet list"
        >
          <List className="h-3.5 w-3.5" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          active={editor?.isActive('orderedList')}
          title="Numbered list"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolbarButton>
        <div className="mx-1 h-4 w-px bg-border" />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleCode().run()}
          active={editor?.isActive('code')}
          title="Inline code"
        >
          <Code className="h-3.5 w-3.5" />
        </ToolbarButton>
        <span className="ml-auto text-[10px] text-muted-foreground tabular-nums">
          {charCount}
        </span>
      </div>

      {/* Editor */}
      <EditorContent
        editor={editor}
        className="flex-1 overflow-y-auto px-3 py-2 [&_.tiptap]:h-full [&_.tiptap]:outline-none [&_.tiptap_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.tiptap_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.tiptap_p.is-editor-empty:first-child::before]:pointer-events-none [&_.tiptap_p.is-editor-empty:first-child::before]:float-left [&_.tiptap_p.is-editor-empty:first-child::before]:h-0"
      />
    </div>
  )
}
