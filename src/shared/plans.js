// ─────────────────────────────────────────────────────────────────────────────
// MONETIZATION CONFIG — single source of truth for free vs Pro gating
//
// To gate a new feature:
//   1. Add an entry to FEATURES with tier: 'pro' (or 'free' with limits)
//   2. Use `isProFeature('your:key')` or `getLimit('your:key', plan)` in code
//   3. Wrap UI with <ProGate feature="your:key"> ... </ProGate>
//
// To move a Pro feature to Free: change tier to 'free' here — done.
// ─────────────────────────────────────────────────────────────────────────────

export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: null,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: {
      monthly: 4.99,
      yearly: 39,
    },
    // Fill in after creating products in Lemon Squeezy
    lemonsqueezy: {
      monthlyVariantId: null,
      yearlyVariantId: null,
      storeUrl: null,
    },
  },
}

// ─── Feature definitions ─────────────────────────────────────────────────────
//
// tier:   'free' | 'pro'   — minimum plan required to access this feature
// limits: { free: N, pro: N | Infinity }  — only needed for metered features
//
export const FEATURES = {

  // ── New Tab widgets ──────────────────────────────────────────────────────
  // Free widgets — always available
  'widget:clock':         { tier: 'free' },
  'widget:world-clock':   { tier: 'free' },
  'widget:calculator':    { tier: 'free' },
  'widget:bookmarks':     { tier: 'free' },
  'widget:notes':         { tier: 'free' },
  'widget:weather':       { tier: 'free' },
  'widget:pomodoro':      { tier: 'free' },
  'widget:calendar':      { tier: 'free' },
  'widget:color-tools':   { tier: 'free' },

  // Pro widgets
  'widget:tab-manager':   { tier: 'pro' },
  'widget:inspector':     { tier: 'pro' },

  // Max active widgets on the grid at once
  'widgets:max':          { tier: 'free', limits: { free: 6, pro: Infinity } },

  // ── Notes ────────────────────────────────────────────────────────────────
  'notes:max':            { tier: 'free', limits: { free: 3, pro: Infinity } },

  // ── Side panel tools ─────────────────────────────────────────────────────
  // Free panel tools
  'panel:qr-code':        { tier: 'free' },
  'panel:clipboard':      { tier: 'free', limits: { free: 20, pro: Infinity } },

  // Pro panel tools
  'panel:inspector':      { tier: 'pro' },

  // ── Inspector sub-tools ──────────────────────────────────────────────────
  // All inspector sub-tools inherit the panel:inspector gate.
  // List them individually only if you want to split them later.
  'inspector:font':        { tier: 'pro' },
  'inspector:spacing':     { tier: 'pro' },
  'inspector:meta':        { tier: 'pro' },
  'inspector:breakpoints': { tier: 'pro' },
  'inspector:colors':      { tier: 'pro' },

}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns true if the feature requires a Pro subscription. */
export function isProFeature(featureId) {
  return FEATURES[featureId]?.tier === 'pro'
}

/**
 * Returns the numeric limit for a metered feature on a given plan.
 * Returns Infinity if the feature has no limit on that plan.
 * Returns null if the feature has no limits at all.
 */
export function getLimit(featureId, plan = 'free') {
  return FEATURES[featureId]?.limits?.[plan] ?? null
}

/** Returns true if the user (on `plan`) has not exceeded their limit. */
export function withinLimit(featureId, currentCount, plan = 'free') {
  const limit = getLimit(featureId, plan)
  if (limit === null) return true
  return currentCount < limit
}
