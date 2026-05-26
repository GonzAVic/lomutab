function openSidePanel() {
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
    if (tab) chrome.sidePanel.open({ windowId: tab.windowId })
  })
}

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId })
})

chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-side-panel') openSidePanel()
})

// ── Pomodoro badge ────────────────────────────────────────────────────────────

const POMODORO_KEY = 'pomodoro_shared_state'
let _lastBadgeText = ''

function updatePomodoroBadge(state) {
  if (!state?.running) {
    if (_lastBadgeText === '') return
    _lastBadgeText = ''
    chrome.action.setBadgeText({ text: '' })
    return
  }
  const { timeLeft, mode } = state
  const text = timeLeft >= 60 ? `${Math.ceil(timeLeft / 60)}m` : `${timeLeft}s`
  if (text === _lastBadgeText) return
  _lastBadgeText = text
  chrome.action.setBadgeText({ text })
  chrome.action.setBadgeBackgroundColor({ color: mode === 'work' ? '#6366f1' : '#22c55e' })
}

// Restore badge on service worker wake-up
chrome.storage.local.get([POMODORO_KEY], (data) => {
  if (data[POMODORO_KEY]) updatePomodoroBadge(data[POMODORO_KEY])
})

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[POMODORO_KEY]) {
    updatePomodoroBadge(changes[POMODORO_KEY].newValue)
  }
})

const CLIPBOARD_KEY = 'clipboard_history'
const CLIPBOARD_MAX = 20
const CLIPBOARD_ENTRY_MAX = 500

// ── Screenshot ────────────────────────────────────────────────────────────────
function getActiveTab(cb) {
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => cb(tab ?? null))
}

// ── Auto-doc state ─────────────────────────────────────────────────────────
let _autoDocTabId = null

