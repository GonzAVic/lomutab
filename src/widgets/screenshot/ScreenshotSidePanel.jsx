import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { Camera } from 'lucide-react'
import { cn } from '@/shared/utils'

const ScreenshotEditor = lazy(() => import('./ScreenshotEditor'))

function useScreenshot() {
  const [dataURL, setDataURL] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    chrome.storage.session.get(['lomu_screenshot'], (data) => {
      if (data.lomu_screenshot) setDataURL(data.lomu_screenshot)
    })

    const listener = (changes) => {
      if (changes.lomu_screenshot?.newValue) {
        setDataURL(changes.lomu_screenshot.newValue)
        setError(null)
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

export default function ScreenshotSidePanel() {
  const { dataURL, capturing, error, capture, clear } = useScreenshot()

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Screenshot</p>
          <p className="text-[10px] text-muted-foreground">
            {dataURL ? 'Annotate and export' : 'Capture the visible viewport'}
          </p>
        </div>
        {dataURL && (
          <button
            onClick={clear}
            className="rounded-lg px-2 py-1 text-[10px] text-muted-foreground hover:bg-muted hover:text-destructive transition-colors"
            title="Discard screenshot"
          >
            Discard
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {dataURL ? (
          <Suspense fallback={<div className="flex-1 flex items-center justify-center text-xs text-muted-foreground">Loading editor…</div>}>
            <ScreenshotEditor dataURL={dataURL} />
          </Suspense>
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
            {error && <p className="text-[10px] text-destructive px-2">{error}</p>}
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
          {capturing ? 'Capturing…' : dataURL ? 'Retake screenshot' : 'Capture screenshot'}
        </button>
      </div>
    </div>
  )
}
