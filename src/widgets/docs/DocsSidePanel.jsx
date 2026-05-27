import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import {
  Bold, Italic, Heading1, Heading2, Heading3, List, ListOrdered, Code, CodeSquare,
  Plus, Pencil, Trash2, Image as ImageIcon, Camera, CheckSquare, ScanLine,
  Link, Copy, Check, CircleDot, Code2, ZoomIn, Minus, TextQuote,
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
import { PLANS } from '@/shared/plans'
import { BG_PRESETS } from '../screenshot/bgPresets'

const ScreenshotEditor = lazy(() => import('../screenshot/ScreenshotEditor'))

const SCREENSHOT_SETTINGS_KEY = 'lomu_screenshot_settings'
function loadScreenshotSettings() {
  try { return JSON.parse(localStorage.getItem(SCREENSHOT_SETTINGS_KEY) || '{}') } catch { return {} }
}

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

// ── Slash command menu ────────────────────────────────────────────────────────

const SLASH_COMMANDS = [
  { id: 'h1',       label: 'Heading 1',     Icon: Heading1,    keys: ['h1','heading','title'] },
  { id: 'h2',       label: 'Heading 2',     Icon: Heading2,    keys: ['h2','heading'] },
  { id: 'h3',       label: 'Heading 3',     Icon: Heading3,    keys: ['h3','heading'] },
  { id: 'bullet',   label: 'Bullet list',   Icon: List,        keys: ['bullet','ul','list'] },
  { id: 'numbered', label: 'Numbered list', Icon: ListOrdered, keys: ['numbered','ol','list','ordered'] },
  { id: 'todo',     label: 'To-do',         Icon: CheckSquare, keys: ['todo','task','check','checkbox'] },
  { id: 'code',     label: 'Code block',    Icon: CodeSquare,  keys: ['code','pre'] },
  { id: 'quote',    label: 'Quote',         Icon: TextQuote,   keys: ['quote','blockquote'] },
  { id: 'divider',  label: 'Divider',       Icon: Minus,       keys: ['divider','hr','line','rule'] },
]

function filterSlashCommands(query) {
  if (!query) return SLASH_COMMANDS
  const q = query.toLowerCase()
  return SLASH_COMMANDS.filter(c =>
    c.label.toLowerCase().includes(q) || c.keys.some(k => k.includes(q))
  )
}

function runSlashCommand(id, editor, from) {
  const to = editor.state.selection.to
  const chain = editor.chain().focus().deleteRange({ from, to })
  switch (id) {
    case 'text':     chain.setParagraph(); break
    case 'h1':       chain.setHeading({ level: 1 }); break
    case 'h2':       chain.setHeading({ level: 2 }); break
    case 'h3':       chain.setHeading({ level: 3 }); break
    case 'bullet':   chain.toggleBulletList(); break
    case 'numbered': chain.toggleOrderedList(); break
    case 'todo':     chain.toggleTaskList(); break
    case 'code':     chain.toggleCodeBlock(); break
    case 'quote':    chain.toggleBlockquote(); break
    case 'divider':  chain.setHorizontalRule(); break
  }
  chain.run()
}

function SlashCommandMenu({ menu, onSelect, onClose }) {
  const filtered = filterSlashCommands(menu.query)
  const listRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    listRef.current?.children[menu.idx]?.scrollIntoView({ block: 'nearest' })
  }, [menu.idx])

  useEffect(() => {
    function handleOutsideMouseDown(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleOutsideMouseDown)
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown)
  }, [onClose])

  if (!filtered.length) return null

  const MENU_HEIGHT = Math.min(288, filtered.length * 34 + 8)
  const left = Math.max(8, Math.min(menu.coords.left - 8, window.innerWidth - 200))
  const spaceBelow = window.innerHeight - menu.coords.bottom - 6
  const top = spaceBelow >= MENU_HEIGHT
    ? menu.coords.bottom + 4
    : menu.coords.top - MENU_HEIGHT - 4

  return (
    <div
      ref={menuRef}
      style={{ position: 'fixed', top, left, zIndex: 9999 }}
      className="bg-popover border border-border rounded-lg shadow-lg py-1 w-48 max-h-72 overflow-y-auto"
    >
      <ul ref={listRef}>
        {filtered.map((cmd, i) => (
          <li
            key={cmd.id}
            className={cn(
              'flex items-center gap-2 px-2.5 py-1.5 cursor-pointer select-none',
              i === menu.idx ? 'bg-accent' : 'hover:bg-accent/50'
            )}
            onMouseDown={(e) => { e.preventDefault(); onSelect(cmd.id) }}
          >
            <cmd.Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">{cmd.label}</span>
          </li>
        ))}
      </ul>
    </div>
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
  const isProRef = useRef(isPro)
  isProRef.current = isPro
  const [activeId, setActiveId] = useState(null)
  const [renaming, setRenaming] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [annotateState, setAnnotateState] = useState(null) // null | { dataURL, docName, stepNum }
  const [shareStatus, setShareStatus] = useState(null) // null | { ok, url, error }
  const [shareLoading, setShareLoading] = useState(false) // false | 'sharing' | 'updating' | 'unsharing'
  const [shareInfo, setShareInfo] = useState(null) // null | { share_id, url, ... }
  const [linkCopied, setLinkCopied] = useState(false)
  const [unshareConfirm, setUnshareConfirm] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [autoDocActive, setAutoDocActive] = useState(false)
  const [autoDocStepCount, setAutoDocStepCount] = useState(0)
  const lastAutoDocTs = useRef(0)
  const [zoomCrop, setZoomCrop] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SCREENSHOT_SETTINGS_KEY) || '{}').zoomCrop ?? true }
    catch { return true }
  })

  // Slash command menu
  const [slashMenu, _setSlashMenu] = useState(null)
  const slashMenuRef = useRef(null)
  function setSlashMenu(val) {
    const next = typeof val === 'function' ? val(slashMenuRef.current) : val
    slashMenuRef.current = next
    _setSlashMenu(next)
  }
  const handleKeyDownRef = useRef(null)
  const fileInputRef = useRef(null)
  const saveRef = useRef(null)
  const previewTimer = useRef(null)
  const editorScrollRef = useRef(null)

  useEffect(() => {
    if (docs.length === 0) return
    chrome.storage.session.get(['lomu_open_doc'], (data) => {
      const pending = data.lomu_open_doc
      if (pending && docs.find((d) => d.id === pending)) {
        setActiveId(pending)
        chrome.storage.session.remove(['lomu_open_doc'])
      } else if (!activeId) {
        setActiveId(docs[0].id)
      }
    })
  }, [docs])

  // When panel is already open and user clicks a doc from the new tab widget
  useEffect(() => {
    function onChanged(changes, area) {
      if (area !== 'session' || !changes.lomu_open_doc) return
      const docId = changes.lomu_open_doc.newValue
      if (!docId) return
      setActiveId(docId)
      chrome.storage.session.remove(['lomu_open_doc'])
    }
    chrome.storage.onChanged.addListener(onChanged)
    return () => chrome.storage.onChanged.removeListener(onChanged)
  }, [])

  useEffect(() => {
    if (!activeId) { setShareInfo(null); return }
    getShareInfo(activeId).then(setShareInfo)
    setUnshareConfirm(false)
    setLinkCopied(false)
    setIsDirty(false)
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
      Image.configure({ inline: true, allowBase64: true }),
    ],
    editorProps: {
      attributes: {
        class: 'h-full w-full outline-none prose prose-sm max-w-none dark:prose-invert text-sm',
      },
      handlePaste,
      handleDrop,
      handleKeyDown: (view, event) => handleKeyDownRef.current?.(view, event) ?? false,
    },
    onUpdate({ editor }) {
      saveRef.current?.(editor.getJSON())
      setIsDirty(true)
      clearTimeout(previewTimer.current)
      previewTimer.current = setTimeout(() => {
        const text = editor.getText()
        const preview = text.slice(0, 120).trim()
        if (activeId) updatePreview(activeId, preview)
      }, 1200)

      // Slash command detection
      const { $from } = editor.state.selection
      const textBefore = $from.parent.textContent.slice(0, $from.parentOffset)
      if (textBefore.startsWith('/') && !textBefore.slice(1).includes(' ')) {
        const query = textBefore.slice(1).toLowerCase()
        const coords = editor.view.coordsAtPos($from.pos)
        const from = $from.pos - $from.parentOffset // position of '/'
        setSlashMenu(m => ({ query, from, coords, idx: m?.from === from ? (m.idx ?? 0) : 0 }))
      } else if (slashMenuRef.current) {
        setSlashMenu(null)
      }
    },
    onSelectionUpdate({ editor }) {
      if (!slashMenuRef.current) return
      const { $from } = editor.state.selection
      const textBefore = $from.parent.textContent.slice(0, $from.parentOffset)
      if (!textBefore.startsWith('/') || textBefore.slice(1).includes(' ')) {
        setSlashMenu(null)
      }
    },
  })

  const save = useDocContent(activeId, editor)
  saveRef.current = save

  // Always keep handleKeyDown up to date (runs inside editor callback via ref)
  handleKeyDownRef.current = (view, event) => {
    const menu = slashMenuRef.current
    if (!menu) return false
    const filtered = filterSlashCommands(menu.query)
    if (!filtered.length) { setSlashMenu(null); return false }
    if (event.key === 'Escape') { setSlashMenu(null); return true }
    if (event.key === 'ArrowDown') {
      setSlashMenu(m => ({ ...m, idx: Math.min((m?.idx ?? 0) + 1, filtered.length - 1) }))
      return true
    }
    if (event.key === 'ArrowUp') {
      setSlashMenu(m => ({ ...m, idx: Math.max((m?.idx ?? 0) - 1, 0) }))
      return true
    }
    if (event.key === 'Enter' && filtered[menu.idx]) {
      runSlashCommand(filtered[menu.idx].id, editor, menu.from)
      setSlashMenu(null)
      return true
    }
    return false
  }

  useEffect(() => {
    if (!editor) return
    function handleStorageChange(changes, area) {
      if (area !== 'session' || !changes.lomu_autodoc_event) return
      const ev = changes.lomu_autodoc_event.newValue
      if (!ev || ev.ts === lastAutoDocTs.current) return
      lastAutoDocTs.current = ev.ts
      const desc = isProRef.current
        ? 'Describing…'
        : ev.elementText
          ? `Clicked '${ev.elementText}' on ${ev.domain}`
          : `Step ${ev.stepNum + 1} on ${ev.domain}`
      insertStepNode(editor, desc, ev.dataURL || null)
      setAutoDocStepCount(ev.stepNum + 1)
      if (isProRef.current) triggerAIDescribe(ev.dataURL, ev.elementMeta)
      setTimeout(() => {
        if (editorScrollRef.current) {
          editorScrollRef.current.scrollTop = editorScrollRef.current.scrollHeight
        }
      }, 50)
    }
    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [editor])

  useEffect(() => {
    return () => {
      if (autoDocActive) {
        chrome.runtime.sendMessage({ type: 'LOMU_AUTODOC_STOP' }).catch(() => {})
      }
    }
  }, [autoDocActive])

  function handleCreate() {
    if (!isPro && docs.length >= 2) return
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

  function countSteps(doc) {
    let n = 0
    doc.descendants((node, _pos, parent) => {
      if (node.type.name === 'listItem' && parent?.type.name === 'orderedList') n++
    })
    return n
  }

  function insertStepNode(editorInstance, text, src) {
    editorInstance.chain().command(({ state, dispatch }) => {
      const { doc, schema, tr } = state

      // Build paragraph: text [+ hardBreak + inline image] — all in one <p>
      // so the image stays inside the <li> without breaking the orderedList structure
      const inlineNodes = [schema.text(text)]
      if (src) {
        inlineNodes.push(schema.nodes.hardBreak.create())
        inlineNodes.push(schema.nodes.image.create({ src }))
      }
      const paragraph = schema.nodes.paragraph.create(null, inlineNodes)
      const listItem = schema.nodes.listItem.create(null, [paragraph])

      // Find the last orderedList at the top level (ignore images/paragraphs after it)
      let lastOlOffset = -1
      let lastOlSize = 0
      doc.forEach((node, offset) => {
        if (node.type.name === 'orderedList') {
          lastOlOffset = offset
          lastOlSize = node.nodeSize
        }
      })

      if (lastOlOffset !== -1) {
        dispatch(tr.insert(lastOlOffset + lastOlSize - 1, listItem))
      } else {
        dispatch(tr.insert(doc.content.size, schema.nodes.orderedList.create(null, [listItem])))
      }
      return true
    }).run()
  }

  function handleCaptureAnnotate() {
    if (capturing) return
    setCapturing(true)
    chrome.runtime.sendMessage({ type: 'LOMU_CAPTURE_TAB' }, (res) => {
      setCapturing(false)
      if (res?.dataURL) {
        const stepCount = editor ? countSteps(editor.state.doc) : 0
        setAnnotateState({ dataURL: res.dataURL, docName: activeDoc?.name ?? '', stepNum: stepCount + 1 })
      }
    })
  }

  function triggerAIDescribe(src, elementMeta) {
    if (!isProRef.current || !editor) return
    // Capture positions now — editor state may change before the response arrives.
    // Only replace the text portion (before hardBreak/image) inside the paragraph.
    let from = null, to = null
    editor.state.doc.descendants((node, pos, parent) => {
      if (node.type.name === 'listItem' && parent?.type.name === 'orderedList') {
        const para = node.firstChild
        if (para?.type.name === 'paragraph') {
          from = pos + 2 // first content position inside the paragraph
          let textSize = 0
          para.content.forEach((inline) => {
            if (inline.type.name === 'text') textSize += inline.nodeSize
          })
          to = from + textSize
        }
      }
    })
    if (from === null) return
    chrome.runtime.sendMessage({ type: 'LOMU_AI_DESCRIBE', dataURL: src, elementMeta }, (res) => {
      if (!res?.ok || !res.description) return
      const { state, dispatch } = editor.view
      dispatch(state.tr.replaceWith(from, to, state.schema.text(res.description)))
    })
  }

  async function handleInsertAnnotated(dataURL) {
    if (!editor || !dataURL) return
    const src = await compressImage(dataURL)
    insertStepNode(editor, isPro ? 'Describing…' : 'Add description here', src)
    setAnnotateState(null)
    if (isPro) triggerAIDescribe(src)
  }

  function handleOpenExportView() {
    if (!editor || !activeDoc) return
    const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-' })
    const markdown = td.turndown(editor.getHTML())
    const htmlBody = editor.getHTML()
    const title = activeDoc.name
    const slug = title.replace(/[^a-z0-9]/gi, '-').toLowerCase()

    chrome.storage.session.set({ lomu_export_data: { title, slug, markdown, htmlBody } }, () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('src/export-view/index.html') })
    })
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
      setIsDirty(false)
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
      setIsDirty(false)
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

  function toggleZoomCrop() {
    setZoomCrop((prev) => {
      const next = !prev
      try {
        const s = JSON.parse(localStorage.getItem(SCREENSHOT_SETTINGS_KEY) || '{}')
        s.zoomCrop = next
        localStorage.setItem(SCREENSHOT_SETTINGS_KEY, JSON.stringify(s))
      } catch {}
      return next
    })
  }

  function handleAutoDocStart() {
    if (!editor || autoDocActive) return
    const startNum = countSteps(editor.state.doc)
    const { padFrac = 0, bgId = null, showFrame = false, frameDark = true } = loadScreenshotSettings()
    const preset = bgId ? BG_PRESETS.find((p) => p.id === bgId) ?? null : null
    const screenshotSettings = {
      padFrac,
      bgGradient: preset ? { dir: preset.dir, stops: preset.stops } : null,
      showFrame,
      frameDark,
      zoomCrop,
    }
    chrome.runtime.sendMessage({ type: 'LOMU_AUTODOC_START', startNum, screenshotSettings }, (res) => {
      if (res?.ok) {
        setAutoDocActive(true)
        setAutoDocStepCount(startNum)
      }
    })
  }

  function handleAutoDocStop() {
    chrome.runtime.sendMessage({ type: 'LOMU_AUTODOC_STOP' }, () => {
      setAutoDocActive(false)
    })
  }

  function insertEmptyStep() {
    if (!editor) return
    insertStepNode(editor, 'Describe this step', null)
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
            onClick={() => window.confirm('Delete this document? This cannot be undone.') && handleDelete(activeId)}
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
            <ToolbarButton onClick={() => editor.chain().focus().toggleCode().run()} active={editor?.isActive('code')} title="Inline code">
              <Code className="h-3.5 w-3.5" />
            </ToolbarButton>
            <button
              onMouseDown={(e) => {
                e.preventDefault()
                if (!editor) return
                editor.chain().focus().insertContent('/').run()
              }}
              title="Type / to open formatting menu"
              className="rounded px-1.5 py-0.5 text-[11px] font-mono font-semibold text-muted-foreground hover:bg-accent hover:text-foreground transition-colors leading-none"
            >
              /
            </button>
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
            <ToolbarButton onClick={insertEmptyStep} active={editor?.isActive('orderedList')} title="Insert Step Block">
              <span className="text-[10px] font-bold leading-none">S</span>
            </ToolbarButton>
            <div className="mx-1 h-4 w-px bg-border" />
            {/* Phase 3: Auto-doc — Pro only */}
            {!autoDocActive && isPro && (
              <button
                onMouseDown={(e) => { e.preventDefault(); toggleZoomCrop() }}
                title={zoomCrop ? 'Zoom mode — crops around click (toggle for full page)' : 'Full page mode (toggle for zoom)'}
                className={cn(
                  'rounded p-1 transition-colors',
                  zoomCrop ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:bg-accent'
                )}
              >
                <ZoomIn className="h-3 w-3" />
              </button>
            )}
            {autoDocActive ? (
              <button
                onMouseDown={(e) => { e.preventDefault(); handleAutoDocStop() }}
                title="Stop Auto-doc"
                className="flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                {autoDocStepCount} · Stop
              </button>
            ) : isPro ? (
              <button
                onMouseDown={(e) => { e.preventDefault(); handleAutoDocStart() }}
                title="Start Auto-doc — every click captures a step"
                className="flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
              >
                <CircleDot className="h-3 w-3" />
                Auto-doc
              </button>
            ) : (
              <button
                onMouseDown={(e) => { e.preventDefault(); window.open(PLANS.pro.lemonsqueezy.monthlyUrl, '_blank') }}
                title="Auto-doc is a Pro feature"
                className="flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium text-muted-foreground/50 hover:text-muted-foreground transition-colors"
              >
                <CircleDot className="h-3 w-3" />
                Auto-doc
              </button>
            )}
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

          <div ref={editorScrollRef} className="flex-1 overflow-y-auto">
            <EditorContent
              editor={editor}
              className="px-4 py-3 [&_.tiptap]:outline-none [&_.tiptap_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.tiptap_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.tiptap_p.is-editor-empty:first-child::before]:pointer-events-none [&_.tiptap_p.is-editor-empty:first-child::before]:float-left [&_.tiptap_p.is-editor-empty:first-child::before]:h-0 [&_.tiptap_img]:max-w-full [&_.tiptap_img]:rounded-md [&_.tiptap_img]:my-2"
            />
          </div>
          {slashMenu && (
            <SlashCommandMenu
              menu={slashMenu}
              onClose={() => setSlashMenu(null)}
              onSelect={(id) => {
                if (editor) runSlashCommand(id, editor, slashMenu.from)
                setSlashMenu(null)
              }}
            />
          )}

          {/* Export / Share footer */}
          <div className="shrink-0 border-t px-3 py-1.5 flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <button
                onClick={handleOpenExportView}
                className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium border border-border text-muted-foreground hover:bg-accent transition-colors"
              >
                Export ↗
              </button>
              <div className="flex-1" />
              {shareInfo ? (
                <>
                  {/* Open link */}
                  <a
                    href={shareInfo.url}
                    target="_blank"
                    rel="noreferrer"
                    title="Open published page"
                    className="flex items-center gap-1.5 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500 shrink-0" />
                    Published ↗
                  </a>

                  {/* Copy link */}
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(shareInfo.url).then(() => {
                        setLinkCopied(true)
                        setTimeout(() => setLinkCopied(false), 1500)
                      })
                    }}
                    title="Copy share link"
                    className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
                  >
                    {linkCopied
                      ? <Check className="h-3 w-3 text-green-500" />
                      : <Copy className="h-3 w-3" />}
                  </button>

                  {/* Copy embed code */}
                  <button
                    onClick={() => {
                      const embedUrl = shareInfo.url + '&embed=1'
                      const code = `<iframe src="${embedUrl}" width="100%" height="600" style="border:1px solid #e2e8f0;border-radius:8px;" frameborder="0"></iframe>`
                      navigator.clipboard.writeText(code)
                    }}
                    title="Copy embed code for Notion, Confluence, etc."
                    className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
                  >
                    <Code2 className="h-3 w-3" />
                  </button>

                  {/* Publish — punto 7 */}
                  <button
                    onClick={handleUpdate}
                    disabled={!!shareLoading}
                    title="Publish changes to share link"
                    className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors disabled:opacity-50"
                  >
                    {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shrink-0" />}
                    {shareLoading === 'updating' ? 'Publishing…' : 'Publish'}
                  </button>

                  {/* Unshare con confirmación inline — punto 4 */}
                  {unshareConfirm ? (
                    <div className="flex items-center gap-0.5">
                      <span className="text-[10px] text-muted-foreground">Remove?</span>
                      <button
                        onClick={() => { handleUnshare(); setUnshareConfirm(false) }}
                        disabled={!!shareLoading}
                        className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                      >
                        Yes
                      </button>
                      <button
                        onClick={() => setUnshareConfirm(false)}
                        className="rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-accent transition-colors"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setUnshareConfirm(true)}
                      disabled={!!shareLoading}
                      title="Remove share"
                      className="flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium text-muted-foreground hover:text-destructive hover:bg-accent transition-colors disabled:opacity-50"
                    >
                      {shareLoading === 'unsharing' ? 'Removing…' : 'Unshare'}
                    </button>
                  )}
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
              docName={annotateState.docName}
              stepNum={annotateState.stepNum}
            />
          </Suspense>
        </div>
      )}
    </div>
  )
}
