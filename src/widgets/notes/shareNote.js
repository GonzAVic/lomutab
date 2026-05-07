const SHARE_BASE = 'https://lomutab.com/share'

export function buildNoteShareUrl(name, html) {
  const payload = JSON.stringify({ type: 'note', name, html })
  const encoded = btoa(unescape(encodeURIComponent(payload)))
  return `${SHARE_BASE}#n=${encoded}`
}
