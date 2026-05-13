import React from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import { StepBlock } from './StepBlock'

export function DocReadOnlyEditor({ html, editable = false, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ inline: false, allowBase64: true }),
      StepBlock,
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

  return <EditorContent editor={editor} />
}
