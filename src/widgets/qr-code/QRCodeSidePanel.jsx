import React, { useState, useEffect, useRef, useCallback } from 'react'
import QRCode from 'qrcode'
import { RefreshCw, Download, Copy, Check } from 'lucide-react'
import { cn } from '@/shared/utils'

export default function QRCodeSidePanel({ currentTab }) {
  const [text, setText]     = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const canvasRef = useRef(null)
  const inputRef  = useRef(null)

  const generate = useCallback(async (value) => {
    if (!value || !canvasRef.current) return
    setLoading(true)
    try {
      await QRCode.toCanvas(canvasRef.current, value, {
        width: 220,
        margin: 2,
        color: { dark: '#0a0a0f', light: '#ffffff' },
      })
    } catch { /* invalid URL or empty */ }
    setLoading(false)
  }, [])

  // Auto-fill current tab URL on mount / tab change
  useEffect(() => {
    const url = currentTab?.url
    if (url && !url.startsWith('chrome://')) {
      setText(url)
      generate(url)
    }
  }, [currentTab?.url, generate])

  // Regenerate on input change (debounced)
  useEffect(() => {
    if (!text) return
    const t = setTimeout(() => generate(text), 400)
    return () => clearTimeout(t)
  }, [text, generate])

  function refresh() {
    const url = currentTab?.url
    if (url && !url.startsWith('chrome://')) {
      setText(url)
      generate(url)
    }
  }

  async function download() {
    if (!canvasRef.current) return
    const link = document.createElement('a')
    link.download = 'qr-code.png'
    link.href = canvasRef.current.toDataURL('image/png')
    link.click()
  }

  async function copyImage() {
    if (!canvasRef.current) return
    canvasRef.current.toBlob(async (blob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      } catch {}
    })
  }

  const hasQR = !!text

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">QR Code</p>
          <p className="text-[10px] text-muted-foreground">Generate from URL or text</p>
        </div>
        <button
          onClick={refresh}
          disabled={!currentTab?.url || currentTab.url.startsWith('chrome://')}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium bg-muted text-muted-foreground hover:bg-accent hover:text-foreground transition-colors disabled:opacity-40"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Current tab
        </button>
      </div>

      {/* QR canvas */}
      <div className="flex items-center justify-center py-6 shrink-0">
        <div className={cn('rounded-xl border p-3 transition-opacity', !hasQR && 'opacity-0')}>
          <canvas ref={canvasRef} />
        </div>
      </div>

      {/* Actions */}
      {hasQR && (
        <div className="flex gap-2 px-4 shrink-0">
          <button
            onClick={download}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </button>
          <button
            onClick={copyImage}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied!' : 'Copy image'}
          </button>
        </div>
      )}

      {/* Text input */}
      <div className="px-4 py-4 mt-auto border-t">
        <p className="text-[10px] text-muted-foreground mb-1.5">Custom text or URL</p>
        <textarea
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste any URL or text…"
          rows={2}
          className="w-full resize-none rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground/50"
        />
      </div>
    </div>
  )
}
