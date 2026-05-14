import { createClient } from '@supabase/supabase-js'
import { nanoid } from 'nanoid'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

const STORE_KEY = 'doc_shares'

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function buildHash(name, html) {
  return `#doc=${toBase64Url(JSON.stringify({ name, html }))}`
}

function buildUrl(shareId, name) {
  const params = new URLSearchParams({ k: 'doc', s: shareId })
  if (name) params.set('t', name)
  return `https://lomutab.com/share?${params.toString()}`
}

async function getStore() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORE_KEY, (res) => resolve(res[STORE_KEY] ?? {}))
  })
}

async function setStore(store) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORE_KEY]: store }, resolve)
  })
}

/** Returns share info for a doc if the user is the author, null otherwise. */
export async function getShareInfo(docId) {
  const store = await getStore()
  return store[docId] ?? null
}

/** Creates a new share. If the doc already has one, returns the existing URL. */
export async function uploadDocShare(docId, name, html) {
  const store = await getStore()

  // Already shared — return existing URL without hitting Supabase
  if (store[docId]) return store[docId].url

  const shareId      = nanoid(10)
  const deleteToken  = crypto.randomUUID()
  const hash         = buildHash(name, html)

  const { error } = await supabase
    .from('shared_docs')
    .insert({ id: shareId, hash, delete_token: deleteToken })

  if (error) throw new Error(error.message)

  const url = buildUrl(shareId, name)
  store[docId] = { share_id: shareId, delete_token: deleteToken, url, shared_at: Date.now() }
  await setStore(store)

  return url
}

/** Overwrites the shared content. The URL stays the same. */
export async function updateDocShare(docId, name, html) {
  const store = await getStore()
  const info  = store[docId]
  if (!info) throw new Error('No share found for this doc')

  const hash = buildHash(name, html)

  const { error } = await supabase.rpc('update_shared_doc', {
    p_id:    info.share_id,
    p_token: info.delete_token,
    p_hash:  hash,
  })

  if (error) throw new Error(error.message)

  // Update name in URL if it changed
  const url = buildUrl(info.share_id, name)
  store[docId] = { ...info, url }
  await setStore(store)

  return url
}

/** Deletes the share from Supabase and removes local ownership record. */
export async function deleteDocShare(docId) {
  const store = await getStore()
  const info  = store[docId]
  if (!info) return

  await supabase.rpc('delete_shared_doc', {
    p_id:    info.share_id,
    p_token: info.delete_token,
  })

  delete store[docId]
  await setStore(store)
}
