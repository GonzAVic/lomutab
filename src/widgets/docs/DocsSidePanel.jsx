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
  FileDown, FileCode, Printer, Link,
} from 'lucide-react'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import TurndownService from 'turndown'
import { cn } from '@/shared/utils'
import { useDocsStore, useDocContent } from './useDocsStore'
import { uploadDocShare, updateDocShare, deleteDocShare, getShareInfo } from './useDocShare'
import ProGate from '@/shared/ProGate'
import { usePro } from '@/shared/ProContext'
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

function compressImage(src, maxWidth = 900, quality = 0.60) {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1
      const w = Math.round(img.width * scale)
      const h = Math.round(img.height * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL('image/webp', quality))
    }
    img.onerror = () => resolve(src)
    img.src = src
  })
}

function insertImageFromFile(editor, file) {
  if (!file || !file.type.startsWith('image/')) return
  fileToDataURL(file).then((raw) => compressImage(raw)).then((src) => {
    editor.chain().focus().setImage({ src }).run()
  })
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}


export default function DocsSidePanel() {
  const { docs, createDoc, renameDoc, deleteDoc, updatePreview } = useDocsStore()
  const { isPro } = usePro()
  const [activeId, setActiveId] = useState(null)
  const [renaming, setRenaming] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [annotateState, setAnnotateState] = useState(null) // null | { dataURL }
  const [shareStatus, setShareStatus] = useState(null) // null | { ok, url, error }
  const [shareLoading, setShareLoading] = useState(false) // false | 'sharing' | 'updating' | 'unsharing'
  const [shareInfo, setShareInfo] = useState(null) // null | { share_id, url, ... }
  const fileInputRef = useRef(null)
  const saveRef = useRef(null)
  const previewTimer = useRef(null)

  useEffect(() => {
    if (!activeId && docs.length > 0) setActiveId(docs[0].id)
  }, [docs, activeId])

  useEffect(() => {
    if (!activeId) { setShareInfo(null); return }
    getShareInfo(activeId).then(setShareInfo)
  }, [activeId])

  const handlePaste = useCallback((view, event) => {
    const items = event.clipboardData?.items ?? []
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          fileToDataURL(file)
            .then((raw) => compressImage(raw))
            .then((src) => {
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
    fileToDataURL(file)
      .then((raw) => compressImage(raw))
      .then((src) => {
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
    if (!isPro && docs.length >= 1) return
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
    chrome.runtime.sendMessage({ type: 'LOMU_CAPTURE_TAB' }, async (res) => {
      setCapturing(false)
      if (res?.dataURL) {
        const src = await compressImage(res.dataURL)
        editor.chain().focus().setImage({ src }).run()
      }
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

  async function handleInsertAnnotated(dataURL) {
    if (!editor || !dataURL) return
    const src = await compressImage(dataURL)
    editor.chain().focus().insertContent({
      type: 'stepBlock',
      attrs: { src },
      content: [{ type: 'text', text: 'Add description here' }],
    }).run()
    setAnnotateState(null)
  }

  function handleDownloadMarkdown() {
    if (!editor || !activeDoc) return
    const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-' })
    td.addRule('stepBlock', {
      filter: (node) => node.getAttribute('data-type') === 'step-block',
      replacement: (content, node) => {
        const img = node.querySelector('.step-img')
        const imgMd = img ? `\n![step](${img.getAttribute('src')})\n` : ''
        return `\n${imgMd}\n${content.trim()}\n`
      },
    })
    const markdown = td.turndown(editor.getHTML())
    const blob = new Blob([markdown], { type: 'text/markdown' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${activeDoc.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.md`
    a.click()
    URL.revokeObjectURL(a.href)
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

  function handleExportPDF() {
    if (!editor || !activeDoc) return
    const body = convertStepsForExport(editor.getHTML())
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${activeDoc.name}</title>
  <style>
    @page { margin: 1.5cm 2cm; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; font-size: 14px; color: #0a0a0f; line-height: 1.65; max-width: 760px; margin: 0 auto; padding: 2rem 2rem 4rem; }
    h1 { font-size: 1.75rem; font-weight: 700; margin: 0 0 1.5rem; letter-spacing: -0.02em; }
    h2 { font-size: 1.3rem; font-weight: 700; margin: 1.5rem 0 0.5rem; }
    h3 { font-size: 1.1rem; font-weight: 600; margin: 1.2rem 0 0.4rem; }
    p { margin: 0.7em 0; }
    ul, ol { padding-left: 1.5rem; margin: 0.7em 0; }
    li { margin-bottom: 0.4rem; }
    code { background: #f1f5f9; border-radius: 3px; padding: 0.1em 0.3em; font-size: 0.88em; font-family: ui-monospace, monospace; }
    pre { background: #1e293b; color: #e2e8f0; border-radius: 6px; padding: 0.75rem 1rem; page-break-inside: avoid; }
    pre code { background: none; color: inherit; padding: 0; }
    img { max-width: 100%; border-radius: 6px; display: block; margin: 0.5rem 0; page-break-inside: avoid; }
    ol[start] { page-break-inside: avoid; }
    .pdf-bar { position: fixed; top: 50px; left: 50%; transform: translateX(-50%); width: min(80%, 640px); background: #6366f1; color: #fff; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 13px 24px; border-radius: 14px; font-size: 13px; font-weight: 500; letter-spacing: 0.01em; box-shadow: 0 8px 32px rgba(99,102,241,0.35), 0 2px 8px rgba(0,0,0,0.1); z-index: 999; white-space: nowrap; }
    .pdf-bar kbd { background: rgba(255,255,255,0.22); padding: 3px 8px; border-radius: 6px; font-family: inherit; font-size: 12px; font-weight: 600; border: 1px solid rgba(255,255,255,0.25); }
    .pdf-bar .pdf-icon { opacity: 0.9; font-size: 16px; }
    @media print { .pdf-bar { display: none !important; } }
  </style>
</head>
<body>
  <div class="pdf-bar">
    <span class="pdf-icon">🖨️</span>
    Press <kbd>Ctrl+P</kbd> / <kbd>⌘P</kbd> to save as PDF
  </div>
  <h1>${activeDoc.name}</h1>
  ${body}
</body>
</html>`
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }

  async function handleShare() {
    if (!editor || !activeDoc || shareLoading) return
    setShareLoading('sharing')
    setShareStatus(null)
    try {
      const url = await uploadDocShare(activeId, activeDoc.name, editor.getHTML())
      navigator.clipboard.writeText(url).catch(() => {})
      const info = await getShareInfo(activeId)
      setShareInfo(info)
      setShareStatus({ ok: true, url, msg: '✓ Link copied!' })
      setTimeout(() => setShareStatus(null), 6000)
    } catch (err) {
      setShareStatus({ ok: false, error: err.message })
      setTimeout(() => setShareStatus(null), 6000)
    } finally {
      setShareLoading(false)
    }
  }

  async function handleUpdate() {
    if (!editor || !activeDoc || shareLoading) return
    setShareLoading('updating')
    setShareStatus(null)
    try {
      const url = await updateDocShare(activeId, activeDoc.name, editor.getHTML())
      navigator.clipboard.writeText(url).catch(() => {})
      setShareStatus({ ok: true, url, msg: '✓ Updated — link copied!' })
      setTimeout(() => setShareStatus(null), 6000)
    } catch (err) {
      setShareStatus({ ok: false, error: err.message })
      setTimeout(() => setShareStatus(null), 6000)
    } finally {
      setShareLoading(false)
    }
  }

  async function handleUnshare() {
    if (!activeDoc || shareLoading) return
    setShareLoading('unsharing')
    setShareStatus(null)
    try {
      await deleteDocShare(activeId)
      setShareInfo(null)
      setShareStatus({ ok: true, msg: '✓ Share removed' })
      setTimeout(() => setShareStatus(null), 4000)
    } catch (err) {
      setShareStatus({ ok: false, error: err.message })
      setTimeout(() => setShareStatus(null), 6000)
    } finally {
      setShareLoading(false)
    }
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
      {/* Header — compact doc picker */}
      <div className="flex items-center gap-1.5 border-b px-3 py-2 shrink-0">
        <span className="text-xs font-semibold text-muted-foreground shrink-0">Docs</span>

        {renaming?.id === activeId ? (
          <input
            className="flex-1 min-w-0 rounded border border-input bg-background px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-ring"
            value={renaming.value}
            onChange={(e) => setRenaming({ ...renaming, value: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitRename()
              if (e.key === 'Escape') setRenaming(null)
            }}
            onBlur={submitRename}
            autoFocus
          />
        ) : (
          <Select value={activeId ?? ''} onValueChange={setActiveId}>
            <SelectTrigger className="flex-1 h-7 text-xs py-0">
              <SelectValue placeholder="Select a document…" />
            </SelectTrigger>
            <SelectContent>
              {docs.map((doc) => (
                <SelectItem key={doc.id} value={doc.id} className="text-xs">
                  {doc.name}
                </SelectItem>
              ))}
              {docs.length === 0 && (
                <div className="px-2 py-1.5 text-xs text-muted-foreground">No documents yet</div>
              )}
            </SelectContent>
          </Select>
        )}

        {activeDoc && !renaming && (
          <button
            onClick={() => setRenaming({ id: activeId, value: activeDoc.name })}
            className="rounded p-1 text-muted-foreground hover:bg-accent transition-colors shrink-0"
            title="Rename"
          >
            <Pencil className="h-3 w-3" />
          </button>
        )}
        {activeDoc && !renaming && (
          <button
            onClick={() => handleDelete(activeId)}
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-destructive transition-colors shrink-0"
            title="Delete"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
        <button
          onClick={handleCreate}
          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors shrink-0"
          title="New document"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Upgrade prompt when free limit reached */}
      <ProGate feature="docs:max" label="Docs" variant="inline" count={docs.length}>
        <span />
      </ProGate>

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

          {/* Export / Share footer */}
          <div className="shrink-0 border-t px-3 py-1.5 flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-muted-foreground mr-1">Export</span>
              <button
                onClick={handleDownloadMarkdown}
                title="Download as Markdown"
                className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
              >
                <FileCode className="h-3 w-3" />
                Markdown
              </button>
              <button
                onClick={handleDownloadHTML}
                title="Download HTML"
                className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
              >
                <FileDown className="h-3 w-3" />
                HTML
              </button>
              <button
                onClick={handleExportPDF}
                title="Export as PDF"
                className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
              >
                <Printer className="h-3 w-3" />
                PDF
              </button>
              <div className="flex-1" />
              {shareInfo ? (
                <>
                  <a
                    href={shareInfo.url}
                    target="_blank"
                    rel="noreferrer"
                    title="Open share link"
                    className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-primary hover:bg-accent transition-colors"
                  >
                    <Link className="h-3 w-3" />
                    Shared ↗
                  </a>
                  <button
                    onClick={handleUpdate}
                    disabled={!!shareLoading}
                    title="Update shared content"
                    className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors disabled:opacity-50"
                  >
                    {shareLoading === 'updating' ? 'Updating…' : 'Update'}
                  </button>
                  <button
                    onClick={handleUnshare}
                    disabled={!!shareLoading}
                    title="Remove share"
                    className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-destructive hover:bg-accent transition-colors disabled:opacity-50"
                  >
                    {shareLoading === 'unsharing' ? 'Removing…' : 'Unshare'}
                  </button>
                </>
              ) : (
                <button
                  onClick={handleShare}
                  disabled={!!shareLoading}
                  title="Create share link"
                  className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-primary hover:bg-accent transition-colors disabled:opacity-50"
                >
                  <Link className="h-3 w-3" />
                  {shareLoading === 'sharing' ? 'Sharing…' : 'Share'}
                </button>
              )}
            </div>
            {shareStatus && (
              <div className={cn(
                'rounded px-2 py-1 text-[10px] flex items-center gap-1.5',
                shareStatus.ok
                  ? 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400'
                  : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
              )}>
                {shareStatus.ok
                  ? <>{shareStatus.msg}{shareStatus.url && <span className="font-mono opacity-70 truncate max-w-[160px]">{shareStatus.url}</span>}</>
                  : <>✗ {shareStatus.error ?? 'Something went wrong'}</>
                }
              </div>
            )}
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
