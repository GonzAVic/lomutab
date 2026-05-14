# LomuTab — The Personal Context Layer

> "Without context, AI can't function. It just delivers generic output, or confidently gets things wrong."
> — Jennifer Smith, CEO of Scribe ($100M ARR, 90K enterprise customers, ~half of Fortune 500)

This document captures the strategic opportunity surfaced when Scribe announced $100M ARR.
The insight is not just about documentation — it's about who owns the context layer that makes AI work.

---

## The Signal

Scribe crossed $100M ARR by doing one thing: capturing how work actually happens in a browser,
step by step, with screenshots. Their CEO's thesis:

- AI models are no longer the bottleneck
- The bottleneck is **context**: exceptions, edge cases, unwritten rules, ways of working
- Companies that map their context layer win the AI transformation
- Without it, AI fills gaps with generic output or confident mistakes

Scribe built a $100M business selling the capture layer to enterprises.
**LomuTab can own the capture layer for everyone else — and build it into the browser itself.**

---

## The Structural Advantage LomuTab Has That Scribe Doesn't

Scribe is a web app you have to open. LomuTab is already open in every new tab.

That is not a small difference. It means:

- **Zero-friction capture**: side panel is one click away from any page
- **Passive context accumulation**: clipboard history, notes, docs build up as you work — no explicit "go document this" required
- **Browser-native**: LomuTab has access to the full browser context (active page, tabs, clipboard, screenshots) that no SaaS tool can match without a native extension

The extension IS the moat. Scribe can never have it.

---

## What LomuTab Captures That Scribe Doesn't

Scribe captures the *how* (steps). LomuTab captures the *how + why + what you actually touched*:

| Signal | Scribe | LomuTab |
|--------|--------|---------|
| Step-by-step workflow with screenshots | ✓ | ✓ (Docs, Phase 3) |
| Free-form notes between steps | ✗ | ✓ (Notes widget) |
| Edge cases and exceptions | ✗ | ✓ (inline in Docs) |
| What you copy/paste while working | ✗ | ✓ (Clipboard history) |
| What page elements look like | ✗ | ✓ (Inspector) |
| Annotated screenshots inline | ✗ | ✓ (Screenshot widget) |
| Triggered automations tied to context | ✗ | ✓ (Webhook Buttons) |

Combined, LomuTab builds a richer context signal than Scribe — passively, as the user works.

---

## The Market Gap: Individual Context Layer

Scribe has 90,000 enterprise customers. There are hundreds of millions of individual knowledge workers.

The individual worker:
- Cannot justify $23/month without company approval
- Works at a startup, freelance, or a company that hasn't bought Scribe seats
- Needs to document workflows for themselves, their team, or a client
- Does not want to log in to a third tool just to share a how-to

**This segment has no solution. LomuTab can own it.**

The path to enterprise is the same one Scribe took: individuals adopt it → share docs with colleagues → teams adopt bottom-up → IT notices → company buys seats. Except LomuTab's free tier removes every barrier in that funnel.

---

## Concrete Features That Unlock This

### 1. Auto-Documentation (Docs Phase 3) — the core
The side panel records every click as a numbered step with an annotated screenshot.
Stop → get a polished, shareable document.
This is Scribe, but free, no account, and shareable by link without login.

**Why it wins**: Scribe requires the viewer to have an account to see the doc. LomuTab docs open at `lomutab.com/share` — anyone, anywhere, no account.

---

### 2. "Copy as AI Context" button on every Doc
After creating a workflow doc, one button exports it in a format optimized for pasting into Claude, ChatGPT, or Cursor as a system prompt or user context block.

```
[Your workflow context for: Deploying to Production]

Step 1: Go to Vercel dashboard → click "Deploy"
Step 2: Select branch "main" — NOTE: never deploy "staging" directly
Step 3: Check the preview URL first — our QA team reviews before promoting
Edge case: If build fails with "OOM", increase memory limit in vercel.json
...
```

This makes LomuTab the bridge between human workflows and AI tools.
The doc IS the context the AI needs. LomuTab generates it.

**Positioning**: *"Build your personal context layer. Feed it to your AI."*

---

### 3. Share link as the viral engine (already built)
Every doc shared at `lomutab.com/share` is:
- Viewable without an account
- Branded with LomuTab ("Made with LomuTab" badge — already on roadmap)
- A call-to-action to install the extension

