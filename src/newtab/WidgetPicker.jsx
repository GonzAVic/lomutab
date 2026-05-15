import React, { useState, useEffect, useRef } from 'react'
import * as Icons from 'lucide-react'
import { WIDGET_REGISTRY } from '../widgets/registry'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ProBadge } from '@/shared/ProGate'
import { isProFeature, PLANS } from '@/shared/plans'
import { usePro } from '@/shared/ProContext'
import { Lock, Zap } from 'lucide-react'

const CATEGORIES = ['all', 'utilities', 'productivity', 'info']

export default function WidgetPicker({ open, onOpenChange, onAdd, gridFull }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const { isPro } = usePro()
  const searchRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => searchRef.current?.focus(), 80)
    return () => clearTimeout(t)
  }, [open])

  const filtered = WIDGET_REGISTRY.filter((w) => {
    if (!w.component) return false          // side-panel-only widgets have no grid component
    const q = search.toLowerCase()
    const matchesSearch = w.name.toLowerCase().includes(q) || w.description.toLowerCase().includes(q)
    const matchesCategory = category === 'all' || w.category === category
    return matchesSearch && matchesCategory
  })

  function handleAdd(widgetId) {
    if (isProFeature(`widget:${widgetId}`) && !isPro) {
      const url = PLANS.pro.lemonsqueezy.storeUrl
      if (url) window.open(url, '_blank')
      return
    }
    if (gridFull) return
    onAdd(widgetId)
    onOpenChange(false)
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent
        showHandle={false}
        className="inset-x-auto inset-y-0 right-0 mt-0 h-full w-96 rounded-none rounded-l-[10px] border-l flex flex-col"
      >
        <DrawerHeader>
          <DrawerTitle>Add Widget</DrawerTitle>
        </DrawerHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-hidden p-4 pb-8">
          {gridFull && (
            <div className="flex items-start gap-2.5 rounded-lg border border-dashed px-3 py-2.5 text-xs text-muted-foreground">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="flex-1">
                Free plan includes up to 6 widgets.{' '}
                <button
                  onClick={() => { const u = PLANS.pro.lemonsqueezy.storeUrl; if (u) window.open(u, '_blank') }}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  Upgrade to Pro
                </button>
                {' '}for unlimited.
              </span>
            </div>
          )}
          <Input
            ref={searchRef}
            placeholder="Search widgets…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <Badge
                key={cat}
                variant={category === cat ? 'default' : 'outline'}
                className="cursor-pointer capitalize"
                onClick={() => setCategory(cat)}
              >
                {cat}
              </Badge>
            ))}
          </div>

          {WIDGET_REGISTRY.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No widgets available yet.
            </p>
          ) : filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No widgets found.</p>
          ) : (
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-3 pb-2">
                {filtered.map((widget) => {
                  const Icon = Icons[widget.icon] ?? Icons.LayoutGrid
                  const locked = isProFeature(`widget:${widget.id}`) && !isPro
                  return (
                    <button
                      key={widget.id}
                      className="flex items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                      onClick={() => handleAdd(widget.id)}
                    >
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{widget.name}</p>
                          {locked && <ProBadge />}
                        </div>
                        <p className="text-xs text-muted-foreground">{widget.description}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
