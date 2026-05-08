import React, { useState, useRef, useEffect } from 'react'
import {
  Stage, Layer, Group,
  Image as KonvaImage, Arrow as KonvaArrow, Text as KonvaText,
  Rect as KonvaRect, Circle as KonvaCircle, Transformer,
} from 'react-konva'
import { MousePointer2, ArrowUpRight, Type, Square, EyeOff, Undo2, Download, Copy, Check, Monitor, Share2 } from 'lucide-react'
import { cn } from '@/shared/utils'

const TOOLS = [
  { id: 'select', icon: MousePointer2, label: 'Select' },
  { id: 'arrow',  icon: ArrowUpRight,  label: 'Arrow' },
  { id: 'text',   icon: Type,          label: 'Text' },
  { id: 'rect',   icon: Square,        label: 'Highlight' },
  { id: 'redact', icon: EyeOff,        label: 'Redact' },
]

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#ffffff']

const BG_PRESETS = [
  { id: 'white',       name: 'White',       dir: [0,0,0,1], stops: [0,'#f1f5f9',1,'#e2e8f0'], css: 'linear-gradient(180deg,#f1f5f9,#e2e8f0)' },
  { id: 'dark',        name: 'Dark',        dir: [0,0,0,1], stops: [0,'#18181b',1,'#27272a'], css: 'linear-gradient(180deg,#18181b,#27272a)' },
  { id: 'slate',       name: 'Slate',       dir: [0,0,1,1], stops: [0,'#334155',1,'#0f172a'], css: 'linear-gradient(135deg,#334155,#0f172a)' },
  { id: 'purple-pink', name: 'Purple-Pink', dir: [0,0,1,1], stops: [0,'#7c3aed',1,'#ec4899'], css: 'linear-gradient(135deg,#7c3aed,#ec4899)' },
  { id: 'blue-purple', name: 'Blue-Purple', dir: [0,0,1,1], stops: [0,'#3b82f6',1,'#8b5cf6'], css: 'linear-gradient(135deg,#3b82f6,#8b5cf6)' },
  { id: 'indigo-sky',  name: 'Indigo-Sky',  dir: [0,0,0,1], stops: [0,'#4f46e5',1,'#0ea5e9'], css: 'linear-gradient(180deg,#4f46e5,#0ea5e9)' },
  { id: 'green-teal',  name: 'Green-Teal',  dir: [0,0,1,1], stops: [0,'#22c55e',1,'#14b8a6'], css: 'linear-gradient(135deg,#22c55e,#14b8a6)' },
  { id: 'orange-red',  name: 'Orange-Red',  dir: [0,0,1,1], stops: [0,'#f97316',1,'#ef4444'], css: 'linear-gradient(135deg,#f97316,#ef4444)' },
  { id: 'rose-orange', name: 'Rose-Orange', dir: [0,0,0,1], stops: [0,'#f43f5e',1,'#f97316'], css: 'linear-gradient(180deg,#f43f5e,#f97316)' },
]

const PADDING_PRESETS = [
  { label: 'None', frac: 0    },
  { label: 'S',    frac: 0.06 },
  { label: 'M',    frac: 0.12 },
  { label: 'L',    frac: 0.20 },
]

// macOS traffic-light colors
const DOT_COLORS = ['#ff5f57', '#ffbd2e', '#28c840']