Scribe proved the model: 6M users from doc-sharing virality. LomuTab has the same mechanic.
The difference: LomuTab's share is open by default. Scribe's requires a viewer account.

---

### 4. Notes as the "unwritten rules" layer
What Scribe misses entirely: the context that doesn't fit in a step.

- "Step 3 only works on Tuesdays because the batch job runs Monday night"
- "The client named this field 'Priority' but it actually means urgency, not importance"
- "Don't use the API directly — always go through the wrapper or it breaks caching"

These live in Notes. Notes + Docs together = the complete context layer.
Future: link a Note to a Doc ("see also: edge cases for this workflow").

---

### 5. Webhook Buttons as the AI orchestration layer
Current: fire HTTP requests to n8n, Make, Home Assistant with one click.
Future: fire AI workflows that use the current Doc as context.

Example flow:
1. User creates "Client Onboarding" doc in LomuTab Docs
2. Adds a Webhook Button: "Run onboarding with AI"
3. Click → sends doc content as context to Claude API → AI executes/adapts the steps
4. LomuTab is now the front-end of AI-powered workflows

The doc is the context. The webhook is the trigger. LomuTab is the control panel.

---

## Positioning

### vs. Scribe
| | Scribe | LomuTab |
|--|--|--|
| Price | $23/month+ | Free |
| Account to create | Required | None |
| Account to view shared doc | Required | None |
| Where it lives | Separate web app | Already open in every tab |
| Capture friction | Open app → start recording | Click side panel → start |
| Context captured | Steps only | Steps + notes + clipboard + inspector |
| AI export | None | "Copy as AI context" (roadmap) |
| Target | Enterprise / Fortune 500 | Individual / SMB / dev teams |
| Virality | Viewer needs account | Open link, no account |

### Messaging options
- *"Your personal context layer — for humans and for AI."*
- *"Document how you work. Share it with your team. Feed it to your AI."*
- *"Scribe for the rest of us — free, no account, works where you work."*
- *"The new tab that builds your context layer."*

---

## Growth Flywheel

```
Individual installs LomuTab (free)
        ↓
Documents a workflow using Docs + Auto-capture
        ↓
Shares via lomutab.com/share link (no account to view)
        ↓
Colleague opens the link → sees "Made with LomuTab" badge
        ↓
Colleague installs LomuTab (free)
        ↓
Colleague documents their own workflows
        ↓
Both start using "Copy as AI context" → LomuTab becomes essential
        ↓
Team lead notices → asks IT to approve for the team
        ↓
Enterprise adoption (same path Scribe took, faster funnel)
```

Every shared doc is marketing. Every AI export is a retention hook.
The product grows itself.

---

## What to Build First (Priority Order)

1. **Docs Phase 3 — Auto-documentation** (click → step captured automatically)
   The core of the entire thesis. Without this, LomuTab is not competitive with Scribe.
   Already on the roadmap as highest priority.

2. **"Made with LomuTab" badge on share pages**
   Every share link becomes a growth channel. 1 hour of work, compounding forever.
   Already on the roadmap.

3. **"Copy as AI context" export on Docs**
   Not on the roadmap yet. Adds the AI angle that Scribe doesn't have.
   Low complexity: serialize the doc steps into a prompt-friendly text block.

4. **Link Notes to Docs** ("See also: edge cases")
   Connects the two context layers. Makes LomuTab docs richer than Scribe's.
   Medium complexity.

5. **Webhook → AI trigger** (send Doc as context to Claude/n8n/Make)
   The orchestration layer. Turns LomuTab into an AI control panel.
   Requires Webhook Buttons to be stable first.

---

## The Timing

Scribe just announced $100M ARR. This means:

- The market validation is public and loud — enterprises are paying for this
- Scribe is now focused on moving upmarket (Fortune 500, AI context layers)
- They are **less focused on the individual and SMB market**, not more
- The press around their announcement creates category awareness — people are searching "how to document workflows"
- LomuTab can appear in that search with zero enterprise overhead

The window to position as "the free, individual-first alternative" is **right now**, while the category is being defined and Scribe's attention is on their enterprise motion.

---

## Summary

Scribe proved there is a $100M+ market for workflow context capture.
They own the enterprise layer.
LomuTab can own the individual layer — and connect it to AI in a way Scribe hasn't.

The extension is the moat. The share link is the growth engine. The AI export is the hook.
None of this requires a backend, a sales team, or enterprise pricing.

It requires shipping Docs Phase 3.
