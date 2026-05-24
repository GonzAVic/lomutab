import React, { useState, useRef, useEffect } from 'react'
import {
  Stage,
  Layer,
  Group,
  Image as KonvaImage,
  Arrow as KonvaArrow,
  Text as KonvaText,
  Rect as KonvaRect,
  Circle as KonvaCircle,
  Transformer,
} from 'react-konva'
import {
  MousePointer2,
  ArrowUpRight,
  Type,
  Square,
  EyeOff,
  Undo2,
  Download,
  Copy,
  Check,
  Monitor,
  Share2,
  Crop,
  Scan,
  Trash2,
  RefreshCw,
} from 'lucide-react'
import { cn } from '@/shared/utils'

const TOOLS = [
  { id: 'select', icon: MousePointer2, label: 'Select', key: 'v' },
  { id: 'arrow', icon: ArrowUpRight, label: 'Arrow', key: 'a' },
  { id: 'text', icon: Type, label: 'Text', key: 't' },
  { id: 'rect', icon: Square, label: 'Highlight', key: 'r' },
  { id: 'redact', icon: EyeOff, label: 'Redact', key: 'x' },
  { id: 'blur', icon: Scan, label: 'Pixelate', key: 'b' },
  { id: 'crop', icon: Crop, label: 'Crop', key: 'c' },
]

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#ffffff']

const BG_PRESETS = [
  {
    id: 'white',
    name: 'White',
    dir: [0, 0, 0, 1],
    stops: [0, '#f1f5f9', 1, '#e2e8f0'],
    css: 'linear-gradient(180deg,#f1f5f9,#e2e8f0)',
  },
  {
    id: 'dark',
    name: 'Dark',
    dir: [0, 0, 0, 1],
    stops: [0, '#18181b', 1, '#27272a'],
    css: 'linear-gradient(180deg,#18181b,#27272a)',
  },
  {
    id: 'slate',
    name: 'Slate',
    dir: [0, 0, 1, 1],
    stops: [0, '#334155', 1, '#0f172a'],
    css: 'linear-gradient(135deg,#334155,#0f172a)',
  },
  {
    id: 'purple-pink',
    name: 'Purple-Pink',
    dir: [0, 0, 1, 1],
    stops: [0, '#7c3aed', 1, '#ec4899'],
    css: 'linear-gradient(135deg,#7c3aed,#ec4899)',
  },
  {
    id: 'blue-purple',
    name: 'Blue-Purple',
    dir: [0, 0, 1, 1],
    stops: [0, '#3b82f6', 1, '#8b5cf6'],
    css: 'linear-gradient(135deg,#3b82f6,#8b5cf6)',
  },
  {
    id: 'indigo-sky',
    name: 'Indigo-Sky',
    dir: [0, 0, 0, 1],
    stops: [0, '#4f46e5', 1, '#0ea5e9'],
    css: 'linear-gradient(180deg,#4f46e5,#0ea5e9)',
  },
  {
    id: 'green-teal',
    name: 'Green-Teal',
    dir: [0, 0, 1, 1],
    stops: [0, '#22c55e', 1, '#14b8a6'],
    css: 'linear-gradient(135deg,#22c55e,#14b8a6)',
  },
  {
    id: 'orange-red',
    name: 'Orange-Red',
    dir: [0, 0, 1, 1],
    stops: [0, '#f97316', 1, '#ef4444'],
    css: 'linear-gradient(135deg,#f97316,#ef4444)',
  },
  {
    id: 'rose-orange',
    name: 'Rose-Orange',
    dir: [0, 0, 0, 1],
    stops: [0, '#f43f5e', 1, '#f97316'],
    css: 'linear-gradient(180deg,#f43f5e,#f97316)',
  },
]

const PADDING_PRESETS = [
  { label: 'None', frac: 0 },
  { label: 'S', frac: 0.06 },
  { label: 'M', frac: 0.12 },
  { label: 'L', frac: 0.2 },
]

const DOT_COLORS = ['#ff5f57', '#ffbd2e', '#28c840']

let uid = 0
function nextId() {
  return `s${++uid}`
}

const SETTINGS_KEY = 'lomu_screenshot_settings'

function loadSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') } catch { return {} }
}

function saveSettings(settings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) } catch {}
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function normalizeRect(r) {
  return {
    x: r.width < 0 ? r.x + r.width : r.x,
    y: r.height < 0 ? r.y + r.height : r.y,
    width: Math.abs(r.width),
    height: Math.abs(r.height),
  }
}

