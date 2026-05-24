import html2canvas from 'html2canvas'

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function dlDataURL(dataURL, filename) {
  const a = document.createElement('a')
  a.href = dataURL
  a.download = filename
  a.click()
}

function dlBlob(content, type, filename) {
  const b = new Blob([content], { type })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(b)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

chrome.storage.session.get(['lomu_export_data'], ({ lomu_export_data: data }) => {
  if (!data) {
    document.getElementById('content').textContent = 'No export data. Please open Export from the side panel.'
    return
  }

  const { title, slug, markdown, htmlBody } = data
  const content = document.getElementById('content')

  document.title = title
  document.getElementById('bar-title').textContent = title
  content.innerHTML = '<h1>' + esc(title) + '</h1>' + htmlBody

  // ── PDF — single tall page via dynamic @page size ──────────────────────────
  document.getElementById('btn-pdf').addEventListener('click', () => {
    const prevPT = content.style.paddingTop
    content.style.paddingTop = '32px'

    const H = content.scrollHeight + 48
    const W = 768

    const style = document.createElement('style')
    style.textContent = `@media print { @page { size: ${W}px ${H}px; margin: 0; } body { margin: 0; } #content { padding-top: 32px !important; } }`
    document.head.appendChild(style)

    window.print()

    content.style.paddingTop = prevPT
    setTimeout(() => style.remove(), 500)
  })

  // ── Image — html2canvas at chosen width ────────────────────────────────────
  document.getElementById('btn-img').addEventListener('click', async () => {
    const btn = document.getElementById('btn-img')
    const widthVal = document.getElementById('img-width').value
    const bar = document.getElementById('bar')

    btn.disabled = true
    btn.textContent = 'Rendering…'
    bar.style.visibility = 'hidden'

    const prevWidth = content.style.width
    const prevMaxWidth = content.style.maxWidth
    const prevMargin = content.style.margin
    const prevPT = content.style.paddingTop

    if (widthVal !== 'auto') {
      const w = parseInt(widthVal)
      content.style.width = w + 'px'
      content.style.maxWidth = w + 'px'
      content.style.margin = '0'
    }
    content.style.paddingTop = '32px'

    try {
      const canvas = await html2canvas(content, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      })
      dlDataURL(canvas.toDataURL('image/png'), slug + '.png')
    } catch (err) {
      console.error('Image render failed:', err)
    } finally {
      content.style.width = prevWidth
      content.style.maxWidth = prevMaxWidth
      content.style.margin = prevMargin
      content.style.paddingTop = prevPT
      bar.style.visibility = ''
      btn.disabled = false
      btn.textContent = '↓ Image'
    }
  })

  // ── HTML download ──────────────────────────────────────────────────────────
  document.getElementById('btn-html').addEventListener('click', () => {
    const css = 'body{font-family:system-ui,sans-serif;max-width:720px;margin:0 auto;padding:2rem;line-height:1.65}h1{font-size:2rem;font-weight:700;margin:0 0 2rem}h2{font-size:1.4rem;font-weight:700;margin:2rem 0 .75rem}p{margin:.85em 0}ul,ol{padding-left:1.5rem;margin:.85em 0}li{margin-bottom:.35rem}code{background:#f1f5f9;border-radius:4px;padding:.15em .35em;font-family:ui-monospace,monospace}pre{background:#1e293b;color:#e2e8f0;border-radius:8px;padding:1rem;overflow-x:auto}pre code{background:none;color:inherit;padding:0}img{max-width:100%;border-radius:6px;display:block;margin:.75rem 0}ul[data-type="taskList"]{list-style:none;padding-left:0}ul[data-type="taskList"] li[data-type="taskItem"]{display:flex;align-items:flex-start;gap:8px;margin-bottom:.4rem}ul[data-type="taskList"] li[data-type="taskItem"] label{flex-shrink:0;margin-top:2px;display:flex}ul[data-type="taskList"] li[data-type="taskItem"] label span{display:none}ul[data-type="taskList"] li[data-type="taskItem"] input[type="checkbox"]{appearance:none;-webkit-appearance:none;width:15px;height:15px;border:1.5px solid #d1d5db;border-radius:3px;background:#fff;flex-shrink:0;display:block;margin:0}ul[data-type="taskList"] li[data-type="taskItem"] input[type="checkbox"]:checked{background:#6366f1;border-color:#6366f1;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'8\' viewBox=\'0 0 10 8\'%3E%3Cpath d=\'M1 3.5l3 3 5-5\' stroke=\'%23fff\' stroke-width=\'1.5\' fill=\'none\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:center}ul[data-type="taskList"] li[data-type="taskItem"]>div{flex:1;min-width:0}ul[data-type="taskList"] li[data-type="taskItem"]>div p{margin:0}'
    const full = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>' + esc(title) + '</title><style>' + css + '</style></head><body><h1>' + esc(title) + '</h1>' + htmlBody + '</body></html>'
    dlBlob(full, 'text/html', slug + '.html')
  })

  // ── Markdown download ──────────────────────────────────────────────────────
  document.getElementById('btn-md').addEventListener('click', () => {
    dlBlob(markdown, 'text/markdown', slug + '.md')
  })

  // ── Print (paginated, for paper) ───────────────────────────────────────────
  document.getElementById('btn-print').addEventListener('click', () => {
    window.print()
  })
})
