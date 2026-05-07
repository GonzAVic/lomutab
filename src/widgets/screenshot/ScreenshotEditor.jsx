import React, { useState, useRef, useEffect } from 'react'
import { Stage, Layer, Image as KonvaImage, Arrow as KonvaArrow, Text as KonvaText, Rect as KonvaRect, Transformer } from 'react-konva'
import { MousePointer2, ArrowUpRight, Type, Square, EyeOff, Undo2, Download, Copy, Check } from 'lucide-react'
import { cn } from '@/shared/utils'

const TOOLS = [
  { id: 'select', icon: MousePointer2, label: 'Select' },
  { id: 'arrow', icon: ArrowUpRight, label: 'Arrow' },
  { id: 'text', icon: Type, label: 'Text' },
  { id: 'rect', icon: Square, label: 'Highlight' },
  { id: 'redact', icon: EyeOff, label: 'Redact' },
]

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#ffffff']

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

export default function ScreenshotEditor({ dataURL }) {
  const image = useKonvaImage(dataURL)
  const [tool, setTool] = useState('arrow')
  const [color, setColor] = useState('#ef4444')
  const [shapes, setShapes] = useState([])
  const [past, setPast] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [stageWidth, setStageWidth] = useState(320)

  const stageRef = useRef()
  const trRef = useRef()
  const containerRef = useRef()
  const drawing = useRef(false)
  const activeId = useRef(null)
  const textareaRef = useRef(null)

  // Measure container width → drives stage display size
  useEffect(() => {
    if (!containerRef.current) return
    const obs = new ResizeObserver(([e]) => setStageWidth(Math.floor(e.contentRect.width)))
    obs.observe(containerRef.current)
    return () => obs.disconnect()
  }, [])

  // scale = how many display pixels per natural pixel
  const scale = image ? stageWidth / image.width : 1
  const stageHeight = image ? Math.round(image.height * scale) : 200

  // Sync transformer to selected node
  useEffect(() => {
    if (!trRef.current || !stageRef.current) return
    const node = selectedId ? stageRef.current.findOne(`#${selectedId}`) : null
    trRef.current.nodes(node ? [node] : [])
    trRef.current.getLayer()?.batchDraw()
  }, [selectedId, shapes])

  // Delete key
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

  function pushHistory() {
    setPast(p => [...p.slice(-30), shapes])
  }

  function undo() {
    if (!past.length) return
    setShapes(past[past.length - 1])
    setPast(p => p.slice(0, -1))
    setSelectedId(null)
  }

  // Returns pointer position in NATURAL image coordinates.
  // getRelativePointerPosition accounts for stage scaleX/scaleY automatically.
  function getNaturalPos() {
    return stageRef.current?.getRelativePointerPosition() ?? { x: 0, y: 0 }
  }

  function handleMouseDown(e) {
    if (tool === 'select') {
      if (e.target === stageRef.current) setSelectedId(null)
      return
    }
    if (tool === 'text') return
    removeTextarea()

    pushHistory()
    drawing.current = true
    const pos = getNaturalPos()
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
    const pos = getNaturalPos()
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
    const displayX = naturalX * scale
    const displayY = naturalY * scale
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
    const pos = getNaturalPos()
    spawnTextarea({
      naturalX: pos.x,
      naturalY: pos.y,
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

  // Drag end: e.target.position() is in stage (natural) coords because stage is scaled
  function updatePos(id, e) {
    const { x, y } = e.target.position()
    setShapes(s => s.map(sh => sh.id === id ? { ...sh, x, y } : sh))
  }

  function getExportURL() {
    if (!stageRef.current || !image) return Promise.resolve(null)
    const prevSelected = selectedId
    setSelectedId(null)
    return new Promise(resolve => {
      setTimeout(() => {
        // pixelRatio = natural / display → exports at original screenshot resolution
        const url = stageRef.current.toDataURL({ pixelRatio: image.width / stageWidth })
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
      a.download = `annotated-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`
      a.click()
    })
  }

  const draggable = tool === 'select'

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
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

      {/* Canvas — stage is sized in display pixels, scaled so content is in natural coords */}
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
            {image && (
              <KonvaImage
                image={image}
                width={image.width}
                height={image.height}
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
                      naturalX: sh.x,
                      naturalY: sh.y,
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
          </Layer>
        </Stage>
      </div>

      {/* Export */}
      <div className="shrink-0 border-t p-2 flex gap-2">
        <button
          onClick={download}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </button>
        <CopyButton getDataURL={getExportURL} />
      </div>
    </div>
  )
}
