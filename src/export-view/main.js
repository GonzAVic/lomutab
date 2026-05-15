function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function dl(content, type, filename) {
  const b = new Blob([content], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(b)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

chrome.storage.session.get(['lomu_export_data'], ({ lomu_export_data: data }) => {
  if (!data) {
    document.getElementById('content').textContent = 'No export data found. Please open Export from the side panel and try again.'
    return
  }

  const { title, slug, markdown, htmlBody } = data

  document.title = title
  document.getElementById('bar-title').textContent = title
  document.getElementById('content').innerHTML = '<h1>' + esc(title) + '</h1>' + htmlBody

  document.getElementById('btn-md').addEventListener('click', () => {
    dl(markdown, 'text/markdown', slug + '.md')
  })

  document.getElementById('btn-html').addEventListener('click', () => {
    const css = 'body{font-family:system-ui,sans-serif;max-width:720px;margin:0 auto;padding:2rem;line-height:1.65}h1{font-size:2rem;font-weight:700;margin:0 0 2rem}h2{font-size:1.4rem;font-weight:700;margin:2rem 0 .75rem}p{margin:.85em 0}ul,ol{padding-left:1.5rem;margin:.85em 0}li{margin-bottom:.35rem}code{background:#f1f5f9;border-radius:4px;padding:.15em .35em;font-family:ui-monospace,monospace}pre{background:#1e293b;color:#e2e8f0;border-radius:8px;padding:1rem;overflow-x:auto}pre code{background:none;color:inherit;padding:0}img{max-width:100%;border-radius:6px;display:block;margin:.75rem 0}'
    const full = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>' + esc(title) + '</title><style>' + css + '</style></head><body><h1>' + esc(title) + '</h1>' + htmlBody + '</body></html>'
    dl(full, 'text/html', slug + '.html')
  })

  document.getElementById('btn-print').addEventListener('click', () => {
    window.print()
  })
})
