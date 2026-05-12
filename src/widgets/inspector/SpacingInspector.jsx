import React from 'react'
import { Crosshair, Square } from 'lucide-react'
import { cn } from '@/shared/utils'
import { usePageInspector } from './usePageInspector'

function injectSpacing() {
  if (window.__lomuSpacingHandler) document.removeEventListener('mousemove', window.__lomuSpacingHandler)

  let overlay = document.getElementById('__lomu_overlay')
  if (!overlay) {
    overlay = document.createElement('div')
    overlay.id = '__lomu_overlay'
    overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;overflow:hidden;'
    document.body.appendChild(overlay)
  }

  function pf(v) { return parseFloat(v) || 0 }

  function layer(color, left, top, width, height) {
    const d = document.createElement('div')
    d.style.cssText = `position:absolute;background:${color};left:${left}px;top:${top}px;width:${Math.max(0,width)}px;height:${Math.max(0,height)}px;box-sizing:border-box;`
    return d
  }

  let last = 0
  window.__lomuSpacingHandler = (e) => {
    const now = Date.now()
    if (now - last < 80) return
    last = now
    const el = e.target
    if (el === overlay || overlay.contains(el)) return

    const s = window.getComputedStyle(el)
    const r = el.getBoundingClientRect()

    const mt = pf(s.marginTop), mr = pf(s.marginRight), mb = pf(s.marginBottom), ml = pf(s.marginLeft)
    const bt = pf(s.borderTopWidth), br = pf(s.borderRightWidth), bb = pf(s.borderBottomWidth), bl = pf(s.borderLeftWidth)
    const pt = pf(s.paddingTop), pr = pf(s.paddingRight), pb = pf(s.paddingBottom), pl = pf(s.paddingLeft)

    overlay.innerHTML = ''
    // margin (orange)
    overlay.appendChild(layer('rgba(246,173,85,0.25)', r.left - ml, r.top - mt, r.width + ml + mr, r.height + mt + mb))
    // border (yellow)
    overlay.appendChild(layer('rgba(253,224,71,0.25)', r.left, r.top, r.width, r.height))
    // padding (green)
    overlay.appendChild(layer('rgba(134,239,172,0.25)', r.left + bl, r.top + bt, r.width - bl - br, r.height - bt - bb))
    // content (blue)
    overlay.appendChild(layer('rgba(147,197,253,0.35)', r.left + bl + pl, r.top + bt + pt, r.width - bl - br - pl - pr, r.height - bt - bb - pt - pb))

    chrome.runtime.sendMessage({
      type: 'LOMU_SPACING',
      data: {
        tag: el.tagName.toLowerCase(),
        id: el.id || null,
        classes: Array.from(el.classList).slice(0, 4).join(' ') || null,
        width: Math.round(r.width),
        height: Math.round(r.height),
        display: s.display,
        position: s.position,
        mt: s.marginTop, mr: s.marginRight, mb: s.marginBottom, ml: s.marginLeft,
        pt: s.paddingTop, pr: s.paddingRight, pb: s.paddingBottom, pl: s.paddingLeft,
        bt: s.borderTopWidth, br: s.borderRightWidth, bb: s.borderBottomWidth, bl: s.borderLeftWidth,
        borderRadius: s.borderRadius,
        gap: s.gap,
      },
    })
  }
  document.addEventListener('mousemove', window.__lomuSpacingHandler)
}

function cleanupSpacing() {
  if (window.__lomuSpacingHandler) {
    document.removeEventListener('mousemove', window.__lomuSpacingHandler)
    window.__lomuSpacingHandler = null
  }
  const overlay = document.getElementById('__lomu_overlay')
  if (overlay) overlay.remove()
}

function px(v) { return v === '0px' ? '0' : v }

