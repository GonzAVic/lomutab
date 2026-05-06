import React, { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Copy, Check, Image } from 'lucide-react'
import { cn } from '@/shared/utils'
import { inspectPage } from './usePageInspector'

function readMeta() {
  function get(sel) {
    return document.querySelector(sel)?.content
      || document.querySelector(sel)?.getAttribute('content')
      || null
  }
  const ogImage = get('meta[property="og:image"]')
  return {
    title: document.title,
    description: get('meta[name="description"]'),
    ogTitle: get('meta[property="og:title"]'),
    ogDescription: get('meta[property="og:description"]'),
    ogImage,
    ogType: get('meta[property="og:type"]'),
    twitterCard: get('meta[name="twitter:card"]'),
    twitterTitle: get('meta[name="twitter:title"]'),
    canonical: document.querySelector('link[rel="canonical"]')?.href || null,
    robots: get('meta[name="robots"]'),
    viewport: get('meta[name="viewport"]'),
    charset: document.characterSet,
    lang: document.documentElement.lang || null,
  }
}

function CopyRow({ label, value }) {
  const [copied, setCopied] = useState(false)
  if (!value) return null
  function copy() {
    navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }
  return (
    <div className="group flex items-start gap-2 py-1.5 border-b last:border-0">
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground w-20 shrink-0 pt-px">{label}</span>
      <span className="flex-1 text-xs break-all leading-relaxed">{value}</span>
      <button onClick={copy} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-px">
        {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
      </button>
    </div>
  )
}

export default function MetaInspector({ tabId, currentTab }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetch = useCallback(async () => {
    if (!tabId) return
    setLoading(true)
    const result = await inspectPage(tabId, readMeta)
    setData(result)
    setLoading(false)
  }, [tabId])

  useEffect(() => { fetch() }, [fetch])

  const isRestricted = currentTab?.url?.startsWith('chrome://')

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
        <div>
          <p className="text-xs font-medium">Meta Inspector</p>
          <p className="text-[10px] text-muted-foreground">SEO & social tags</p>
        </div>
        <button
          onClick={fetch}
          disabled={loading || isRestricted}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium bg-muted text-muted-foreground hover:bg-accent hover:text-foreground transition-colors disabled:opacity-40"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Refresh
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2">
        {isRestricted && (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs text-muted-foreground text-center">Not available on Chrome pages</p>
          </div>
        )}
        {!isRestricted && !data && !loading && (
          <div className="flex h-full items-center justify-center">
            <p className="text-xs text-muted-foreground">No data — navigate to a page first</p>
          </div>
        )}
        {data && !isRestricted && (
          <div className="space-y-0">
            {/* OG Image preview */}
            {data.ogImage && (
              <div className="mb-3 overflow-hidden rounded-md border">
                <img src={data.ogImage} alt="OG" className="w-full object-cover max-h-28" onError={(e) => e.target.parentElement.remove()} />
              </div>
            )}
            <CopyRow label="Title" value={data.title} />
            <CopyRow label="Description" value={data.description} />
            <CopyRow label="OG Title" value={data.ogTitle} />
            <CopyRow label="OG Desc" value={data.ogDescription} />
            <CopyRow label="OG Type" value={data.ogType} />
            <CopyRow label="Twitter" value={data.twitterCard} />
            <CopyRow label="TW Title" value={data.twitterTitle} />
            <CopyRow label="Canonical" value={data.canonical} />
            <CopyRow label="Robots" value={data.robots} />
            <CopyRow label="Viewport" value={data.viewport} />
            <CopyRow label="Lang" value={data.lang} />
            <CopyRow label="Charset" value={data.charset} />
          </div>
        )}
      </div>
    </div>
  )
}
