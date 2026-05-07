document.addEventListener('copy', () => {
  const text = window.getSelection()?.toString()?.trim()
  if (!text) return
  chrome.runtime.sendMessage({ type: 'LOMU_CLIPBOARD', text }).catch(() => {})
})