function BoxModel({ d }) {
  return (
    <div className="font-mono text-[9px] select-none">
      {/* Margin layer */}
      <div className="rounded bg-orange-100 dark:bg-orange-950/40 p-2 relative">
        <span className="absolute top-1 left-2 text-orange-600 dark:text-orange-400 uppercase tracking-wide font-sans text-[8px]">margin</span>
        <div className="flex justify-center mt-3 text-orange-600 dark:text-orange-400">{px(d.mt)}</div>
        <div className="flex items-stretch gap-0">
          <div className="flex items-center px-2 text-orange-600 dark:text-orange-400">{px(d.ml)}</div>
          {/* Border layer */}
          <div className="flex-1 rounded bg-yellow-100 dark:bg-yellow-950/40 p-1.5 relative">
            <span className="absolute top-0.5 left-1.5 text-yellow-600 dark:text-yellow-400 uppercase tracking-wide font-sans text-[8px]">border</span>
            <div className="flex justify-center mt-3 text-yellow-600 dark:text-yellow-400">{px(d.bt)}</div>
            <div className="flex items-stretch gap-0">
              <div className="flex items-center px-1 text-yellow-600 dark:text-yellow-400">{px(d.bl)}</div>
              {/* Padding layer */}
              <div className="flex-1 rounded bg-green-100 dark:bg-green-950/40 p-1.5 relative">
                <span className="absolute top-0.5 left-1.5 text-green-600 dark:text-green-400 uppercase tracking-wide font-sans text-[8px]">padding</span>
                <div className="flex justify-center mt-3 text-green-600 dark:text-green-400">{px(d.pt)}</div>
                <div className="flex items-stretch gap-0">
                  <div className="flex items-center px-1 text-green-600 dark:text-green-400">{px(d.pl)}</div>
                  {/* Content */}
                  <div className="flex-1 rounded bg-blue-100 dark:bg-blue-950/40 flex items-center justify-center py-3">
                    <span className="text-blue-700 dark:text-blue-300 font-bold text-[11px]">{d.width} × {d.height}</span>
                  </div>
                  <div className="flex items-center px-1 text-green-600 dark:text-green-400">{px(d.pr)}</div>
                </div>
                <div className="flex justify-center text-green-600 dark:text-green-400">{px(d.pb)}</div>
              </div>
              <div className="flex items-center px-1 text-yellow-600 dark:text-yellow-400">{px(d.br)}</div>
            </div>
            <div className="flex justify-center text-yellow-600 dark:text-yellow-400">{px(d.bb)}</div>
          </div>
          <div className="flex items-center px-2 text-orange-600 dark:text-orange-400">{px(d.mr)}</div>
        </div>
        <div className="flex justify-center text-orange-600 dark:text-orange-400">{px(d.mb)}</div>
      </div>
    </div>
  )
}

export default function SpacingInspector({ tabId }) {
  const { active, data, start, stop } = usePageInspector({
    tabId,
    messageType: 'LOMU_SPACING',
    injectFn: injectSpacing,
    cleanupFn: cleanupSpacing,
  })

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Spacing Inspector</p>
          <p className="text-[10px] text-muted-foreground">Hover over any element</p>
        </div>
        <button
          onClick={active ? stop : start}
          disabled={!tabId}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
            active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent hover:text-foreground',
            !tabId && 'opacity-40 cursor-not-allowed'
          )}
        >
          {active ? <Square className="h-3.5 w-3.5" /> : <Crosshair className="h-3.5 w-3.5" />}
          {active ? 'Stop' : 'Inspect'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {!data ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs text-muted-foreground text-center">
              {active ? 'Move your cursor over any element' : 'Click Inspect to start'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg bg-muted/50 border px-2.5 py-2 font-mono text-[10px] leading-relaxed break-all">
              <span className="text-amber-500 font-bold">{data.tag}</span>
              {data.id && <span className="text-violet-500">#{data.id}</span>}
              {data.classes && <span className="text-muted-foreground">{data.classes.split(' ').map(c => `.${c}`).join('')}</span>}
              <div className="mt-1 text-muted-foreground font-sans">
                {data.display} · {data.position}{data.gap && data.gap !== '0px' ? ` · gap ${data.gap}` : ''}
              </div>
            </div>
            <BoxModel d={data} />
          </div>
        )}
      </div>
    </div>
  )
}
