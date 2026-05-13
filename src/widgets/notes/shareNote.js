const SHARE_BASE = 'https://lomutab.com/share'

export function buildNoteShareUrl(name, html) {
  const payload = JSON.stringify({ type: 'note', name, html })
  const encoded = btoa(unescape(encodeURIComponent(payload)))
  const params = name ? `?t=${encodeURIComponent(name)}&k=note` : '?k=note'
  return `${SHARE_BASE}${params}#n=${encoded}`
}