function pixelateRegion(imageEl, sx, sy, sw, sh, pixelSize = 10) {
  const canvas = document.createElement('canvas')
  canvas.width = sw
  canvas.height = sh
  const ctx = canvas.getContext('2d')
  const cols = Math.max(1, Math.ceil(sw / pixelSize))
  const rows = Math.max(1, Math.ceil(sh / pixelSize))
  ctx.drawImage(imageEl, sx, sy, sw, sh, 0, 0, cols, rows)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(canvas, 0, 0, cols, rows, 0, 0, sw, sh)
  return canvas
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

function useKonvaImage(src) {
  const [img, setImg] = useState(null)
  useEffect(() => {
    if (!src) return
    const el = new window.Image()
    el.onload = () => setImg(el)
    el.src = src
  }, [src])
  return img
}

// ── BlurShape ─────────────────────────────────────────────────────────────────
// Renders a pixelated copy of the source image region as a KonvaImage.
// Shapes are normalized (positive w/h) before being stored.

function BlurShape({ sh, image, scale, draggable, onClick, onDragEnd }) {
  const [blurImg, setBlurImg] = useState(null)

  useEffect(() => {
    if (!image || !sh.width || !sh.height) return
    const cx = Math.max(0, Math.round(sh.x))
    const cy = Math.max(0, Math.round(sh.y))
    const cw = Math.max(1, Math.min(Math.round(sh.width), image.width - cx))
    const ch = Math.max(1, Math.min(Math.round(sh.height), image.height - cy))
    if (cw < 2 || ch < 2) return
    const pixelSize = Math.max(6, Math.round(Math.min(cw, ch) / 18))
    const canvas = pixelateRegion(image, cx, cy, cw, ch, pixelSize)
    const img = new window.Image()
    img.onload = () => setBlurImg(img)
    img.src = canvas.toDataURL()
  }, [image, sh.x, sh.y, sh.width, sh.height])

  if (!blurImg) return null

  const cx = Math.max(0, sh.x)
  const cy = Math.max(0, sh.y)
  const cw = Math.min(sh.width, image ? image.width - cx : sh.width)
  const ch = Math.min(sh.height, image ? image.height - cy : sh.height)

  return (
    <KonvaImage
      id={sh.id}
      x={cx}
      y={cy}
      width={cw}
      height={ch}
      image={blurImg}
      draggable={draggable}
      onClick={onClick}
      onDragEnd={onDragEnd}
    />
  )
}

// ── Export buttons ────────────────────────────────────────────────────────────

function InsertButton({ getDataURL, onInsert }) {
  const [state, setState] = useState('idle')
  async function handleInsert() {
    setState('loading')
    const url = await getDataURL()
    if (url) onInsert(url)
    setState('idle')
  }
  return (
    <button
      onClick={handleInsert}
      disabled={state === 'loading'}
      className="flex flex-1 items-center justify-center gap-1 rounded-lg py-2 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
    >
      {state === 'loading' ? 'Inserting…' : 'Insert as Step'}
    </button>
  )
}

function CopyButton({ getDataURL }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    const url = await getDataURL()
    if (!url) return
    try {
      const blob = await (await fetch(url)).blob()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {}
  }
  return (
    <button
      onClick={copy}
      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied!' : 'Copy PNG'}
    </button>
  )
}

function ShareButton({ getDataURL }) {
  const [state, setState] = useState('idle')

  async function share() {
    setState('sharing')
    try {
      const dataURL = await getDataURL()
      if (!dataURL) {
        setState('idle')
        return
      }
      const base64url = dataURL
        .split(',')[1]
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '')
      const url = `https://lomutab.com/share?k=img#img=${base64url}`
      if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
        chrome.tabs.create({ url })
      } else {
        window.open(url, '_blank')
      }
      setState('done')
      setTimeout(() => setState('idle'), 2000)
    } catch {
      setState('idle')
    }
  }

  return (
    <button
      onClick={share}
      disabled={state === 'sharing'}
      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 transition-colors"
    >
      {state === 'done' ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
      {state === 'done' ? 'Opened!' : state === 'sharing' ? 'Preparing…' : 'Share'}
    </button>
  )
}

// ── Browser frame ─────────────────────────────────────────────────────────────

function BrowserFrameGroup({ image, frameH, frameDark, frameUrl }) {
  const bg = frameDark ? '#1e1e1e' : '#e8e8e8'
  const urlBg = frameDark ? '#3a3a3a' : '#ffffff'
  const urlColor = frameDark ? '#999999' : '#666666'
  const frameR = Math.round(frameH * 0.22)

  const dotR = Math.round(frameH * 0.18)
  const dotSpacing = dotR * 2 + Math.round(frameH * 0.18)
  const dotX1 = Math.round(frameH * 0.55)
  const dotY = Math.round(frameH / 2)

  const urlH = Math.round(frameH * 0.5)
  const urlW = Math.round(image.width * 0.36)
  const urlX = Math.round((image.width - urlW) / 2)
  const urlY = Math.round((frameH - urlH) / 2)
  const urlPad = Math.round(urlH * 0.28)
  const urlFont = Math.round(urlH * 0.58)

  return (
    <Group listening={false}>
      <KonvaRect
        x={0}
        y={0}
        width={image.width}
        height={frameH + frameR}
        fill={bg}
        cornerRadius={[frameR, frameR, 0, 0]}
      />
      <KonvaRect x={0} y={frameH} width={image.width} height={frameR} fill={bg} />
      {DOT_COLORS.map((c, i) => (
        <KonvaCircle key={c} x={dotX1 + i * dotSpacing} y={dotY} radius={dotR} fill={c} />
      ))}
      <KonvaRect
        x={urlX}
        y={urlY}
        width={urlW}
        height={urlH}
        fill={urlBg}
        cornerRadius={Math.round(urlH / 2)}
      />
      {frameUrl && (
        <KonvaText
          x={urlX + urlPad}
          y={urlY + Math.round((urlH - urlFont) / 2)}
          text={frameUrl}
          fontSize={urlFont}
          fill={urlColor}
          width={urlW - urlPad * 2}
          ellipsis
        />
      )}
    </Group>
  )
}

