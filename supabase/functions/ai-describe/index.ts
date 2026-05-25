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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })

  let body: { imageBase64?: string; mediaType?: string; licenseKey?: string }
  try {
    body = await req.json()
  } catch {
    return Response.json({ ok: false, error: 'invalid_json' }, { status: 400, headers: CORS })
  }

  const { imageBase64, mediaType = 'image/webp', licenseKey } = body

  if (!imageBase64 || !licenseKey) {
    return Response.json({ ok: false, error: 'missing_params' }, { status: 400, headers: CORS })
  }

  // 1. Validate license key
  const valid = await validateLicense(licenseKey)
  if (!valid) {
    return Response.json({ ok: false, error: 'invalid_license' }, { status: 403, headers: CORS })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  // 2. Check rate limit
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

  // 3. Call Anthropic
  const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY')! })

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 60,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: mediaType as 'image/webp' | 'image/png' | 'image/jpeg', data: imageBase64 },
        },
        {
          type: 'text',
          text: 'Describe the action being performed in this screenshot in one short sentence (max 12 words). Start with a verb. Be specific about the UI element.',
        },
      ],
    }],
  })

  const description = (response.content[0] as { text: string }).text.trim().slice(0, 200)

  // 4. Increment counter (fire and forget)
  supabase.rpc('increment_ai_usage', { p_key_hash: keyHash, p_month: month }).then(() => {})

  return Response.json({ ok: true, description }, { headers: CORS })
})
