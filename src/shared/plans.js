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
    lemonsqueezy: {
      monthlyVariantId: 1655523,
      yearlyVariantId: 1648246,
      monthlyUrl: 'https://lomutab.lemonsqueezy.com/checkout/buy/ad6259b5-72e1-4445-97b9-04852f75606b?media=0&enabled=1655523',
      yearlyUrl:  'https://lomutab.lemonsqueezy.com/checkout/buy/45ac56f5-f44b-40f9-9fa1-fff13ae03192?media=0&enabled=1648246',
      storeUrl:   'https://lomutab.lemonsqueezy.com/checkout/buy/ad6259b5-72e1-4445-97b9-04852f75606b?media=0&enabled=1655523',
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
  'worldclock:max':       { tier: 'free', limits: { free: 3, pro: Infinity } },
  'widget:calculator':    { tier: 'free' },
  'widget:bookmarks':     { tier: 'free' },
  'widget:notes':         { tier: 'free' },
  'widget:pomodoro':      { tier: 'free' },
  'widget:calendar':      { tier: 'free' },
  'widget:docs':          { tier: 'free' },

  // Pro widgets
  'widget:tab-manager':   { tier: 'pro' },
  'widget:color-tools':   { tier: 'pro' },
  'widget:weather':       { tier: 'pro' },
  'widget:stocks':        { tier: 'pro' },

  // Max active widgets on the grid at once
  'widgets:max':          { tier: 'free', limits: { free: 6, pro: Infinity } },

  // ── Notes ────────────────────────────────────────────────────────────────
  'notes:max':            { tier: 'free', limits: { free: 4, pro: Infinity } },

  // ── Docs ─────────────────────────────────────────────────────────────────
  'docs:max':             { tier: 'free', limits: { free: 2, pro: Infinity } },

  // ── Side panel tools ─────────────────────────────────────────────────────
  // Free panel tools
  'panel:qr-code':        { tier: 'free' },
  'panel:clipboard':      { tier: 'free', limits: { free: 15, pro: Infinity } },

  'panel:screenshot':     { tier: 'free' },
  'panel:webhook':        { tier: 'free', limits: { free: 1, pro: Infinity } },

  // Inspector — partially free (fonts + colors), partially pro (spacing/meta/breakpoints)
  'panel:inspector':       { tier: 'free' },

  // ── Inspector sub-tools ──────────────────────────────────────────────────
  'inspector:font':        { tier: 'free' },
  'inspector:colors':      { tier: 'free' },
  'inspector:spacing':     { tier: 'pro' },
  'inspector:meta':        { tier: 'pro' },
  'inspector:breakpoints': { tier: 'pro' },

  // ── Docs sub-features ────────────────────────────────────────────────────
  'docs:share':            { tier: 'free' },   // share link — free (flywheel)
  'docs:autodoc':          { tier: 'pro' },    // auto-capture clicks as steps
  'docs:ai-describe':      { tier: 'pro' },    // AI step descriptions (backend pending)
  'docs:export':           { tier: 'free' },   // export to PDF/MD view

  // ── Screenshot sub-features ──────────────────────────────────────────────
  'screenshot:capture':    { tier: 'free' },   // basic tab capture
  'screenshot:annotate':   { tier: 'free' },   // annotation editor + step insert
  'screenshot:full-page':  { tier: 'free' },   // full-page stitch capture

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
