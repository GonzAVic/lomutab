// Always expose extension ID so lomutab.com share page can detect installation
document.documentElement.dataset.lomuId = chrome.runtime.id
window.dispatchEvent(new CustomEvent('lomu:ready', { detail: { id: chrome.runtime.id } }))

let isListening = false

function handleCopy() {
  const text = window.getSelection()?.toString()?.trim()
  if (!text) return
  chrome.runtime.sendMessage({ type: 'LOMU_CLIPBOARD', text }).catch(() => {})
}

function setActive(enabled) {
  if (enabled && !isListening) {
    document.addEventListener('copy', handleCopy)
    isListening = true
  } else if (!enabled && isListening) {
    document.removeEventListener('copy', handleCopy)
    isListening = false
  }
}

chrome.storage.local.get(['sidepanel_modules'], (data) => {
  const enabled = data.sidepanel_modules?.clipboard ?? true
  setActive(enabled)
})

chrome.storage.onChanged.addListener((changes) => {
  if (changes.sidepanel_modules) {
    const enabled = changes.sidepanel_modules.newValue?.clipboard ?? true
    setActive(enabled)
  }
})