let uid = 0
function nextId() { return `s${++uid}` }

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
  const [state, setState] = useState('idle') // idle | sharing | done

  async function share() {
    setState('sharing')
    try {
      const dataURL = await getDataURL()
      if (!dataURL) { setState('idle'); return }
      // Convert to base64url (URL-safe: no +, /, =)
      const base64url = dataURL.split(',')[1]
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '')
      const url = `https://lomutab.com/share#img=${base64url}`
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

// Draws the macOS-style browser frame bar using Konva shapes.
// All coordinates are in natural image pixels (frameH units).
function BrowserFrameGroup({ image, frameH, frameDark, frameUrl }) {
  const bg        = frameDark ? '#1e1e1e' : '#e8e8e8'
  const urlBg     = frameDark ? '#3a3a3a' : '#ffffff'
  const urlColor  = frameDark ? '#999999' : '#666666'
  const frameR    = Math.round(frameH * 0.22)   // corner radius for frame top

  const dotR       = Math.round(frameH * 0.18)
  const dotSpacing = dotR * 2 + Math.round(frameH * 0.18)
  const dotX1      = Math.round(frameH * 0.55)
  const dotY       = Math.round(frameH / 2)

  const urlH    = Math.round(frameH * 0.50)
  const urlW    = Math.round(image.width * 0.36)
  const urlX    = Math.round((image.width - urlW) / 2)
  const urlY    = Math.round((frameH - urlH) / 2)
  const urlPad  = Math.round(urlH * 0.28)
  const urlFont = Math.round(urlH * 0.58)

  return (
    <Group listening={false}>
      {/* Frame background — top corners rounded, bottom flush with image */}
      <KonvaRect
        x={0} y={0}
        width={image.width}
        height={frameH + frameR}  /* overlap slightly to cover image's top corners */
        fill={bg}
        cornerRadius={[frameR, frameR, 0, 0]}
      />
      {/* Cover the overlap seam cleanly */}
      <KonvaRect x={0} y={frameH} width={image.width} height={frameR} fill={bg} />

      {/* Traffic-light dots */}
      {DOT_COLORS.map((c, i) => (
        <KonvaCircle
          key={c}
          x={dotX1 + i * dotSpacing}
          y={dotY}
          radius={dotR}
          fill={c}
        />
      ))}

      {/* URL bar */}
      <KonvaRect
        x={urlX} y={urlY}
        width={urlW} height={urlH}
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

export default function ScreenshotEditor({ dataURL }) {
  const image = useKonvaImage(dataURL)

  // Annotation state
  const [tool, setTool]         = useState('arrow')
  const [color, setColor]       = useState('#ef4444')
  const [shapes, setShapes]     = useState([])
  const [past, setPast]         = useState([])
  const [selectedId, setSelectedId] = useState(null)

  // Layout state
  const [stageWidth, setStageWidth] = useState(320)
  const [padFrac, setPadFrac]       = useState(0)
  const [bgId, setBgId]             = useState(null)

  // Frame state
  const [showFrame, setShowFrame] = useState(false)
  const [frameDark, setFrameDark] = useState(true)
  const [frameUrl, setFrameUrl]   = useState('')

  const stageRef     = useRef()
  const trRef        = useRef()
  const containerRef = useRef()
  const drawing      = useRef(false)
  const activeId     = useRef(null)
  const textareaRef  = useRef(null)

  // ── Derived layout (natural = unscaled pixels) ──────────────────────────────
  const padNat  = image && padFrac > 0 ? Math.round(image.width * padFrac) : 0
  const frameH  = showFrame && image   ? Math.round(image.width * 0.05)    : 0
  const canvasW = image ? image.width  + 2 * padNat           : stageWidth
  const canvasH = image ? image.height + 2 * padNat + frameH  : 200
  const scale   = stageWidth / Math.max(canvasW, 1)
  const stageHeight = Math.round(canvasH * scale)

  // Corner radius on image: rounded bottom only when frame is on, all corners otherwise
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

  useEffect(() => {
    function onKey(e) {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId && document.activeElement?.tagName !== 'TEXTAREA') {
        pushHistory()
        setShapes(s => s.filter(sh => sh.id !== selectedId))
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId])

  function pushHistory() { setPast(p => [...p.slice(-30), shapes]) }

  function undo() {
    if (!past.length) return
    setShapes(past[past.length - 1])
    setPast(p => p.slice(0, -1))
    setSelectedId(null)
  }

  // Pointer → image-relative natural coords.
  // Content group lives at (padNat, padNat + frameH) in stage space.
  function getImagePos() {
    const p = stageRef.current?.getRelativePointerPosition() ?? { x: 0, y: 0 }
    return { x: p.x - padNat, y: p.y - padNat - frameH }
  }

  function isInsideImage(pos) {
    if (!image) return false
    return pos.x >= 0 && pos.y >= 0 && pos.x <= image.width && pos.y <= image.height
  }

  function handleMouseDown(e) {
    if (tool === 'select') {
      if (e.target === stageRef.current) setSelectedId(null)
      return
    }
    if (tool === 'text') return
    removeTextarea()

    const pos = getImagePos()
    if (!isInsideImage(pos)) return

    pushHistory()
    drawing.current = true
    const id = nextId()
    activeId.current = id

    if (tool === 'arrow') {
      setShapes(s => [...s, { type: 'arrow', id, color, x: 0, y: 0, points: [pos.x, pos.y, pos.x, pos.y] }])
    } else {
      setShapes(s => [...s, { type: tool, id, color, x: pos.x, y: pos.y, width: 0, height: 0 }])
    }
  }

  function handleMouseMove() {
    if (!drawing.current || !activeId.current) return
    const pos = getImagePos()
    const id = activeId.current
    setShapes(s => s.map(sh => {
      if (sh.id !== id) return sh
      if (sh.type === 'arrow') {
        const pts = [...sh.points]
        pts[2] = pos.x; pts[3] = pos.y
        return { ...sh, points: pts }
      }
      return { ...sh, width: pos.x - sh.x, height: pos.y - sh.y }
    }))
  }

  function handleMouseUp() {
    if (!drawing.current) return
    drawing.current = false
    setShapes(s => s.filter(sh => {
      if (sh.id !== activeId.current) return true
      if (sh.type === 'arrow') {
        const dx = sh.points[2] - sh.points[0], dy = sh.points[3] - sh.points[1]
        return Math.abs(dx) > 4 || Math.abs(dy) > 4
      }
      return Math.abs(sh.width) > 4 && Math.abs(sh.height) > 4
    }))
    activeId.current = null
  }

  function spawnTextarea({ naturalX, naturalY, initialText = '', onCommit }) {
    removeTextarea()
    const stage = stageRef.current
    const container = stage.container().getBoundingClientRect()
    // naturalX/Y are image-relative; convert to display px via canvas offsets
    const displayX = (naturalX + padNat) * scale
    const displayY = (naturalY + padNat + frameH) * scale
    const displayFontSize = Math.max(12, Math.round(16 * scale))

    const ta = document.createElement('textarea')
    ta.value = initialText
    ta.style.cssText = [
      'position:fixed',
      `left:${container.left + displayX}px`,
      `top:${container.top + displayY}px`,
      'min-width:80px', 'min-height:24px',
      `font-size:${displayFontSize}px`, 'font-weight:700',
      `color:${color}`,
      'background:transparent',
      `border:1px dashed ${color}`,
      'outline:none', 'resize:both', 'overflow:hidden',
      'padding:2px 4px', 'border-radius:4px',
      'z-index:9999', 'font-family:sans-serif',
    ].join(';')
    document.body.appendChild(ta)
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
      if (e.key === 'Escape') { ta.value = initialText; ta.blur() }
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ta.blur() }
    })
  }

  function handleStageClick() {
    if (tool !== 'text') return
    const pos = getImagePos()
    if (!isInsideImage(pos)) return
    spawnTextarea({
      naturalX: pos.x, naturalY: pos.y,
      onCommit: (text) => {
        if (!text) return
        pushHistory()
        const id = nextId()
        setShapes(s => [...s, { type: 'text', id, color, x: pos.x, y: pos.y, text, fontSize: 16 }])
        setSelectedId(id)
      },
    })
  }

  function removeTextarea() {
    textareaRef.current?.dispatchEvent(new Event('blur'))
  }

  // Content group is at (padNat, padNat+frameH), so position() is already image-relative.
  function updatePos(id, e) {
    const { x, y } = e.target.position()
    setShapes(s => s.map(sh => sh.id === id ? { ...sh, x, y } : sh))
  }

  function getExportURL({ maxWidth = Infinity, mimeType = 'image/png', quality = 1 } = {}) {
    if (!stageRef.current || !image) return Promise.resolve(null)
    const prevSelected = selectedId
    setSelectedId(null)
    const pixelRatio = Math.min(canvasW, maxWidth) / stageWidth
    return new Promise(resolve => {
      setTimeout(() => {
        const url = stageRef.current.toDataURL({ pixelRatio, mimeType, quality })
        setSelectedId(prevSelected)
        resolve(url)
      }, 30)
    })
  }

  function download() {
    getExportURL().then(url => {
      if (!url) return
      const a = document.createElement('a')
      a.href = url
      a.download = `screenshot-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`
      a.click()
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

  const draggable  = tool === 'select'
  const activeBg   = BG_PRESETS.find(p => p.id === bgId) ?? null

  return (
    <div className="flex flex-col h-full">
      {/* ── Annotation toolbar ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 px-2 py-1.5 border-b shrink-0 flex-wrap">
        {TOOLS.map(t => (
          <button
            key={t.id}
            onClick={() => { setTool(t.id); removeTextarea() }}
            title={t.label}
            className={cn(
              'p-1.5 rounded-md transition-colors',
              tool === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
          </button>
        ))}

        <div className="mx-0.5 h-4 w-px bg-border shrink-0" />

        {COLORS.map(c => (
          <button
            key={c}
            onClick={() => setColor(c)}
            title={c}
            style={{ background: c, borderColor: color === c ? 'hsl(var(--foreground))' : 'transparent' }}
            className="h-4 w-4 rounded-full border-2 shrink-0 transition-transform hover:scale-110"
          />
        ))}

        <button
          onClick={undo}
          disabled={!past.length}
          title="Undo"
          className="ml-auto p-1.5 rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30 transition-colors shrink-0"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* ── Frame controls ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 px-2 py-1.5 border-b shrink-0 bg-muted/20">
        {/* Padding */}
        <span className="text-[10px] font-medium text-muted-foreground shrink-0 w-6">Pad</span>
        <div className="flex gap-0.5">
          {PADDING_PRESETS.map(p => (
            <button
              key={p.frac}
              onClick={() => { setPadFrac(p.frac); if (p.frac > 0 && bgId === null) setBgId(BG_PRESETS[0].id) }}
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

        {/* Transparent swatch */}
        <button
          onClick={() => setBgId(null)}
          title="No background"
          className={cn(
            'h-4 w-4 rounded-full border-2 shrink-0 transition-transform hover:scale-110',
            bgId === null ? 'border-foreground' : 'border-muted-foreground/30'
          )}
          style={{ background: 'repeating-conic-gradient(#ccc 0% 25%,#fff 0% 50%) 0 0/6px 6px' }}
        />

        {/* BG presets */}
        {BG_PRESETS.map(p => (
          <button
            key={p.id}
            onClick={() => handlePickBg(p.id)}
            title={p.name}
            style={{ background: p.css }}
            className={cn(
              'h-4 w-4 rounded-full border-2 shrink-0 transition-transform hover:scale-110',
              bgId === p.id ? 'border-foreground' : 'border-transparent'
            )}
          />
        ))}

        <div className="h-3 w-px bg-border mx-0.5 shrink-0" />

        {/* Frame toggle */}
        <button
          onClick={handleToggleFrame}
          title="Browser frame"
          className={cn(
            'flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors shrink-0',
            showFrame ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
          )}
        >
          <Monitor className="h-3 w-3" />
          Frame
        </button>
      </div>

      {/* ── Frame options row (shown when frame is on) ──────────────────────── */}
      {showFrame && (
        <div className="flex items-center gap-2 px-2 py-1.5 border-b shrink-0 bg-muted/10">
          {/* Dark / Light toggle */}
          <button
            onClick={() => setFrameDark(v => !v)}
            className="flex items-center gap-1 px-2 py-0.5 rounded border border-border text-[10px] font-medium text-muted-foreground hover:bg-muted transition-colors shrink-0"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border border-border"
              style={{ background: frameDark ? '#1e1e1e' : '#e8e8e8' }}
            />
            {frameDark ? 'Dark' : 'Light'}
          </button>

          {/* URL input */}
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
      <div ref={containerRef} className="flex-1 overflow-auto bg-checkerboard">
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
          style={{ cursor: tool === 'text' ? 'text' : tool === 'select' ? 'default' : 'crosshair', display: 'block' }}
        >
          <Layer>
            {/* Background gradient (full canvas) */}
            {activeBg && image && (
              <KonvaRect
                x={0} y={0}
                width={canvasW} height={canvasH}
                fillLinearGradientStartPoint={{ x: activeBg.dir[0] * canvasW, y: activeBg.dir[1] * canvasH }}
                fillLinearGradientEndPoint={{ x: activeBg.dir[2] * canvasW, y: activeBg.dir[3] * canvasH }}
                fillLinearGradientColorStops={activeBg.stops}
                listening={false}
              />
            )}

            {/* ── Browser frame (own Group at padNat, padNat) ── */}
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

            {/* ── Screenshot + annotations (Group at padNat, padNat+frameH) ── */}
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

              {shapes.map(sh => {
                const common = {
                  key: sh.id,
                  id: sh.id,
                  x: sh.x ?? 0,
                  y: sh.y ?? 0,
                  draggable,
                  onClick: () => draggable && setSelectedId(sh.id),
                  onDragEnd: (e) => updatePos(sh.id, e),
                }

                if (sh.type === 'arrow') return (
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

                if (sh.type === 'rect') return (
                  <KonvaRect
                    {...common}
                    width={sh.width}
                    height={sh.height}
                    stroke={sh.color}
                    strokeWidth={2 / scale}
                    fill={sh.color + '33'}
                  />
                )

                if (sh.type === 'redact') return (
                  <KonvaRect
                    {...common}
                    width={sh.width}
                    height={sh.height}
                    fill="#18181b"
                  />
                )

                if (sh.type === 'text') return (
                  <KonvaText
                    {...common}
                    text={sh.text}
                    fontSize={sh.fontSize}
                    fontStyle="bold"
                    fill={sh.color}
                    onDblClick={() => {
                      spawnTextarea({
                        naturalX: sh.x, naturalY: sh.y,
                        initialText: sh.text,
                        onCommit: (text) => {
                          if (text) setShapes(s => s.map(x => x.id === sh.id ? { ...x, text } : x))
                        },
                      })
                    }}
                  />
                )

                return null
              })}

              <Transformer
                ref={trRef}
                rotateEnabled={false}
                keepRatio={false}
                boundBoxFunc={(old, box) => (box.width < 5 || box.height < 5 ? old : box)}
              />
            </Group>
          </Layer>
        </Stage>
      </div>

      {/* ── Export ─────────────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t p-2 flex gap-1.5">
        <button
          onClick={download}
          className="flex flex-1 items-center justify-center gap-1 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          Save
        </button>
        <CopyButton getDataURL={() => getExportURL()} />
        <ShareButton getDataURL={() => getExportURL({ maxWidth: 640, mimeType: 'image/webp', quality: 0.70 })} />
      </div>
    </div>
  )
}
