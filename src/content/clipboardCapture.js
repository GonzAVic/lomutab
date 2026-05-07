document.addEventListener('copy', () => {
  const text = window.getSelection()?.toString()?.trim()
  if (!text) return
  chrome.runtime.sendMessage({ type: 'LOMU_CLIPBOARD', text }).catch(() => {})
})

// Expose extension ID so lomutab.com share page can detect installation
document.documentElement.dataset.lomuId = chrome.runtime.id
window.dispatchEvent(new CustomEvent('lomu:ready', { detail: { id: chrome.runtime.id } }))
