import React from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
export function DocReadOnlyEditor({ html, editable = false, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ inline: true, allowBase64: true }),
    ],
    content: html || '',
    editable,
    immediatelyRender: false,
    onUpdate: onChange ? ({ editor }) => onChange(editor.getHTML()) : undefined,
    editorProps: {
      attributes: {
        class: 'outline-none prose prose-sm max-w-none dark:prose-invert text-sm',
      },
    },
  })

  return (
    <EditorContent
      editor={editor}
      className="[&_.tiptap_img]:max-w-full [&_.tiptap_img]:rounded-md [&_.tiptap_img]:my-2"
    />
  )
}
