import { createClient } from '@supabase/supabase-js'
import { nanoid } from 'nanoid'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

/**
 * Uploads a doc to Supabase and returns a short share URL.
 * The full base64 payload is stored in the DB; the URL only contains a nanoid.
 *
 * @param {string} name  — doc title
 * @param {string} html  — Tiptap HTML content
 * @returns {Promise<string>} — full share URL e.g. https://lomutab.com/share?s=abc123&k=doc
 */
export async function uploadDocShare(name, html) {
  const id   = nanoid(10)
  const hash = `#doc=${toBase64Url(JSON.stringify({ name, html }))}`

  const { error } = await supabase
    .from('shared_docs')
    .insert({ id, hash })

  if (error) throw new Error(error.message)

  const params = new URLSearchParams({ k: 'doc', s: id })
  if (name) params.set('t', name)
  return `https://lomutab.com/share?${params.toString()}`
}
