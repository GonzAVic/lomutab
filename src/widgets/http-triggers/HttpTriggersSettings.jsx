import React, { useState } from 'react'
import { Plus, Pencil, Trash2, ArrowLeft, X } from 'lucide-react'
import { cn } from '@/shared/utils'
import { useTriggersStore } from './useTriggersStore'

const FREE_LIMIT = 3

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

const METHOD_COLORS = {
  GET:    'bg-blue-500/10 text-blue-500',
  POST:   'bg-green-500/10 text-green-500',
  PUT:    'bg-amber-500/10 text-amber-500',
  PATCH:  'bg-orange-500/10 text-orange-500',
  DELETE: 'bg-red-500/10 text-red-500',
}

function emptyTrigger() {
  return { id: '__new__', label: '', url: '', method: 'POST', headers: [], body: '' }
}

function headersToList(obj) {
  if (!obj || typeof obj !== 'object') return []
  return Object.entries(obj).map(([key, value]) => ({ key, value }))
}
function listToHeaders(list) {
  const obj = {}
  list.forEach(({ key, value }) => { if (key.trim()) obj[key.trim()] = value })
  return obj
}

// ── Trigger form ──────────────────────────────────────────────────────────────

function TriggerForm({ initial, onSave, onBack }) {
  const [form, setForm] = useState({
    ...initial,
    headers: headersToList(initial.headers),
  })

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }))

  function setHeader(i, field, val) {
    setForm((f) => {
      const h = [...f.headers]
      h[i] = { ...h[i], [field]: val }
      return { ...f, headers: h }
    })
  }
  function addHeader() {
    setForm((f) => ({ ...f, headers: [...f.headers, { key: '', value: '' }] }))
  }
  function removeHeader(i) {
    setForm((f) => ({ ...f, headers: f.headers.filter((_, idx) => idx !== i) }))
  }

  function handleSave() {
    if (!form.label.trim() || !form.url.trim()) return
    onSave({ ...form, headers: listToHeaders(form.headers) })
  }

  const bodyAllowed = form.method !== 'GET' && form.method !== 'HEAD'

  return (
    <div className="flex flex-col gap-3">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      {/* Label */}
      <div className="flex flex-col gap-1">
        <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Label</label>
        <input
          className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring"
          placeholder="e.g. Deploy staging"
          value={form.label}
          onChange={(e) => set('label', e.target.value)}
        />
      </div>

      {/* Method + URL */}
      <div className="flex gap-2">
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Method</label>
          <select
            className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring"
            value={form.method}
            onChange={(e) => set('method', e.target.value)}
          >
            {METHODS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">URL</label>
          <input
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="https://…"
            value={form.url}
            onChange={(e) => set('url', e.target.value)}
          />
        </div>
      </div>

      {/* Headers */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Headers</label>
          <button onClick={addHeader} className="flex items-center gap-1 text-[11px] text-primary hover:underline">
            <Plus className="h-3 w-3" /> Add
          </button>
        </div>
        {form.headers.map((h, i) => (
          <div key={i} className="flex gap-1.5">
            <input
              className="w-28 shrink-0 rounded-md border border-input bg-background px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-ring"
              placeholder="Key"
              value={h.key}
              onChange={(e) => setHeader(i, 'key', e.target.value)}
            />
            <input
              className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-ring"
              placeholder="Value"
              value={h.value}
              onChange={(e) => setHeader(i, 'value', e.target.value)}
            />
            <button onClick={() => removeHeader(i)} className="text-muted-foreground hover:text-destructive transition-colors">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {!form.headers.length && (
          <p className="text-[11px] text-muted-foreground">No headers — click Add to include one.</p>
        )}
      </div>

      {/* Body */}
      {bodyAllowed && (
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Body <span className="normal-case font-normal">(JSON)</span>
          </label>
          <textarea
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono outline-none focus:ring-2 focus:ring-ring resize-none"
            rows={4}
            placeholder={'{\n  "key": "value"\n}'}
            value={form.body}
            onChange={(e) => set('body', e.target.value)}
          />
          <p className="text-[10px] text-muted-foreground">
            Variables: <code className="bg-muted px-1 rounded">{'{{date}}'}</code>{' '}
            <code className="bg-muted px-1 rounded">{'{{datetime}}'}</code>{' '}
            <code className="bg-muted px-1 rounded">{'{{timestamp}}'}</code>
          </p>
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={!form.label.trim() || !form.url.trim()}
        className="mt-1 w-full rounded-md bg-primary py-2 text-sm font-semibold text-primary-foreground transition-opacity disabled:opacity-50"
      >
        Save trigger
      </button>
    </div>
  )
}

// ── Root ──────────────────────────────────────────────────────────────────────

export default function HttpTriggersSettings({ config, onChange }) {
  const { selectedIds = [] } = config
  const { triggers, createTrigger, updateTrigger, deleteTrigger } = useTriggersStore()
  const [editing, setEditing] = useState(null)

  function toggleSelected(id) {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((s) => s !== id)
      : [...selectedIds, id]
    onChange({ ...config, selectedIds: next })
  }

  function handleSave(trigger) {
    const isExisting = triggers.find((t) => t.id === trigger.id)
    if (isExisting) {
      updateTrigger(trigger)
    } else {
      const newId = createTrigger(trigger)
      // Auto-select newly created trigger in this instance
      onChange({ ...config, selectedIds: [...selectedIds, newId] })
    }
    setEditing(null)
  }

  function handleDelete(id) {
    deleteTrigger(id)
    if (selectedIds.includes(id)) {
      onChange({ ...config, selectedIds: selectedIds.filter((s) => s !== id) })
    }
  }

  if (editing) {
    return <TriggerForm initial={editing} onSave={handleSave} onBack={() => setEditing(null)} />
  }

  const atLimit = triggers.length >= FREE_LIMIT

  return (
    <div className="flex flex-col gap-3">
      {triggers.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          Check the triggers to show in this widget instance.
        </p>
      )}

      <div className="flex flex-col divide-y rounded-lg border overflow-hidden">
        {triggers.length === 0 && (
          <p className="px-3 py-4 text-center text-xs text-muted-foreground">No triggers yet.</p>
        )}
        {triggers.map((t) => (
          <div key={t.id} className="flex items-center gap-2 px-3 py-2.5">
            <input
              type="checkbox"
              checked={selectedIds.includes(t.id)}
              onChange={() => toggleSelected(t.id)}
              className="h-3.5 w-3.5 shrink-0 accent-primary cursor-pointer"
            />
            <span className={cn('shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold', METHOD_COLORS[t.method] ?? METHOD_COLORS.POST)}>
              {t.method}
            </span>
            <span className="flex-1 truncate text-sm font-medium">{t.label}</span>
            <button onClick={() => setEditing(t)} className="text-muted-foreground hover:text-foreground transition-colors">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => handleDelete(t.id)} className="text-muted-foreground hover:text-destructive transition-colors">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {atLimit ? (
        <div className="rounded-lg border border-dashed px-3 py-3 text-center">
          <p className="text-xs text-muted-foreground">
            Free plan includes up to {FREE_LIMIT} triggers.
          </p>
          <p className="mt-0.5 text-xs font-semibold text-primary">Upgrade to Pro for unlimited.</p>
        </div>
      ) : (
        <button
          onClick={() => setEditing(emptyTrigger())}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-2.5 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add trigger
        </button>
      )}
    </div>
  )
}
