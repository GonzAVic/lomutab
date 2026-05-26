import Anthropic from 'npm:@anthropic-ai/sdk'
import { createClient } from 'npm:@supabase/supabase-js'

const RATE_LIMIT = 500
const MODEL = 'claude-haiku-4-5-20251001'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
}

async function sha256hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function validateLicense(key: string): Promise<boolean> {
  try {
    const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ license_key: key }),
    })
    if (!res.ok) return false
    const json = await res.json()
    return json.valid && json.license_key?.status === 'active'
  } catch {
    return false
  }
}

function buildPrompt(elementMeta?: Record<string, string | null>): string {
  const metaLines: string[] = []
  if (elementMeta) {
    if (elementMeta.tag) metaLines.push(`- HTML tag: <${elementMeta.tag}>`)
    if (elementMeta.type) metaLines.push(`- Input type: ${elementMeta.type}`)
    if (elementMeta.role) metaLines.push(`- ARIA role: ${elementMeta.role}`)
    if (elementMeta.ariaLabel) metaLines.push(`- Aria-label: "${elementMeta.ariaLabel}"`)
    if (elementMeta.placeholder) metaLines.push(`- Placeholder: "${elementMeta.placeholder}"`)
    if (elementMeta.href) metaLines.push(`- href: ${elementMeta.href}`)
  }
  const metaSection = metaLines.length
    ? `\n\nAdditional metadata about the clicked element (from the DOM):\n${metaLines.join('\n')}\n\nUse this metadata to confirm which element was clicked and make the description more precise.`
    : ''

  return `You are generating step descriptions for a user guide or tutorial.

A semi-transparent purple circle has been drawn on top of the screenshot AFTER the click happened. It is a temporary annotation overlay — it does NOT exist in the real page. It has no label, no function, and is not part of any UI. It is purely a visual marker showing where the click occurred.

CRITICAL RULE: Never describe the circle itself. Never say "click the purple circle", "click the circle icon", or anything referencing the circle. Look THROUGH the circle and describe what is underneath it.

Your task:
1. Locate the purple circle in the image.
2. Look at what is underneath or behind it — ignore the circle completely.
3. Identify the real page element there: a button, link, tab, input, toggle, menu item, heading, image, etc.
4. Write one short sentence (max 12 words) describing the action. Start with a verb: "Click", "Open", "Select", "Toggle", "Enter", "Expand", etc.
5. Include the visible label or text of the element.

GOOD examples:
- "Click the 'Add to Chrome' button to install the extension."
- "Open the Settings menu in the top navigation bar."
- "Toggle the dark mode switch in preferences."
- "Select the 'Monthly' billing option."

BAD examples (never do this):
- "Click the purple circle icon." ← WRONG, that is the indicator overlay
- "Click the circle next to the heading." ← WRONG, same mistake
- "Select the purple marker." ← WRONG

Output only the sentence, nothing else.${metaSection}`
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })

  let body: { imageBase64?: string; mediaType?: string; licenseKey?: string; elementMeta?: Record<string, string | null> }
  try {
    body = await req.json()
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400, headers: CORS })
  }

  const { imageBase64, mediaType = 'image/webp', licenseKey, elementMeta } = body

  if (!imageBase64 || !licenseKey) {
    return Response.json({ ok: false, error: 'missing_params' }, { status: 400, headers: CORS })
  }

  const valid = await validateLicense(licenseKey)
  if (!valid) {
    return Response.json({ ok: false, error: 'invalid_license' }, { status: 403, headers: CORS })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  const keyHash = await sha256hex(licenseKey)
  const month = new Date().toISOString().slice(0, 7)

  const { data: usage } = await supabase
    .from('ai_usage')
    .select('calls_count')
    .eq('license_key_hash', keyHash)
    .eq('year_month', month)
    .single()

  if ((usage?.calls_count ?? 0) >= RATE_LIMIT) {
    return Response.json({ ok: false, error: 'rate_limit' }, { status: 429, headers: CORS })
  }

  const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY')! })

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 120,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: mediaType as 'image/webp' | 'image/png' | 'image/jpeg', data: imageBase64 },
        },
        { type: 'text', text: buildPrompt(elementMeta) },
      ],
    }],
  })

  const description = (response.content[0] as { text: string }).text.trim().slice(0, 200)

  supabase.rpc('increment_ai_usage', { p_key_hash: keyHash, p_month: month }).then(() => {})

  return Response.json({ ok: true, description }, { headers: CORS })
})
