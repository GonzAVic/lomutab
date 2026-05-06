import React from 'react'
import { Crosshair, Square, Copy, Check } from 'lucide-react'
import { cn } from '@/shared/utils'
import { usePageInspector } from './usePageInspector'
import { useState } from 'react'

function injectFont() {
  if (window.__lomuFontHandler) document.removeEventListener('mousemove', window.__lomuFontHandler)
  if (window.__lomuHighlightEl) {
    window.__lomuHighlightEl.style.outline = ''
    window.__lomuHighlightEl = null
  }
  let last = 0
  window.__lomuFontHandler = (e) => {
    const now = Date.now()
    if (now - last < 80) return
    last = now
    const el = e.target
    if (window.__lomuHighlightEl && window.__lomuHighlightEl !== el) {
      window.__lomuHighlightEl.style.outline = ''
    }
    el.style.outline = '2px solid #6366f1'
    el.style.outlineOffset = '1px'
    window.__lomuHighlightEl = el
    const s = window.getComputedStyle(el)
    chrome.runtime.sendMessage({
      type: 'LOMU_FONT',
      data: {
        tag: el.tagName.toLowerCase(),
        id: el.id || null,
        classes: Array.from(el.classList).slice(0, 4).join(' ') || null,
        fontFamily: s.fontFamily.split(',')[0].replace(/['"]/g, '').trim(),
        fontFamilyFull: s.fontFamily,
        fontSize: s.fontSize,
        fontWeight: s.fontWeight,
        lineHeight: s.lineHeight,
        letterSpacing: s.letterSpacing,
        color: s.color,
        textAlign: s.textAlign,
        textTransform: s.textTransform,
        textDecoration: s.textDecorationLine,
      },
    })
  }
  document.addEventListener('mousemove', window.__lomuFontHandler)
}

function cleanupFont() {
  if (window.__lomuFontHandler) {
    document.removeEventListener('mousemove', window.__lomuFontHandler)
    window.__lomuFontHandler = null
  }
  if (window.__lomuHighlightEl) {
    window.__lomuHighlightEl.style.outline = ''
    window.__lomuHighlightEl = null
  }
}

function Row({ label, value, mono }) {
  const [copied, setCopied] = useState(false)
  if (!value || value === 'none' || value === 'normal') return null
  function copy() {
    navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }
  return (
    <div className="group flex items-center justify-between gap-2 py-1.5 border-b last:border-0">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground w-24 shrink-0">{label}</span>
      <span className={cn('flex-1 text-xs truncate', mono && 'font-mono')}>{value}</span>
      <button onClick={copy} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
      </button>
    </div>
  )
}

export default function FontInspector({ tabId }) {
  const { active, data, start, stop } = usePageInspector({
    tabId,
    messageType: 'LOMU_FONT',
    injectFn: injectFont,
    cleanupFn: cleanupFont,
  })

  const isRestricted = !tabId
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Font Inspector</p>
          <p className="text-[10px] text-muted-foreground">Hover over any element</p>
        </div>
        <button
          onClick={active ? stop : start}
          disabled={isRestricted}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
            active
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground',
            isRestricted && 'opacity-40 cursor-not-allowed'
          )}
        >
          {active ? <Square className="h-3.5 w-3.5" /> : <Crosshair className="h-3.5 w-3.5" />}
          {active ? 'Stop' : 'Inspect'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2">
        {!data && (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs text-muted-foreground text-center">
              {active ? 'Move your cursor over any element on the page' : 'Click Inspect to start'}
            </p>
          </div>
        )}
        {data && (
          <div className="space-y-0">
            <div className="mb-3 rounded-lg bg-muted/50 border px-2.5 py-2 font-mono text-[10px] leading-relaxed break-all">
              <span className="text-violet-500 font-bold">{data.tag}</span>
              {data.id && <span className="text-amber-500">#{data.id}</span>}
              {data.classes && <span className="text-muted-foreground">{data.classes.split(' ').map(c => `.${c}`).join('')}</span>}
              <div className="flex items-center gap-1.5 mt-1.5">
                <div className="h-3 w-3 rounded-sm border shrink-0" style={{ background: data.color }} title={data.color} />
                <span className="text-muted-foreground">{data.color}</span>
              </div>
            </div>
            <Row label="Font" value={data.fontFamily} mono />
            <Row label="Full stack" value={data.fontFamilyFull} mono />
            <Row label="Size" value={data.fontSize} mono />
            <Row label="Weight" value={data.fontWeight} mono />
            <Row label="Line height" value={data.lineHeight} mono />
            <Row label="Letter space" value={data.letterSpacing} mono />
            <Row label="Color" value={data.color} mono />
            <Row label="Align" value={data.textAlign} />
            <Row label="Transform" value={data.textTransform} />
            <Row label="Decoration" value={data.textDecoration} />
          </div>
        )}
      </div>
    </div>
  )
}
