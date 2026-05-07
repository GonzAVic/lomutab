import React from 'react'
import { Lock, Zap } from 'lucide-react'
import { cn } from '@/shared/utils'
import { usePro } from './ProContext'
import { isProFeature, getLimit, PLANS } from './plans'

function openCheckout() {
  const url = PLANS.pro.lemonsqueezy.storeUrl
  if (url) {
    window.open(url, '_blank')
  } else {
    // Fallback until store URL is set
    console.warn('Lemon Squeezy store URL not configured in plans.js')
  }
}

// Full-panel overlay — use for side panel tools and widget replacements
function FullUpgradePrompt({ featureLabel }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
        <Lock className="h-5 w-5 text-primary" />
      </div>
      <div>
        <p className="text-sm font-semibold">{featureLabel ?? 'Pro feature'}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Upgrade to Pro to unlock this tool and everything else.
        </p>
      </div>
      <button
        onClick={openCheckout}
        className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
      >
        <Zap className="h-3.5 w-3.5" />
        Upgrade to Pro · ${PLANS.pro.price.monthly}/mo
      </button>
    </div>
  )
}

// Inline badge — use below lists/inputs when a limit is reached
function InlineUpgradePrompt({ featureLabel, free, pro }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
      <Lock className="h-3.5 w-3.5 shrink-0 text-primary" />
      <span className="flex-1">
        {featureLabel ? `${featureLabel} limit reached` : 'Limit reached'}{' '}
        <span className="text-foreground font-medium">({free}/{free})</span>
        {' — '}
        <button onClick={openCheckout} className="text-primary underline-offset-2 hover:underline">
          upgrade for {pro === Infinity ? 'unlimited' : pro}
        </button>
      </span>
    </div>
  )
}

/**
 * ProGate — renders children if the user has access, otherwise shows an upgrade prompt.
 *
 * Props:
 *   feature    string   — key from FEATURES in plans.js (e.g. 'panel:inspector')
 *   label      string   — human name shown in the upgrade prompt
 *   variant    'full' | 'inline'  — 'full' replaces content area, 'inline' appends below
 *   count      number   — current usage count (for metered features)
 *   children   ReactNode
 */
export default function ProGate({ feature, label, variant = 'full', count, children }) {
  const { isPro, plan, isLoading } = usePro()

  if (isLoading) return null

  const proRequired = isProFeature(feature)

  // Hard tier gate — feature requires Pro
  if (proRequired && !isPro) {
    if (variant === 'inline') return null
    return <FullUpgradePrompt featureLabel={label} />
  }

  // Metered gate — feature is free but has a limit
  if (!proRequired && count !== undefined) {
    const freeLimit = getLimit(feature, 'free')
    const proLimit = getLimit(feature, 'pro')

    if (freeLimit !== null && count >= freeLimit && !isPro) {
      if (variant === 'full') {
        return <FullUpgradePrompt featureLabel={label} />
      }
      return (
        <>
          {children}
          <InlineUpgradePrompt featureLabel={label} free={freeLimit} pro={proLimit} />
        </>
      )
    }
  }

  return children
}

/**
 * ProBadge — small "Pro" pill to show next to locked items (e.g. in widget picker).
 */
export function ProBadge({ className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary',
        className
      )}
    >
      <Zap className="h-2.5 w-2.5" />
      Pro
    </span>
  )
}
