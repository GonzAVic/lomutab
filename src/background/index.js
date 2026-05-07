chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId })
})

const CLIPBOARD_KEY = 'clipboard_history'
const CLIPBOARD_MAX = 50

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'FETCH_RSS') {
    fetch(message.url)
      .then((r) => r.text())
      .then((text) => sendResponse({ ok: true, text }))
      .catch((err) => sendResponse({ ok: false, error: err.message }))
    return true
  }

  if (message.type === 'LOMU_CLIPBOARD') {
    const text = message.text?.trim()
    if (!text) return
    chrome.storage.local.get([CLIPBOARD_KEY], (data) => {
      const history = data[CLIPBOARD_KEY] ?? []
      const deduped = history.filter((e) => e.text !== text)
      const next = [{ text, ts: Date.now() }, ...deduped].slice(0, CLIPBOARD_MAX)
      chrome.storage.local.set({ [CLIPBOARD_KEY]: next })
    })
  }
})