function _dataURLtoBlob(dataURL) {
  const [header, b64] = dataURL.split(',')
  const mime = header.split(':')[1].split(';')[0]
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

async function drawAutoDocCallout(dataURL, viewX, viewY, dpr, stepNum) {
  const bitmap = await createImageBitmap(_dataURLtoBlob(dataURL))
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()

  const cx = Math.round(viewX * dpr)
  const cy = Math.round(viewY * dpr)
  const r = Math.round(16 * dpr)

  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(99, 102, 241, 0.18)'
  ctx.fill()
  ctx.strokeStyle = '#6366f1'
  ctx.lineWidth = Math.round(2 * dpr)
  ctx.stroke()

  const outBlob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.85 })
  const buf = await outBlob.arrayBuffer()
  const bytes = new Uint8Array(buf)
  let binary = ''
  const chunk = 8192
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunk, bytes.length)))
  }
  return `data:image/webp;base64,${btoa(binary)}`
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'LOMU_CAPTURE_TAB') {
    getActiveTab((tab) => {
      if (!tab) { sendResponse({ ok: false }); return }
      chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (dataURL) => {
        if (chrome.runtime.lastError || !dataURL) { sendResponse({ ok: false }); return }
        sendResponse({ ok: true, dataURL })
      })
    })
    return true
  }

  if (message.type === 'LOMU_SCREENSHOT') {
    getActiveTab((tab) => {
      if (!tab) { sendResponse({ ok: false }); return }
      chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (dataURL) => {
        if (chrome.runtime.lastError || !dataURL) { sendResponse({ ok: false }); return }
        chrome.storage.session.set({ lomu_screenshot: dataURL })
        chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/content/screenshotHelper.js'] })
          .then(() => chrome.scripting.executeScript({ target: { tabId: tab.id }, func: (url) => injectHelper(url), args: [dataURL] }))
          .catch(() => {})
        sendResponse({ ok: true })
      })
    })
    return true
  }

  if (message.type === 'LOMU_FULL_PAGE') {
    ;(async () => {
      const tab = await new Promise(resolve => getActiveTab(resolve))
      if (!tab || !tab.url || tab.url.startsWith('chrome://')) {
        sendResponse({ ok: false, error: 'Cannot capture this page.' })
        return
      }
      try {
        // Get page dimensions and save current scroll position
        const [{ result: metrics }] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => ({
            scrollHeight: Math.min(document.documentElement.scrollHeight, 12000),
            viewportHeight: window.innerHeight,
            viewportWidth: window.innerWidth,
            dpr: window.devicePixelRatio || 1,
            originalScrollY: window.scrollY,
          }),
        })
        const { scrollHeight, viewportHeight, dpr, originalScrollY } = metrics

        // Capture strips by scrolling through the page
        const strips = []
        let targetY = 0
        while (true) {
          const [{ result: actualY }] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: (y) => { window.scrollTo(0, y); return window.scrollY },
            args: [targetY],
          })
          await new Promise(r => setTimeout(r, 150))
          const stripDataURL = await new Promise((resolve, reject) => {
            chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (d) => {
              if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message))
              else resolve(d)
            })
          })
          strips.push({ dataURL: stripDataURL, y: actualY })
          if (actualY + viewportHeight >= scrollHeight) break
          targetY = actualY + viewportHeight
        }

        // Restore original scroll position
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (y) => window.scrollTo(0, y),
          args: [originalScrollY],
        })

        // Stitch strips onto an OffscreenCanvas
        const W = Math.round(metrics.viewportWidth * dpr)
        const H = Math.round(scrollHeight * dpr)
        const canvas = new OffscreenCanvas(W, H)
        const ctx = canvas.getContext('2d')

        function dataURLtoBlob(dataURL) {
          const [header, b64] = dataURL.split(',')
          const mime = header.split(':')[1].split(';')[0]
          const binary = atob(b64)
          const bytes = new Uint8Array(binary.length)
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
          return new Blob([bytes], { type: mime })
        }

        for (const strip of strips) {
          const bitmap = await createImageBitmap(dataURLtoBlob(strip.dataURL))
          ctx.drawImage(bitmap, 0, Math.round(strip.y * dpr))
          bitmap.close()
        }

        // Export as WebP for smaller size
        const outBlob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.87 })
        const buf = await outBlob.arrayBuffer()
        const bytes = new Uint8Array(buf)
        let binary = ''
        const chunk = 8192
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + chunk, bytes.length)))
        }
        sendResponse({ ok: true, dataURL: `data:image/webp;base64,${btoa(binary)}` })
      } catch (err) {
        sendResponse({ ok: false, error: err.message ?? 'Capture failed' })
      }
    })()
    return true
  }

  if (message.type === 'LOMU_SCREENSHOT_EDIT') {
    getActiveTab((tab) => {
      if (tab) chrome.sidePanel.open({ windowId: tab.windowId })
    })
  }

  if (message.type === 'LOMU_AUTODOC_START') {
    ;(async () => {
      const tab = await new Promise(resolve => getActiveTab(resolve))
      if (!tab || !tab.url || tab.url.startsWith('chrome://')) {
        sendResponse({ ok: false, error: 'Cannot auto-doc this page.' }); return
      }
      _autoDocTabId = tab.id
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: (startNum) => {
            if (!window._lomuAutoDocInstalled) {
              window._lomuAutoDocInstalled = true
              let _active = false
              let _stepNum = 0
              function _handleClick(e) {
                if (!_active || e.button !== 0) return
                const el = e.target
                const text = (el.textContent || el.value || el.alt || el.title || el.placeholder || '')
                  .trim().replace(/\s+/g, ' ').slice(0, 80)
                const meta = {
                  tag: el.tagName?.toLowerCase() || null,
                  type: el.getAttribute?.('type') || null,
                  role: el.getAttribute?.('role') || el.role || null,
                  ariaLabel: el.getAttribute?.('aria-label') || null,
                  href: el.href ? el.href.slice(0, 120) : null,
                  placeholder: el.placeholder || null,
                }
                _stepNum++
                chrome.runtime.sendMessage({
                  type: 'LOMU_AUTODOC_CLICK',
                  stepNum: _stepNum - 1,
                  viewX: e.clientX,
                  viewY: e.clientY,
                  dpr: window.devicePixelRatio || 1,
                  elementText: text,
                  domain: location.hostname,
                  elementMeta: meta,
                }).catch(() => {})
              }
              document.addEventListener('click', _handleClick, true)
              window.startAutoDoc = (n) => {
                _stepNum = typeof n === 'number' ? n : 0
                _active = true
              }
              window.stopAutoDoc = () => {
                _active = false
              }
            }
            window.startAutoDoc(startNum)
          },
          args: [message.startNum ?? 0],
        })
        await chrome.storage.session.set({ lomu_autodoc_active: true })
        sendResponse({ ok: true })
      } catch (err) {
        sendResponse({ ok: false, error: err.message })
      }
    })()
    return true
  }

  if (message.type === 'LOMU_AUTODOC_STOP') {
    ;(async () => {
      if (_autoDocTabId != null) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: _autoDocTabId },
            func: () => { window.stopAutoDoc?.() },
          })
        } catch (_) {}
        _autoDocTabId = null
      }
      await chrome.storage.session.remove(['lomu_autodoc_active', 'lomu_autodoc_event'])
      sendResponse({ ok: true })
    })()
    return true
  }

  if (message.type === 'LOMU_AUTODOC_CLICK') {
    if (sender.tab?.id !== _autoDocTabId) return
    const { stepNum, viewX, viewY, dpr, elementText, domain, elementMeta } = message
    ;(async () => {
      try {
        const tab = await chrome.tabs.get(_autoDocTabId)
        const rawURL = await new Promise((resolve, reject) => {
          chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (d) => {
            if (chrome.runtime.lastError || !d) reject(new Error(chrome.runtime.lastError?.message ?? 'capture failed'))
            else resolve(d)
          })
        })
        const annotated = await drawAutoDocCallout(rawURL, viewX, viewY, dpr, stepNum)
        await chrome.storage.session.set({
          lomu_autodoc_event: { ts: Date.now(), stepNum, dataURL: annotated, elementText, domain, elementMeta },
        })
      } catch (_) {}
    })()
  }
})

chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  if (message.type === 'LOMU_IMPORT_BOOKMARKS') {
    const { title, items } = message
    chrome.bookmarks.create({ title }, (folder) => {
      let done = 0
      if (!items.length) { sendResponse({ ok: true, folderId: folder.id }); return }
      items.forEach(({ title: t, url }) => {
        chrome.bookmarks.create({ parentId: folder.id, title: t, url }, () => {
          done++
          if (done === items.length) sendResponse({ ok: true, folderId: folder.id, folderTitle: title })
        })
      })
    })
    return true
  }

  if (message.type === 'LOMU_IMPORT_DOC') {
    const { name, html } = message
    const id = `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
    const now = Date.now()
    chrome.storage.local.get(['docs_meta'], (data) => {
      const prev = data.docs_meta || { docs: {}, order: [] }
      const next = {
        docs: { ...prev.docs, [id]: { id, name: name || 'Imported doc', updatedAt: now, preview: '' } },
        order: [id, ...prev.order],
      }
      chrome.storage.local.set({ docs_meta: next, [`doc_content_${id}`]: { content: html } }, () => {
        sendResponse({ ok: true, id })
      })
    })
    return true
  }

  if (message.type === 'LOMU_IMPORT_LAYOUT') {
    const { widgets: presetWidgets } = message
    if (!Array.isArray(presetWidgets)) { sendResponse({ ok: false }); return }
    const newLayout = []
    const newWidgets = {}
    const now = Date.now()
    presetWidgets.forEach((item, idx) => {
      const instanceId = `${item.widgetId}-${now + idx}-${Math.random().toString(36).slice(2, 5)}`
      newLayout.push({ i: instanceId, x: item.x ?? 0, y: item.y ?? 0, w: item.w ?? 2, h: item.h ?? 2, minW: item.minW ?? 1, minH: item.minH ?? 1 })
      newWidgets[instanceId] = { widgetId: item.widgetId, config: item.config ?? {} }
    })
    chrome.storage.sync.set({ lomutab_layout: newLayout, lomutab_widgets: newWidgets }, () => {
      sendResponse({ ok: true })
    })
    return true
  }

  if (message.type === 'LOMU_IMPORT_NOTE') {
    const { name, html } = message
    const id = `n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
    const now = Date.now()
    chrome.storage.sync.get(['notes_meta'], (data) => {
      const prev = data.notes_meta || { notes: {}, order: [] }
      const next = {
        notes: { ...prev.notes, [id]: { id, name: name || 'Imported note', updatedAt: now } },
        order: [id, ...prev.order],
      }
      chrome.storage.sync.set({ notes_meta: next, [`note_content_${id}`]: { content: html } }, () => {
        sendResponse({ ok: true, id })
      })
    })
    return true
  }
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'LOMU_HTTP_TRIGGER') {
    const { url, method = 'GET', headers = {}, body } = message
    const opts = { method, headers: { ...headers } }
    if (body && method !== 'GET' && method !== 'HEAD') {
      if (!opts.headers['Content-Type']) opts.headers['Content-Type'] = 'application/json'
      opts.body = body
    }
    fetch(url, opts)
      .then((r) => sendResponse({ ok: true, status: r.status }))
      .catch((err) => sendResponse({ ok: false, error: err.message }))
    return true
  }

  if (message.type === 'LOMU_AI_DESCRIBE') {
    chrome.storage.sync.get(['pro_license_key'], async ({ pro_license_key }) => {
      if (!pro_license_key) { sendResponse({ ok: false }); return }
      const { dataURL, elementMeta } = message
      const mediaType = dataURL.split(';')[0].split(':')[1] || 'image/webp'
      const imageBase64 = dataURL.split(',')[1]
      try {
        const res = await fetch('https://qowtisaugyqynevkmigy.supabase.co/functions/v1/ai-describe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64, mediaType, licenseKey: pro_license_key, elementMeta }),
        })
        const data = await res.json()
        sendResponse(data)
      } catch {
        sendResponse({ ok: false })
      }
    })
    return true
  }

  if (message.type === 'FETCH_RSS') {
    fetch(message.url)
      .then((r) => r.text())
      .then((text) => sendResponse({ ok: true, text }))
      .catch((err) => sendResponse({ ok: false, error: err.message }))
    return true
  }

  if (message.type === 'LOMU_CLIPBOARD') {
    const raw = message.text?.trim()
    if (!raw) return
    const text = raw.length > CLIPBOARD_ENTRY_MAX ? raw.slice(0, CLIPBOARD_ENTRY_MAX) + '…' : raw
    chrome.storage.sync.get([CLIPBOARD_KEY], (data) => {
      const history = data[CLIPBOARD_KEY] ?? []
      const deduped = history.filter((e) => e.text !== text)
      const next = [{ text, ts: Date.now() }, ...deduped].slice(0, CLIPBOARD_MAX)
      chrome.storage.sync.set({ [CLIPBOARD_KEY]: next })
    })
  }
})
