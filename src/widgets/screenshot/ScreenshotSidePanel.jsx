import React, { useState, useEffect, useCallback } from 'react'
import { Camera, Download, Copy, Check, Trash2 } from 'lucide-react'
import { cn } from '@/shared/utils'

function useScreenshot() {
  const [dataURL, setDataURL] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [error, setError] = useState(null)

  // Load latest screenshot from session storage on mount
  useEffect(() => {
    chrome.storage.session.get(['lomu_screenshot'], (data) => {
      if (data.lomu_screenshot) setDataURL(data.lomu_screenshot)
    })

    const listener = (changes) => {
      if (changes.lomu_screenshot?.newValue) {
        setDataURL(changes.lomu_screenshot.newValue)
      }
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [])

  const capture = useCallback(() => {
    setCapturing(true)
    setError(null)
    chrome.runtime.sendMessage({ type: 'LOMU_SCREENSHOT' }, (res) => {
      setCapturing(false)
      if (!res?.ok) setError('Could not capture — try clicking on the page first.')
    })
  }, [])

  const clear = useCallback(() => {
    setDataURL(null)
    chrome.storage.session.remove(['lomu_screenshot'])
  }, [])

  return { dataURL, capturing, error, capture, clear }
}

function CopyImageButton({ dataURL }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      const res = await fetch(dataURL)
      const blob = await res.blob()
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

export default function ScreenshotSidePanel() {
  const { dataURL, capturing, error, capture, clear } = useScreenshot()

  function download() {
    if (!dataURL) return
    const a = document.createElement('a')
    a.href = dataURL
    a.download = `screenshot-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`
    a.click()
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Screenshot</p>
          <p className="text-[10px] text-muted-foreground">Capture the visible viewport</p>
        </div>
        {dataURL && (
          <button
            onClick={clear}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
            title="Clear"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Preview */}
      <div className="flex-1 overflow-y-auto">
        {dataURL ? (
          <div className="p-3 flex flex-col gap-3">
            {/* Image preview */}
            <div className="rounded-lg overflow-hidden border bg-muted/30">
              <img
                src={dataURL}
                alt="Screenshot"
                className="w-full h-auto block"
                style={{ maxHeight: '280px', objectFit: 'cover', objectPosition: 'top' }}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={download}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
              <CopyImageButton dataURL={dataURL} />
            </div>

            {/* Phase 2 placeholder */}
            <button
              disabled
              className="w-full rounded-lg border border-dashed py-2.5 text-xs text-muted-foreground/50 cursor-not-allowed"
            >
              ✏ Editor — coming soon
            </button>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="rounded-2xl border bg-muted/30 p-5">
              <Camera className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <div>
              <p className="text-xs font-medium mb-1">No screenshot yet</p>
              <p className="text-[10px] text-muted-foreground">
                Click Capture to take a screenshot of the current tab
              </p>
            </div>
            {error && (
              <p className="text-[10px] text-destructive px-2">{error}</p>
            )}
          </div>
        )}
      </div>

      {/* Capture button */}
      <div className="shrink-0 border-t p-3">
        <button
          onClick={capture}
          disabled={capturing}
          className={cn(
            'w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors',
            capturing
              ? 'bg-muted text-muted-foreground cursor-not-allowed'
              : 'bg-primary text-primary-foreground hover:bg-primary/90'
          )}
        >
          <Camera className={cn('h-4 w-4', capturing && 'animate-pulse')} />
          {capturing ? 'Capturing…' : 'Capture screenshot'}
        </button>
      </div>
    </div>
  )
}
