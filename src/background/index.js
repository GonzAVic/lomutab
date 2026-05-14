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

  if (message.type === 'LOMU_SCREENSHOT_EDIT') {
    getActiveTab((tab) => {
      if (tab) chrome.sidePanel.open({ windowId: tab.windowId })
    })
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
