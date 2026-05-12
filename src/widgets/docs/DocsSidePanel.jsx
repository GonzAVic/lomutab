import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import {
  Bold, Italic, Heading2, Heading3, List, ListOrdered, Code, CodeSquare,
  Plus, Pencil, Trash2, Image as ImageIcon, Camera, CheckSquare, ScanLine,
  Share2, FileDown, FileCode, Check,
} from 'lucide-react'
import TurndownService from 'turndown'
import { cn } from '@/shared/utils'
import { useDocsStore, useDocContent } from './useDocsStore'
import { StepBlock } from './StepBlock'

const ScreenshotEditor = lazy(() => import('../screenshot/ScreenshotEditor'))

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

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function insertImageFromFile(editor, file) {
  if (!file || !file.type.startsWith('image/')) return
  fileToDataURL(file).then((src) => {
    editor.chain().focus().setImage({ src }).run()
  })
}

export default function DocsSidePanel() {
  const { docs, createDoc, renameDoc, deleteDoc, updatePreview } = useDocsStore()
  const [activeId, setActiveId] = useState(null)
  const [renaming, setRenaming] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [annotateState, setAnnotateState] = useState(null) // null | { dataURL }
  const [shareCopied, setShareCopied] = useState(false)
  const [mdCopied, setMdCopied] = useState(false)
  const fileInputRef = useRef(null)
  const saveRef = useRef(null)
  const previewTimer = useRef(null)

  useEffect(() => {
    if (!activeId && docs.length > 0) setActiveId(docs[0].id)
  }, [docs, activeId])

  const handlePaste = useCallback((view, event) => {
    const items = event.clipboardData?.items ?? []
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          fileToDataURL(file).then((src) => {
            view.dispatch(view.state.tr.replaceSelectionWith(
              view.state.schema.nodes.image.create({ src })
            ))
          })
          return true
        }
      }
    }
    return false
  }, [])

  const handleDrop = useCallback((view, event, _slice, moved) => {
    if (moved) return false
    const file = event.dataTransfer?.files?.[0]
    if (!file?.type.startsWith('image/')) return false
    event.preventDefault()
    fileToDataURL(file).then((src) => {
      const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })
      const pos = coords?.pos
      if (pos == null) {
        view.dispatch(view.state.tr.replaceSelectionWith(
          view.state.schema.nodes.image.create({ src })
        ))
      } else {
        view.dispatch(view.state.tr.insert(pos, view.state.schema.nodes.image.create({ src })))
      }
    })
    return true
  }, [])

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Start writing…' }),
      CharacterCount,
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ inline: false, allowBase64: true }),
      StepBlock,
    ],
    editorProps: {
      attributes: {
        class: 'h-full w-full outline-none prose prose-sm max-w-none dark:prose-invert text-sm',
      },
      handlePaste,
      handleDrop,
    },
    onUpdate({ editor }) {
      saveRef.current?.(editor.getJSON())
      clearTimeout(previewTimer.current)
      previewTimer.current = setTimeout(() => {
        const text = editor.getText()
        const preview = text.slice(0, 120).trim()
        if (activeId) updatePreview(activeId, preview)
      }, 1200)
    },
  })

  const save = useDocContent(activeId, editor)
  saveRef.current = save

  function handleCreate() {
    const id = createDoc('Untitled')
    setActiveId(id)
  }

  function handleDelete(id) {
    deleteDoc(id)
    if (activeId === id) {
      const remaining = docs.filter((d) => d.id !== id)
      setActiveId(remaining[0]?.id ?? null)
    }
  }

  function submitRename() {
    if (renaming?.value.trim()) renameDoc(renaming.id, renaming.value.trim())
    setRenaming(null)
  }

  function handleImageFile() {
    fileInputRef.current?.click()
  }

  function onFileChange(e) {
    const file = e.target.files?.[0]
    if (file) insertImageFromFile(editor, file)
    e.target.value = ''
  }

  function handleCaptureDirect() {
    if (!editor || capturing) return
    setCapturing(true)
    chrome.runtime.sendMessage({ type: 'LOMU_CAPTURE_TAB' }, (res) => {
      setCapturing(false)
      if (res?.dataURL) editor.chain().focus().setImage({ src: res.dataURL }).run()
    })
  }

  function handleCaptureAnnotate() {
    if (capturing) return
    setCapturing(true)
    chrome.runtime.sendMessage({ type: 'LOMU_CAPTURE_TAB' }, (res) => {
      setCapturing(false)
      if (res?.dataURL) setAnnotateState({ dataURL: res.dataURL })
    })
  }

  function handleInsertAnnotated(dataURL) {
    if (!editor || !dataURL) return
    editor.chain().focus().insertContent({
      type: 'stepBlock',
      attrs: { src: dataURL },
      content: [{ type: 'text', text: 'Add description here' }],
    }).run()
    setAnnotateState(null)
  }

  function buildSharePayload() {
    if (!editor || !activeDoc) return null
    const html = editor.getHTML()
    const payload = JSON.stringify({ name: activeDoc.name, html })
    return { payload, sizeKB: Math.round(payload.length / 1024) }
  }

  function handleShare() {
    const result = buildSharePayload()
    if (!result) return
    if (result.sizeKB > 800) {
      alert(`This document is ~${result.sizeKB}KB — the share link may be too large to open. Consider removing some images.`)
    }
    const encoded = btoa(unescape(encodeURIComponent(result.payload)))
    const url = `https://lomutab.com/share/#doc=${encoded}`
    navigator.clipboard.writeText(url).then(() => {
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2000)
    })
  }

  function handleCopyMarkdown() {
    if (!editor || !activeDoc) return
    const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-' })
    // Strip base64 images — too large for clipboard
    td.addRule('base64img', {
      filter: (node) => node.nodeName === 'IMG' && (node.getAttribute('src') ?? '').startsWith('data:'),
      replacement: () => '[image]',
    })
    td.addRule('stepBlock', {
      filter: (node) => node.getAttribute('data-type') === 'step-block',
      replacement: (content) => `\n[image]\n\n${content.trim()}\n`,
    })
    const html = editor.getHTML()
    const markdown = td.turndown(html)
    navigator.clipboard.writeText(markdown).then(() => {
      setMdCopied(true)
      setTimeout(() => setMdCopied(false), 2000)
    })
  }

  function convertStepsForExport(html) {
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    let stepNum = 0
    doc.querySelectorAll('[data-type="step-block"]').forEach((step) => {
      stepNum++
      const img = step.querySelector('.step-img')
      const content = step.querySelector('.step-content')
      const descHTML = content ? content.innerHTML.trim() : ''

      const ol = doc.createElement('ol')
      ol.setAttribute('start', stepNum)
      const li = doc.createElement('li')
      li.innerHTML = descHTML + (img ? `<br><img src="${img.getAttribute('src')}" style="max-width:100%;border-radius:6px;margin-top:8px;display:block;">` : '')
      ol.appendChild(li)
      step.replaceWith(ol)
    })
    return doc.body.innerHTML
  }

  function handleDownloadHTML() {
    if (!editor || !activeDoc) return
    const rawHTML = editor.getHTML()
    const body = convertStepsForExport(rawHTML)
    const fullHTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${activeDoc.name}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 720px; margin: 0 auto; padding: 2rem; color: #0a0a0f; line-height: 1.65; }
    h1 { font-size: 2rem; font-weight: 700; margin: 0 0 2rem; letter-spacing: -0.02em; }
    h2 { font-size: 1.4rem; font-weight: 700; margin: 2rem 0 0.75rem; }
    h3 { font-size: 1.15rem; font-weight: 600; margin: 1.5rem 0 0.5rem; }
    p { margin: 0.85em 0; }
    ul, ol { padding-left: 1.5rem; margin: 0.85em 0; }
    code { background: #f1f5f9; border-radius: 4px; padding: 0.15em 0.35em; font-size: 0.9em; }
    pre { background: #1e293b; color: #e2e8f0; border-radius: 8px; padding: 1rem; overflow-x: auto; }
    pre code { background: none; color: inherit; padding: 0; }
    img { max-width: 100%; border-radius: 6px; display: block; }
  </style>
</head>
<body>
  <h1>${activeDoc.name}</h1>
  ${body}
</body>
</html>`
    const blob = new Blob([fullHTML], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${activeDoc.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.html`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function insertEmptyStep() {
    if (!editor) return
    editor.chain().focus().insertContent({
      type: 'stepBlock',
      attrs: { src: null },
      content: [{ type: 'text', text: 'Describe this step' }],
    }).run()
  }

  const charCount = editor?.storage.characterCount.characters() ?? 0
  const activeDoc = docs.find((d) => d.id === activeId)

  return (
    <div className="relative flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-2.5 shrink-0">
        <span className="text-sm font-semibold">Docs</span>
        <button
          onClick={handleCreate}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          title="New document"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Doc list */}
      {docs.length > 0 && (
        <div className="shrink-0 border-b divide-y overflow-y-auto" style={{ maxHeight: '160px' }}>
          {docs.map((doc) => (
            <div
              key={doc.id}
              className={cn(
                'group flex items-center gap-2 px-4 py-2 cursor-pointer transition-colors',
                activeId === doc.id ? 'bg-accent' : 'hover:bg-accent/50'
              )}
              onClick={() => setActiveId(doc.id)}
            >
              {renaming?.id === doc.id ? (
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
                <div className="flex-1 min-w-0">
                  <div className="truncate text-sm">{doc.name}</div>
                  {doc.preview && (
                    <div className="truncate text-xs text-muted-foreground">{doc.preview}</div>
                  )}
                </div>
              )}
              <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button
                  onClick={(e) => { e.stopPropagation(); setRenaming({ id: doc.id, value: doc.name }) }}
                  className="rounded p-1 hover:bg-background/80"
                  title="Rename"
                >
                  <Pencil className="h-3 w-3 text-muted-foreground" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(doc.id) }}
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

      {/* Empty state */}
      {docs.length === 0 && (
        <div className="flex flex-1 items-center justify-center p-6 text-center">
          <div>
            <p className="text-sm text-muted-foreground">No documents yet.</p>
            <button onClick={handleCreate} className="mt-2 text-sm text-primary hover:underline">
              Create your first document
            </button>
          </div>
        </div>
      )}

      {/* Editor */}
      {activeDoc && (
        <>
          {/* Toolbar */}
          <div className="flex items-center gap-0.5 border-b px-3 py-1.5 shrink-0 flex-wrap">
            <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor?.isActive('bold')} title="Bold">
              <Bold className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor?.isActive('italic')} title="Italic">
              <Italic className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor?.isActive('heading', { level: 2 })} title="Heading 2">
              <Heading2 className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor?.isActive('heading', { level: 3 })} title="Heading 3">
              <Heading3 className="h-3.5 w-3.5" />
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
            <ToolbarButton onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor?.isActive('codeBlock')} title="Code block">
              <CodeSquare className="h-3.5 w-3.5" />
            </ToolbarButton>
            <div className="mx-1 h-4 w-px bg-border" />
            <ToolbarButton onClick={handleImageFile} active={false} title="Insert image from file">
              <ImageIcon className="h-3.5 w-3.5" />
            </ToolbarButton>
            <ToolbarButton onClick={handleCaptureDirect} active={false} title="Capture tab (direct)">
              <Camera className={cn('h-3.5 w-3.5', capturing && !annotateState && 'animate-pulse')} />
            </ToolbarButton>
            {/* Phase 2: Capture & Annotate → Step Block */}
            <ToolbarButton onClick={handleCaptureAnnotate} active={!!annotateState} title="Capture & Annotate → insert as Step">
              <ScanLine className={cn('h-3.5 w-3.5', capturing && !annotateState && 'animate-pulse')} />
            </ToolbarButton>
            {/* Phase 2: Insert empty Step Block */}
            <ToolbarButton onClick={insertEmptyStep} active={editor?.isActive('stepBlock')} title="Insert Step Block">
              <span className="text-[10px] font-bold leading-none">S</span>
            </ToolbarButton>
            <div className="ml-auto">
              <span className="text-[10px] text-muted-foreground tabular-nums">{charCount}</span>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFileChange}
          />

          <EditorContent
            editor={editor}
            className="flex-1 overflow-y-auto px-4 py-3 [&_.tiptap]:h-full [&_.tiptap]:outline-none [&_.tiptap_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.tiptap_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.tiptap_p.is-editor-empty:first-child::before]:pointer-events-none [&_.tiptap_p.is-editor-empty:first-child::before]:float-left [&_.tiptap_p.is-editor-empty:first-child::before]:h-0 [&_.tiptap_img]:max-w-full [&_.tiptap_img]:rounded-md [&_.tiptap_img]:my-2"
          />

          {/* Share / Export footer */}
          <div className="shrink-0 border-t px-3 py-1.5 flex items-center gap-1">
            <span className="text-[10px] text-muted-foreground mr-1">Export</span>
            <button
              onClick={handleShare}
              title="Copy share link"
              className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
            >
              {shareCopied ? <Check className="h-3 w-3 text-green-500" /> : <Share2 className="h-3 w-3" />}
              {shareCopied ? 'Copied!' : 'Share'}
            </button>
            <button
              onClick={handleCopyMarkdown}
              title="Copy as Markdown"
              className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
            >
              {mdCopied ? <Check className="h-3 w-3 text-green-500" /> : <FileCode className="h-3 w-3" />}
              {mdCopied ? 'Copied!' : 'Markdown'}
            </button>
            <button
              onClick={handleDownloadHTML}
              title="Download HTML"
              className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
            >
              <FileDown className="h-3 w-3" />
              HTML
            </button>
          </div>
        </>
      )}

      {/* ── Annotation modal overlay ─────────────────────────────────────────── */}
      {annotateState && (
        <div className="absolute inset-0 z-50 flex flex-col bg-background">
          <Suspense fallback={
            <div className="flex-1 flex items-center justify-center text-xs text-muted-foreground">
              Loading editor…
            </div>
          }>
            <ScreenshotEditor
              dataURL={annotateState.dataURL}
              onDiscard={() => setAnnotateState(null)}
              onInsert={handleInsertAnnotated}
            />
          </Suspense>
        </div>
      )}
    </div>
  )
}
