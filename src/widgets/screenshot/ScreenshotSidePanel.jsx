import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react'
import { Camera, Upload, ImageIcon, Maximize2 } from 'lucide-react'
import { cn } from '@/shared/utils'

const ScreenshotEditor = lazy(() => import('./ScreenshotEditor'))

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('Not an image')); return }
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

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

  const captureFullPage = useCallback(() => {
    setCapturing(true)
    setError(null)
    chrome.runtime.sendMessage({ type: 'LOMU_FULL_PAGE' }, (res) => {
      setCapturing(false)
      if (chrome.runtime.lastError || !res?.ok) {
        setError(res?.error || 'Could not capture full page — try clicking on the page first.')
        return
      }
      setDataURL(res.dataURL)
    })
  }, [])

  const openFromFile = useCallback(async (file) => {
    setError(null)
    try {
      const url = await fileToDataURL(file)
      setDataURL(url)
    } catch {
      setError('Could not read that file — please use a PNG, JPG or WebP image.')
    }
  }, [])

  const clear = useCallback(() => {
    setDataURL(null)
    chrome.storage.session.remove(['lomu_screenshot'])
  }, [])

  return { dataURL, capturing, error, capture, captureFullPage, openFromFile, clear }
}

export default function ScreenshotSidePanel({ currentTab }) {
  const { dataURL, capturing, error, capture, captureFullPage, openFromFile, clear } = useScreenshot()
  const fileInputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const dragCounter = useRef(0)

  // Drag & drop handlers — whole panel listens so the drop target feels large
  function onDragEnter(e) {
    e.preventDefault()
    dragCounter.current++
    if (e.dataTransfer.types.includes('Files')) setDragging(true)
  }
  function onDragLeave() {
    dragCounter.current--
    if (dragCounter.current === 0) setDragging(false)
  }
  function onDragOver(e) { e.preventDefault() }
  function onDrop(e) {
    e.preventDefault()
    dragCounter.current = 0
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) openFromFile(file)
  }

  function onFileChange(e) {
    const file = e.target.files?.[0]
    if (file) openFromFile(file)
    e.target.value = ''
  }

  return (
    <div
      className="flex h-full flex-col"
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />

      {/* Drag overlay */}
      {dragging && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-primary bg-primary/10 backdrop-blur-sm pointer-events-none">
          <ImageIcon className="h-8 w-8 text-primary" />
          <p className="text-sm font-medium text-primary">Drop image to open</p>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2 border-b shrink-0">
        <p className="text-xs font-medium">Screenshot</p>
        <p className="text-[10px] text-muted-foreground">
          {dataURL ? 'Annotate and export' : 'Capture, open or drop an image'}
        </p>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {dataURL ? (
          <Suspense fallback={<div className="flex-1 flex items-center justify-center text-xs text-muted-foreground">Loading editor…</div>}>
            <ScreenshotEditor dataURL={dataURL} onDiscard={clear} defaultFrameUrl={currentTab?.url ?? ''} />
          </Suspense>
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="rounded-2xl border-2 border-dashed border-muted-foreground/20 bg-muted/20 p-6 transition-colors group-hover:border-primary/30">
              <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <div>
              <p className="text-xs font-medium mb-1">Drop an image or click to open</p>
              <p className="text-[10px] text-muted-foreground">
                PNG, JPG, WebP · or capture the current tab below
              </p>
            </div>
            {error && <p className="text-[10px] text-destructive px-2">{error}</p>}
          </div>
        )}
      </div>

      {/* Footer — hidden while editor is active (discard first to get back here) */}
      {!dataURL && <div className="shrink-0 border-t p-3 flex gap-2">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <Upload className="h-4 w-4" />
          Open
        </button>
        <button
          onClick={capture}
          disabled={capturing}
          className={cn(
            'flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors',
            capturing
              ? 'bg-muted text-muted-foreground cursor-not-allowed'
              : 'bg-primary text-primary-foreground hover:bg-primary/90'
          )}
        >
          <Camera className={cn('h-4 w-4', capturing && 'animate-pulse')} />
          {capturing ? 'Capturing…' : 'Capture'}
        </button>
        <button
          onClick={captureFullPage}
          disabled={capturing}
          className={cn(
            'flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium border border-input transition-colors',
            capturing
              ? 'bg-muted text-muted-foreground cursor-not-allowed'
              : 'bg-background hover:bg-accent hover:text-accent-foreground'
          )}
        >
          <Maximize2 className={cn('h-4 w-4', capturing && 'animate-pulse')} />
          Full page
        </button>
      </div>}
    </div>
  )
}
