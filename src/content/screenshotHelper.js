let activeHelper = null

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'LOMU_SCREENSHOT_TAKEN') {
    injectHelper(message.dataURL)
  }
})

function dismiss() {
  if (!activeHelper) return
  const helper = activeHelper
  activeHelper = null
  const panel = helper.shadowRoot?.querySelector('.helper')
  if (panel) {
    panel.style.animation = 'slideDown 0.2s ease-in forwards'
    setTimeout(() => helper.remove(), 200)
  } else {
    helper.remove()
  }
}

function injectHelper(dataURL) {
  // Remove any existing helper
  activeHelper?.remove()

  const host = document.createElement('div')
  host.id = '__lomu-screenshot-helper'
  host.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:2147483647;pointer-events:none;'
  document.body.appendChild(host)
  activeHelper = host

  const shadow = host.attachShadow({ mode: 'open' })

  shadow.innerHTML = `
    <style>
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

      .helper {
        pointer-events: all;
        width: 248px;
        background: #18181b;
        border: 1px solid #3f3f46;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 8px 40px rgba(0,0,0,0.5), 0 2px 8px rgba(0,0,0,0.3);
        animation: slideUp 0.28s cubic-bezier(0.34, 1.4, 0.64, 1) forwards;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        -webkit-font-smoothing: antialiased;
      }

      @keyframes slideUp {
        from { opacity: 0; transform: translateY(16px) scale(0.95); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }

      @keyframes slideDown {
        from { opacity: 1; transform: translateY(0) scale(1); }
        to   { opacity: 0; transform: translateY(12px) scale(0.95); }
      }

      /* Thumbnail */
      .thumb-wrap {
        position: relative;
        width: 100%;
        height: 134px;
        background: #09090b;
        overflow: hidden;
        cursor: pointer;
      }

      .thumb {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: top center;
        display: block;
        transition: transform 0.2s;
      }

      .thumb-wrap:hover .thumb { transform: scale(1.02); }

      .close {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: none;
        background: rgba(0,0,0,0.55);
        backdrop-filter: blur(6px);
        color: #fff;
        font-size: 15px;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s;
      }
      .close:hover { background: rgba(0,0,0,0.85); }

      /* Body */
      .body {
        padding: 10px 12px 0;
      }

      .label {
        font-size: 10px;
        font-weight: 600;
        color: #52525b;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        margin-bottom: 8px;
      }

      /* Action buttons */
      .actions {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 6px;
        margin-bottom: 10px;
      }

      .btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        padding: 8px 4px;
        border-radius: 8px;
        border: 1px solid #3f3f46;
        background: #27272a;
        color: #d4d4d8;
        font-family: inherit;
        font-size: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.12s, border-color 0.12s, transform 0.1s;
        letter-spacing: 0.02em;
      }

      .btn:hover { background: #3f3f46; border-color: #52525b; transform: translateY(-1px); }
      .btn:active { transform: translateY(0); }

      .btn.edit { background: #6366f1; border-color: #6366f1; color: #fff; }
      .btn.edit:hover { background: #4f46e5; border-color: #4f46e5; }

      .btn.success { background: #16a34a !important; border-color: #16a34a !important; color: #fff !important; }

      .btn svg { flex-shrink: 0; }

      /* Auto-dismiss progress */
      .progress {
        height: 2px;
        background: #27272a;
      }

      .progress-bar {
        height: 100%;
        background: #6366f1;
        width: 100%;
      }
    </style>

    <div class="helper">
      <div class="thumb-wrap" id="thumbWrap">
        <img class="thumb" src="${dataURL}" alt="Screenshot" />
        <button class="close" id="closeBtn" title="Dismiss">×</button>
      </div>
      <div class="body">
        <div class="label">Screenshot ready</div>
        <div class="actions">
          <button class="btn" id="downloadBtn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download
          </button>
          <button class="btn" id="copyBtn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
            Copy
          </button>
          <button class="btn edit" id="editBtn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Edit
          </button>
        </div>
      </div>
      <div class="progress">
        <div class="progress-bar" id="progressBar"></div>
      </div>
    </div>
  `

  // Auto-dismiss timer (8s)
  const DURATION = 8000
  const bar = shadow.getElementById('progressBar')
  bar.style.transition = `width ${DURATION}ms linear`
  requestAnimationFrame(() => { bar.style.width = '0%' })
  const timer = setTimeout(dismiss, DURATION)

  function cancelTimer() {
    clearTimeout(timer)
    bar.style.transition = 'none'
    bar.style.width = '100%'
  }

  shadow.getElementById('closeBtn').onclick = () => { cancelTimer(); dismiss() }

  // Thumbnail click = fullscreen preview in new tab
  shadow.getElementById('thumbWrap').onclick = (e) => {
    if (e.target.id === 'closeBtn') return
    const w = window.open()
    w.document.write(`<body style="margin:0;background:#000"><img src="${dataURL}" style="max-width:100%;display:block"></body>`)
  }

  // Download
  shadow.getElementById('downloadBtn').onclick = () => {
    cancelTimer()
    const a = document.createElement('a')
    a.href = dataURL
    a.download = `screenshot-${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.png`
    a.click()
    dismiss()
  }

  // Copy to clipboard
  shadow.getElementById('copyBtn').onclick = async () => {
    cancelTimer()
    const btn = shadow.getElementById('copyBtn')
    try {
      const res = await fetch(dataURL)
      const blob = await res.blob()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      btn.classList.add('success')
      btn.querySelector('svg').outerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
      setTimeout(dismiss, 1200)
    } catch {
      btn.textContent = 'Failed'
    }
  }

  // Edit in side panel
  shadow.getElementById('editBtn').onclick = () => {
    cancelTimer()
    chrome.runtime.sendMessage({ type: 'LOMU_SCREENSHOT_EDIT' })
    dismiss()
  }
}
