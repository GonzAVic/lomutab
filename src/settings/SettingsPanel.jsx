import React, { useState } from 'react'
import { Sun, Moon, Monitor, Zap, Check, AlertCircle, KeyRound, LogOut, Share2 } from 'lucide-react'
import * as Icons from 'lucide-react'
import { cn } from '@/shared/utils'
import { useAppearance } from '@/shared/useAppearance'
import { usePro } from '@/shared/ProContext'
import { PLANS } from '@/shared/plans'
import { useSidePanelModules } from '@/shared/useSidePanelModules'
import { WIDGET_REGISTRY } from '@/widgets/registry'
import { PRESETS } from '@/newtab/presets'

const SIDE_PANEL_FEATURES = WIDGET_REGISTRY.filter((w) => w.sidePanelComponent)

function Toggle({ enabled, onChange }) {
  return (
    <button
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none',
        enabled ? 'bg-primary' : 'bg-muted'
      )}
    >
      <span className={cn(
        'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform',
        enabled ? 'translate-x-4' : 'translate-x-0'
      )} />
    </button>
  )
}

function SidePanelSection() {
  const { isEnabled, setModule } = useSidePanelModules()

  return (
    <Section title="Side Panel">
      <div className="rounded-xl border divide-y overflow-hidden">
        {SIDE_PANEL_FEATURES.map((w) => {
          const Icon = Icons[w.icon] ?? Icons.LayoutGrid
          return (
            <div key={w.id} className="flex items-center gap-3 px-3 py-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <span className="flex-1 text-xs font-medium">{w.name}</span>
              <Toggle enabled={isEnabled(w.id)} onChange={(v) => setModule(w.id, v)} />
            </div>
          )
        })}
      </div>
    </Section>
  )
}

const MODES = [
  { value: 'light',  icon: Sun,     label: 'Light' },
  { value: 'dark',   icon: Moon,    label: 'Dark' },
  { value: 'system', icon: Monitor, label: 'System' },
]

function Section({ title, children }) {
  return (
    <div className="space-y-3">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{title}</p>
      {children}
    </div>
  )
}

function LicenseInput({ onActivate }) {
  const [key, setKey] = useState('')
  const [status, setStatus] = useState(null) // null | 'loading' | 'success' | 'error'

  async function handleActivate() {
    if (!key.trim()) return
    setStatus('loading')
    const plan = await onActivate(key)
    setStatus(plan === 'pro' ? 'success' : 'error')
    if (plan === 'pro') setKey('')
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <KeyRound className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={key}
            onChange={(e) => { setKey(e.target.value); setStatus(null) }}
            onKeyDown={(e) => e.key === 'Enter' && handleActivate()}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className="w-full rounded-lg border bg-background pl-8 pr-3 py-2 text-xs font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <button
          onClick={handleActivate}
          disabled={!key.trim() || status === 'loading'}
          className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50 transition-opacity hover:opacity-90"
        >
          {status === 'loading' ? 'Validating…' : 'Activate'}
        </button>
      </div>
      {status === 'success' && (
        <p className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
          <Check className="h-3.5 w-3.5" /> License activated — welcome to Pro!
        </p>
      )}
      {status === 'error' && (
        <p className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="h-3.5 w-3.5" /> Invalid or expired license key.
        </p>
      )}
    </div>
  )
}

export default function SettingsPanel({ onApplyPreset, onShareLayout, shareLayoutCopied }) {
  const { colorMode, setMode } = useAppearance()
  const { isPro, plan, licenseKey, activate, deactivate, isLoading } = usePro()

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-7">

        {/* Appearance */}
        <Section title="Appearance">
          <div className="flex gap-2">
            {MODES.map(({ value, icon: Icon, label }) => (
              <button
                key={value}
                onClick={() => setMode(value)}
                className={cn(
                  'flex flex-1 flex-col items-center gap-1.5 rounded-xl border py-3 text-[10px] font-medium transition-colors',
                  colorMode === value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </Section>

        {/* Account / Pro */}
        <Section title="Account">
          {isLoading ? null : isPro ? (
            <div className="space-y-3">
              {/* Pro status card */}
              <div className="flex items-center gap-3 rounded-xl border bg-primary/5 px-4 py-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                  <Zap className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold">Pro Plan</p>
                  {licenseKey && (
                    <p className="text-[10px] text-muted-foreground font-mono truncate">{licenseKey}</p>
                  )}
                </div>
                <span className="rounded-full bg-green-100 dark:bg-green-950 px-2 py-0.5 text-[10px] font-semibold text-green-700 dark:text-green-400">
                  Active
                </span>
              </div>
              <button
                onClick={() => window.confirm('Deactivate your Pro license on this device?') && deactivate()}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Deactivate license
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Upgrade CTA */}
              <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  <p className="text-xs font-semibold">Upgrade to Pro</p>
                </div>
                <ul className="space-y-1.5">
                  {[
                    'Inspector (Font, Spacing, Meta, Colors)',
                    'Highlights & Screen Capture',
                    'Unlimited notes & clipboard',
                    'Tab Manager & custom themes',
                  ].map(f => (
                    <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="h-3 w-3 text-primary shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => PLANS.pro.lemonsqueezy.monthlyUrl && window.open(PLANS.pro.lemonsqueezy.monthlyUrl, '_blank')}
                    className="rounded-lg bg-primary py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    Monthly · ${PLANS.pro.price.monthly}/mo
                  </button>
                  <button
                    onClick={() => PLANS.pro.lemonsqueezy.yearlyUrl && window.open(PLANS.pro.lemonsqueezy.yearlyUrl, '_blank')}
                    className="relative rounded-lg bg-primary py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    Yearly · ${PLANS.pro.price.yearly}/yr
                    <span className="absolute -top-2 -right-1 rounded-full bg-green-500 px-1.5 py-px text-[9px] font-bold leading-none text-white">-35%</span>
                  </button>
                </div>
              </div>

              {/* License key input */}
              <div className="space-y-1.5">
                <p className="text-[10px] text-muted-foreground">Already have a license key?</p>
                <LicenseInput onActivate={activate} />
              </div>
            </div>
          )}
        </Section>

        {/* Side Panel */}
        <SidePanelSection />

        {/* About */}
        {onApplyPreset && (
          <Section title="Layout">
            <p className="text-xs text-muted-foreground mb-2">Apply a starter layout. This will replace your current grid.</p>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => onApplyPreset(preset)}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors hover:border-primary hover:bg-accent"
                >
                  <span className="text-base">{preset.emoji}</span>
                  <span className="font-medium">{preset.name}</span>
                </button>
              ))}
            </div>
            {onShareLayout && (
              <button
                onClick={() => onShareLayout('My Dashboard')}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors hover:border-primary hover:bg-accent"
              >
                {shareLayoutCopied
                  ? <><Check className="h-3.5 w-3.5 text-green-500" /> Link copied!</>
                  : <><Share2 className="h-3.5 w-3.5" /> Share this layout</>}
              </button>
            )}
          </Section>
        )}

        <Section title="About">
          <div className="space-y-1.5 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Version</span>
              <span className="font-mono">0.1.0</span>
            </div>
            <div className="flex justify-between">
              <span>Plan</span>
              <span className="font-medium text-foreground capitalize">{plan}</span>
            </div>
          </div>
        </Section>

      </div>
    </div>
  )
}