// ── Editor ────────────────────────────────────────────────────────────────────

export default function ScreenshotEditor({ dataURL, onDiscard, onInsert, defaultFrameUrl = '', docName = '', stepNum = null }) {
  // Internal image URL — updated by crop; resets when prop changes (Retake)
  const [localDataURL, setLocalDataURL] = useState(dataURL)
  useEffect(() => {
    setLocalDataURL(dataURL)
    setCropRect(null)
  }, [dataURL])

  const image = useKonvaImage(localDataURL)

  const [tool, setTool] = useState('arrow')
  const [color, setColor] = useState(() => loadSettings().color ?? '#ef4444')
  const [shapes, setShapes] = useState([])
  const [past, setPast] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [cropRect, setCropRect] = useState(null) // { x,y,width,height } in image coords

  const [stageWidth, setStageWidth] = useState(320)
  const [padFrac, setPadFrac] = useState(() => loadSettings().padFrac ?? 0)
  const [bgId, setBgId] = useState(() => loadSettings().bgId ?? null)

  const [showFrame, setShowFrame] = useState(() => loadSettings().showFrame ?? false)
  const [frameDark, setFrameDark] = useState(() => loadSettings().frameDark ?? true)
  const [frameUrl, setFrameUrl] = useState(defaultFrameUrl)
  useEffect(() => {
    if (defaultFrameUrl && !frameUrl) setFrameUrl(defaultFrameUrl)
  }, [defaultFrameUrl])
  const [bgPickerOpen, setBgPickerOpen] = useState(false)
  const [retaking, setRetaking] = useState(false)

  const isFirstRender = useRef(true)

  const stageRef = useRef()
  const trRef = useRef()
  const containerRef = useRef()
  const bgPickerRef = useRef(null)
  const drawing = useRef(false)
  const activeId = useRef(null)
  const textareaRef = useRef(null)

  // ── Derived layout ──────────────────────────────────────────────────────────
  const padNat = image && padFrac > 0 ? Math.round(image.width * padFrac) : 0
  const frameH = showFrame && image ? Math.round(image.width * 0.05) : 0
  const canvasW = image ? image.width + 2 * padNat : stageWidth
  const canvasH = image ? image.height + 2 * padNat + frameH : 200
  const scale = stageWidth / Math.max(canvasW, 1)
  const stageHeight = Math.round(canvasH * scale)
  const imgCornerR = padNat > 0 || showFrame ? 12 : 0

  useEffect(() => {
    if (!containerRef.current) return
    const obs = new ResizeObserver(([e]) => setStageWidth(Math.floor(e.contentRect.width)))
    obs.observe(containerRef.current)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (!trRef.current || !stageRef.current) return
    const node = selectedId ? stageRef.current.findOne(`#${selectedId}`) : null
    trRef.current.nodes(node ? [node] : [])
    trRef.current.getLayer()?.batchDraw()
  }, [selectedId, shapes])

  const keyHandlerRef = useRef(null)
  keyHandlerRef.current = (e) => {
    const isTyping = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)

    if (e.key === 'Escape' && tool === 'crop') {
      setCropRect(null)
      setTool('select')
      return
    }

    if (isTyping) return

    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
      e.preventDefault()
      undo()
      return
    }

    if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
      pushHistory()
      setShapes((s) => s.filter((sh) => sh.id !== selectedId))
      setSelectedId(null)
      return
    }

    const match = TOOLS.find((t) => t.key === e.key.toLowerCase())
    if (match) handleToolChange(match.id)
  }

  useEffect(() => {
    function handler(e) { keyHandlerRef.current?.(e) }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return }
    saveSettings({ padFrac, bgId, color, showFrame, frameDark })
  }, [padFrac, bgId, color, showFrame, frameDark])

  useEffect(() => {
    if (!bgPickerOpen) return
    function onOutside(e) {
      if (!bgPickerRef.current?.contains(e.target)) setBgPickerOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [bgPickerOpen])

  function pushHistory() {
    setPast((p) => [...p.slice(-30), shapes])
  }

  function undo() {
    if (!past.length) return
    setShapes(past[past.length - 1])
    setPast((p) => p.slice(0, -1))
    setSelectedId(null)
  }

  function handleToolChange(id) {
    if (id !== 'crop') setCropRect(null)
    setTool(id)
    removeTextarea()
  }

  // Natural coords relative to the image (offset by padding + frame)
  function getImagePos() {
    const p = stageRef.current?.getRelativePointerPosition() ?? { x: 0, y: 0 }
    return { x: p.x - padNat, y: p.y - padNat - frameH }
  }

  function isInsideImage(pos) {
    if (!image) return false
    return pos.x >= 0 && pos.y >= 0 && pos.x <= image.width && pos.y <= image.height
  }

  // ── Mouse handlers ──────────────────────────────────────────────────────────

  function handleMouseDown(e) {
    if (tool === 'select') {
      if (e.target === stageRef.current) setSelectedId(null)
      return
    }
    if (tool === 'text') return
    removeTextarea()

    const pos = getImagePos()
    if (!isInsideImage(pos)) return

    drawing.current = true

    if (tool === 'crop') {
      setCropRect({ x: pos.x, y: pos.y, width: 0, height: 0 })
      return
    }

    pushHistory()
    const id = nextId()
    activeId.current = id

    if (tool === 'arrow') {
      setShapes((s) => [
        ...s,
        { type: 'arrow', id, color, x: 0, y: 0, points: [pos.x, pos.y, pos.x, pos.y] },
      ])
    } else {
      setShapes((s) => [...s, { type: tool, id, color, x: pos.x, y: pos.y, width: 0, height: 0 }])
    }
  }

  function handleMouseMove() {
    if (!drawing.current) return
    const pos = getImagePos()

    if (tool === 'crop') {
      setCropRect((r) => (r ? { ...r, width: pos.x - r.x, height: pos.y - r.y } : r))
      return
    }

    const id = activeId.current
    setShapes((s) =>
      s.map((sh) => {
        if (sh.id !== id) return sh
        if (sh.type === 'arrow') {
          const pts = [...sh.points]
          pts[2] = pos.x
          pts[3] = pos.y
          return { ...sh, points: pts }
        }
        return { ...sh, width: pos.x - sh.x, height: pos.y - sh.y }
      })
    )
  }

  function handleMouseUp() {
    if (!drawing.current) return
    drawing.current = false

    if (tool === 'crop') return // keep cropRect, user clicks Apply

    setShapes((s) => {
      let next = s.filter((sh) => {
        if (sh.id !== activeId.current) return true
        if (sh.type === 'arrow') {
          const dx = sh.points[2] - sh.points[0],
            dy = sh.points[3] - sh.points[1]
          return Math.abs(dx) > 4 || Math.abs(dy) > 4
        }
        return Math.abs(sh.width) > 4 && Math.abs(sh.height) > 4
      })
      // Normalize blur rects so they always have positive dimensions
      next = next.map((sh) =>
        sh.id === activeId.current && sh.type === 'blur' ? { ...sh, ...normalizeRect(sh) } : sh
      )
      return next
    })
    activeId.current = null
  }

  // ── Crop ────────────────────────────────────────────────────────────────────

  function applyCrop() {
    if (!cropRect || !image) return
    const n = normalizeRect(cropRect)
    const cx = Math.max(0, Math.round(n.x))
    const cy = Math.max(0, Math.round(n.y))
    const cw = Math.max(1, Math.min(Math.round(n.width), image.width - cx))
    const ch = Math.max(1, Math.min(Math.round(n.height), image.height - cy))
    if (cw < 10 || ch < 10) {
      setCropRect(null)
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = cw
    canvas.height = ch
    canvas.getContext('2d').drawImage(image, cx, cy, cw, ch, 0, 0, cw, ch)

    const offsetShapes = shapes
      .map((sh) => {
        if (sh.type === 'arrow') {
          return {
            ...sh,
            points: [sh.points[0] - cx, sh.points[1] - cy, sh.points[2] - cx, sh.points[3] - cy],
          }
        }
        return { ...sh, x: (sh.x ?? 0) - cx, y: (sh.y ?? 0) - cy }
      })
      .filter((sh) => {
        // Drop shapes completely outside the new bounds
        if (sh.type === 'arrow') return sh.points[0] < cw || sh.points[2] < cw
        const rx = sh.type === 'text' ? sh.x : sh.x
        const ry = sh.y
        const rw = sh.width ?? 0
        const rh = sh.height ?? 0
        return rx < cw && ry < ch && rx + rw >= 0 && ry + rh >= 0
      })

    setPast([])
    setShapes(offsetShapes)
    setSelectedId(null)
    setLocalDataURL(canvas.toDataURL('image/png'))
    setCropRect(null)
    setTool('select')
  }

  function applyRatio(rW, rH) {
    if (!image) return
    const n = cropRect ? normalizeRect(cropRect) : null
    const area = n && n.width > 0 && n.height > 0
      ? n.width * n.height
      : Math.min(image.width, image.height) ** 2 * 0.36
    const newW = Math.min(Math.sqrt(area * (rW / rH)), image.width)
    const newH = Math.min(newW / (rW / rH), image.height)
    const x = n ? Math.min(n.x, image.width - newW) : (image.width - newW) / 2
    const y = n ? Math.min(n.y, image.height - newH) : (image.height - newH) / 2
    setCropRect({ x: Math.max(0, x), y: Math.max(0, y), width: newW, height: newH })
  }

  // ── Text tool ───────────────────────────────────────────────────────────────

  function spawnTextarea({ naturalX, naturalY, initialText = '', onCommit }) {
    removeTextarea()
    const displayX = (naturalX + padNat) * scale
    const displayY = (naturalY + padNat + frameH) * scale
    const displayFontSize = Math.max(12, Math.round(16 * scale))

    const ta = document.createElement('textarea')
    ta.value = initialText
    ta.style.cssText = [
      'position:absolute',
      `left:${displayX}px`,
      `top:${displayY}px`,
      'min-width:80px',
      'min-height:24px',
      `font-size:${displayFontSize}px`,
      'font-weight:700',
      `color:${color}`,
      'background:transparent',
      `border:1px dashed ${color}`,
      'outline:none',
      'resize:both',
      'overflow:hidden',
      'padding:2px 4px',
      'border-radius:4px',
      'z-index:9999',
      'font-family:sans-serif',
    ].join(';')
    containerRef.current.appendChild(ta)
    ta.focus()
    if (initialText) ta.select()
    textareaRef.current = ta

    function commit() {
      const text = ta.value.trim()
      onCommit(text)
      ta.remove()
      textareaRef.current = null
    }
    ta.addEventListener('blur', commit, { once: true })
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ta.value = initialText
        ta.blur()
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        ta.blur()
      }
    })
  }

  function handleStageClick() {
    if (tool !== 'text') return
    const pos = getImagePos()
    if (!isInsideImage(pos)) return
    // Match the textarea's clamped display size so the committed text looks identical
    const displayFontSize = Math.max(12, Math.round(16 * scale))
    const fontSize = Math.round(displayFontSize / scale)
    spawnTextarea({
      naturalX: pos.x,
      naturalY: pos.y,
      onCommit: (text) => {
        if (!text) return
        pushHistory()
        const id = nextId()
        setShapes((s) => [...s, { type: 'text', id, color, x: pos.x, y: pos.y, text, fontSize }])
        setSelectedId(id)
      },
    })
  }

  function removeTextarea() {
    textareaRef.current?.dispatchEvent(new Event('blur'))
  }

  function updatePos(id, e) {
    const { x, y } = e.target.position()
    setShapes((s) => s.map((sh) => (sh.id === id ? { ...sh, x, y } : sh)))
  }

  // ── Export ──────────────────────────────────────────────────────────────────

  function getExportURL({ maxWidth = Infinity, mimeType = 'image/png', quality = 1 } = {}) {
    if (!stageRef.current || !image) return Promise.resolve(null)
    const prevSelected = selectedId
    setSelectedId(null)
    const pixelRatio = Math.min(canvasW, maxWidth) / stageWidth
    return new Promise((resolve) => {
      setTimeout(() => {
        const url = stageRef.current.toDataURL({ pixelRatio, mimeType, quality })
        setSelectedId(prevSelected)
        resolve(url)
      }, 30)
    })
  }

  function download() {
    getExportURL().then((url) => {
      if (!url) return
      const a = document.createElement('a')
      a.href = url
      a.download = `screenshot-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`
      a.click()
    })
  }

  function handleRetake() {
    if (retaking) return
    setRetaking(true)
    chrome.runtime.sendMessage({ type: 'LOMU_CAPTURE_TAB' }, (res) => {
      setRetaking(false)
      if (res?.dataURL) {
        setLocalDataURL(res.dataURL)
        setShapes([])
        setPast([])
        setSelectedId(null)
        setCropRect(null)
      }
    })
  }

  function handlePickBg(id) {
    setBgId(id)
    if (padFrac === 0) setPadFrac(0.12)
  }

  function handleToggleFrame() {
    const next = !showFrame
    setShowFrame(next)
    if (next && padFrac === 0) setPadFrac(0.12)
  }

  const draggable = tool === 'select'
  const activeBg = BG_PRESETS.find((p) => p.id === bgId) ?? null

  // Crop overlay values (clamped to image bounds)
  const cropNorm = cropRect ? normalizeRect(cropRect) : null
  const croppedRegion =
    cropNorm && image
      ? {
          x: Math.max(0, cropNorm.x),
          y: Math.max(0, cropNorm.y),
          w: Math.min(cropNorm.width, image.width - Math.max(0, cropNorm.x)),
          h: Math.min(cropNorm.height, image.height - Math.max(0, cropNorm.y)),
        }
      : null

  return (
    <div className="flex flex-col h-full">
      {/* ── Doc context bar ─────────────────────────────────────────────────── */}
      {onInsert && (docName || stepNum !== null) && (
        <div className="flex items-center gap-1.5 px-3 py-1 bg-primary/5 border-b text-[10px] text-muted-foreground shrink-0">
          <span className="font-medium text-foreground truncate">{docName}</span>
          {stepNum !== null && (
            <span className="ml-auto shrink-0 font-medium text-primary">Step {stepNum}</span>
          )}
        </div>
      )}
      {/* ── Annotation toolbar ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 px-2 py-1.5 border-b shrink-0 flex-wrap">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => handleToolChange(t.id)}
            title={`${t.label} · ${t.key.toUpperCase()}`}
            className={cn(
              'p-1.5 rounded-md transition-colors',
              tool === t.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted'
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
          </button>
        ))}

        <div className="mx-0.5 h-4 w-px bg-border shrink-0" />

        {COLORS.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            title={c}
            style={{
              background: c,
              borderColor: color === c ? 'hsl(var(--foreground))' : 'transparent',
            }}
            className="h-4 w-4 rounded-full border-2 shrink-0 transition-transform hover:scale-110"
          />
        ))}

        <div className="ml-auto flex items-center gap-0.5 shrink-0">
          <button
            onClick={undo}
            disabled={!past.length}
            title="Undo · Ctrl+Z"
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30 transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          {onDiscard && (
            <>
              <div className="mx-0.5 h-4 w-px bg-border" />
              <button
                onClick={onDiscard}
                title="Discard image"
                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Frame controls ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b shrink-0 bg-muted/20">
        <span className="text-[10px] font-medium text-muted-foreground shrink-0 w-6">Pad</span>
        <div className="flex gap-0.5">
          {PADDING_PRESETS.map((p) => (
            <button
              key={p.frac}
              onClick={() => {
                setPadFrac(p.frac)
                if (p.frac > 0 && bgId === null) setBgId(BG_PRESETS[0].id)
              }}
              className={cn(
                'px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors',
                padFrac === p.frac
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="h-3 w-px bg-border mx-0.5 shrink-0" />

        {/* BG picker trigger */}
        <div className="relative shrink-0" ref={bgPickerRef}>
          <button
            onClick={() => setBgPickerOpen((v) => !v)}
            title={padFrac === 0 ? 'Background · add padding to activate' : 'Background'}
            className={cn(
              'flex items-center gap-1.5 px-1.5 py-0.5 rounded border text-[10px] font-medium transition-colors',
              bgPickerOpen ? 'border-primary bg-primary/10' : 'border-border text-muted-foreground hover:bg-muted',
              padFrac === 0 && 'opacity-40'
            )}
          >
            {activeBg && padFrac > 0 && (
              <span className="inline-block h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: activeBg.css }} />
            )}
            <span>{activeBg && padFrac > 0 ? activeBg.name : 'BG'}</span>
          </button>

          {bgPickerOpen && (
            <div className="absolute top-full left-0 mt-1 z-20 rounded-lg border bg-background shadow-md py-1 min-w-[130px]">
              {BG_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => { handlePickBg(p.id); setBgPickerOpen(false) }}
                  className={cn(
                    'flex w-full items-center gap-2 px-2.5 py-1.5 text-[11px] transition-colors hover:bg-accent',
                    bgId === p.id && padFrac > 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'
                  )}
                >
                  <span className="inline-block h-3 w-3 rounded-sm shrink-0" style={{ background: p.css }} />
                  {p.name}
                </button>
              ))}
              <div className="my-1 border-t" />
              <button
                onClick={() => { setBgId(null); setBgPickerOpen(false) }}
                className={cn(
                  'flex w-full items-center gap-2 px-2.5 py-1.5 text-[11px] transition-colors hover:bg-accent',
                  bgId === null ? 'font-semibold text-foreground' : 'text-muted-foreground'
                )}
              >
                <span className="inline-block h-3 w-3 rounded-sm shrink-0 border border-border" />
                None
              </button>
            </div>
          )}
        </div>

        <div className="h-3 w-px bg-border mx-0.5 shrink-0" />

        <button
          onClick={handleToggleFrame}
          title="Browser frame"
          className={cn(
            'flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors shrink-0',
            showFrame
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted'
          )}
        >
          <Monitor className="h-3 w-3" />
          Frame
        </button>
      </div>

      {/* ── Frame options row ───────────────────────────────────────────────── */}
      {showFrame && (
        <div className="flex items-center gap-2 px-2 py-1.5 border-b shrink-0 bg-muted/10">
          <button
            onClick={() => setFrameDark((v) => !v)}
            className="flex items-center gap-1 px-2 py-0.5 rounded border border-border text-[10px] font-medium text-muted-foreground hover:bg-muted transition-colors shrink-0"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border border-border"
              style={{ background: frameDark ? '#1e1e1e' : '#e8e8e8' }}
            />
            {frameDark ? 'Dark' : 'Light'}
          </button>
          <input
            type="text"
            value={frameUrl}
            onChange={(e) => setFrameUrl(e.target.value)}
            placeholder="URL bar text (optional)"
            className="flex-1 min-w-0 rounded border border-input bg-background px-2 py-0.5 text-[10px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
      )}

      {/* ── Canvas ─────────────────────────────────────────────────────────── */}
      <div ref={containerRef} className="relative flex-1 overflow-auto bg-checkerboard">
        <Stage
          ref={stageRef}
          width={stageWidth}
          height={stageHeight}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onClick={handleStageClick}
          style={{
            cursor: tool === 'text' ? 'text' : tool === 'select' ? 'default' : 'crosshair',
            display: 'block',
          }}
        >
          <Layer>
            {/* Background gradient */}
            {activeBg && image && (
              <KonvaRect
                x={0}
                y={0}
                width={canvasW}
                height={canvasH}
                fillLinearGradientStartPoint={{
                  x: activeBg.dir[0] * canvasW,
                  y: activeBg.dir[1] * canvasH,
                }}
                fillLinearGradientEndPoint={{
                  x: activeBg.dir[2] * canvasW,
                  y: activeBg.dir[3] * canvasH,
                }}
                fillLinearGradientColorStops={activeBg.stops}
                listening={false}
              />
            )}

            {/* Browser frame */}
            {showFrame && image && (
              <Group x={padNat} y={padNat}>
                <BrowserFrameGroup
                  image={image}
                  frameH={frameH}
                  frameDark={frameDark}
                  frameUrl={frameUrl}
                />
              </Group>
            )}

            {/* Screenshot + annotations */}
            <Group x={padNat} y={padNat + frameH}>
              {image && (
                <KonvaImage
                  image={image}
                  width={image.width}
                  height={image.height}
                  cornerRadius={imgCornerR}
                  shadowEnabled={padNat > 0 || showFrame}
                  shadowColor="rgba(0,0,0,0.28)"
                  shadowBlur={Math.round(Math.max(padNat, frameH) * 0.5)}
                  shadowOffsetY={Math.round(Math.max(padNat, frameH) * 0.08)}
                  listening={false}
                />
              )}

              {shapes.map((sh) => {
                const common = {
                  key: sh.id,
                  id: sh.id,
                  x: sh.x ?? 0,
                  y: sh.y ?? 0,
                  draggable,
                  onClick: () => draggable && setSelectedId(sh.id),
                  onDragEnd: (e) => updatePos(sh.id, e),
                }

                if (sh.type === 'arrow')
                  return (
                    <KonvaArrow
                      {...common}
                      points={sh.points}
                      stroke={sh.color}
                      strokeWidth={2.5 / scale}
                      fill={sh.color}
                      pointerLength={10 / scale}
                      pointerWidth={8 / scale}
                      hitStrokeWidth={12 / scale}
                    />
                  )

                if (sh.type === 'rect')
                  return (
                    <KonvaRect
                      {...common}
                      width={sh.width}
                      height={sh.height}
                      stroke={sh.color}
                      strokeWidth={2 / scale}
                      fill={sh.color + '33'}
                    />
                  )

                if (sh.type === 'redact')
                  return (
                    <KonvaRect {...common} width={sh.width} height={sh.height} fill="#18181b" />
                  )

                if (sh.type === 'blur')
                  return (
                    <BlurShape
                      key={sh.id}
                      sh={sh}
                      image={image}
                      scale={scale}
                      draggable={draggable}
                      onClick={() => draggable && setSelectedId(sh.id)}
                      onDragEnd={(e) => updatePos(sh.id, e)}
                    />
                  )

                if (sh.type === 'text')
                  return (
                    <KonvaText
                      {...common}
                      text={sh.text}
                      fontSize={sh.fontSize}
                      fontStyle="bold"
                      fill={sh.color}
                      onTransformEnd={(e) => {
                        const node = e.target
                        const newFontSize = Math.max(8, Math.round(sh.fontSize * node.scaleX()))
                        node.scaleX(1)
                        node.scaleY(1)
                        pushHistory()
                        setShapes((s) =>
                          s.map((x) =>
                            x.id === sh.id
                              ? { ...x, x: node.x(), y: node.y(), fontSize: newFontSize }
                              : x
                          )
                        )
                      }}
                      onDblClick={() => {
                        spawnTextarea({
                          naturalX: sh.x,
                          naturalY: sh.y,
                          initialText: sh.text,
                          onCommit: (text) => {
                            if (text)
                              setShapes((s) => s.map((x) => (x.id === sh.id ? { ...x, text } : x)))
                          },
                        })
                      }}
                    />
                  )

                return null
              })}

              {/* Crop overlay — above annotations, only while crop tool is active */}
              {tool === 'crop' &&
                croppedRegion &&
                image &&
                (() => {
                  const { x, y, w, h } = croppedRegion
                  const iW = image.width,
                    iH = image.height
                  const sw = 1.5 / scale
                  const dash = [6 / scale, 3 / scale]
                  const corner = 6 / scale
                  return (
                    <>
                      <KonvaRect
                        x={0}
                        y={0}
                        width={iW}
                        height={y}
                        fill="rgba(0,0,0,0.45)"
                        listening={false}
                      />
                      <KonvaRect
                        x={0}
                        y={y + h}
                        width={iW}
                        height={iH - y - h}
                        fill="rgba(0,0,0,0.45)"
                        listening={false}
                      />
                      <KonvaRect
                        x={0}
                        y={y}
                        width={x}
                        height={h}
                        fill="rgba(0,0,0,0.45)"
                        listening={false}
                      />
                      <KonvaRect
                        x={x + w}
                        y={y}
                        width={iW - x - w}
                        height={h}
                        fill="rgba(0,0,0,0.45)"
                        listening={false}
                      />
                      <KonvaRect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        stroke="white"
                        strokeWidth={sw}
                        dash={dash}
                        listening={false}
                      />
                      {/* Corner handles */}
                      <KonvaRect
                        x={x}
                        y={y}
                        width={corner}
                        height={corner}
                        fill="white"
                        listening={false}
                      />
                      <KonvaRect
                        x={x + w - corner}
                        y={y}
                        width={corner}
                        height={corner}
                        fill="white"
                        listening={false}
                      />
                      <KonvaRect
                        x={x}
                        y={y + h - corner}
                        width={corner}
                        height={corner}
                        fill="white"
                        listening={false}
                      />
                      <KonvaRect
                        x={x + w - corner}
                        y={y + h - corner}
                        width={corner}
                        height={corner}
                        fill="white"
                        listening={false}
                      />
                    </>
                  )
                })()}

              <Transformer
                ref={trRef}
                rotateEnabled={false}
                keepRatio={shapes.find((s) => s.id === selectedId)?.type === 'text'}
                boundBoxFunc={(old, box) => (box.width < 5 || box.height < 5 ? old : box)}
              />
            </Group>
          </Layer>
        </Stage>

        {/* ── Crop overlay ───────────────────────────────────────────────────── */}
        {tool === 'crop' && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-lg border bg-background/95 shadow-lg backdrop-blur-sm px-3 py-1.5">
            {[['1:1', 1, 1], ['4:3', 4, 3], ['16:9', 16, 9]].map(([label, rW, rH]) => (
              <button
                key={label}
                onClick={() => applyRatio(rW, rH)}
                className="px-2 py-0.5 rounded text-[11px] font-medium text-muted-foreground hover:bg-muted transition-colors"
              >
                {label}
              </button>
            ))}
            {croppedRegion && croppedRegion.w > 0 && croppedRegion.h > 0 && (<>
              <div className="h-3 w-px bg-border shrink-0 mx-0.5" />
              <span className="text-[10px] text-muted-foreground tabular-nums whitespace-nowrap">
                {Math.round(croppedRegion.w)} × {Math.round(croppedRegion.h)} px
              </span>
              <div className="h-3 w-px bg-border shrink-0 mx-0.5" />
              <button
                onClick={() => setCropRect(null)}
                className="px-2 py-0.5 rounded text-[11px] font-medium text-muted-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={applyCrop}
                disabled={croppedRegion.w < 10 || croppedRegion.h < 10}
                className="px-3 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                Apply crop
              </button>
            </>)}
          </div>
        )}
      </div>

      {/* ── Export ─────────────────────────────────────────────────────────── */}
      {onInsert ? (
        <div className="shrink-0 border-t p-2 flex gap-1.5">
          <button
            onClick={onDiscard}
            className="flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleRetake}
            disabled={retaking}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', retaking && 'animate-spin')} />
            {retaking ? 'Capturing…' : 'Retake'}
          </button>
          <InsertButton getDataURL={() => getExportURL()} onInsert={onInsert} />
        </div>
      ) : (
        <div className="shrink-0 border-t p-2 flex gap-1.5">
          <button
            onClick={download}
            className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Save
          </button>
          <CopyButton getDataURL={() => getExportURL()} />
          <ShareButton
            getDataURL={() => getExportURL({ maxWidth: 920, mimeType: 'image/webp', quality: 0.6 })}
          />
        </div>
      )}
    </div>
  )
}
