;(function () {
  if (window._lomuAutoDocInstalled) return
  window._lomuAutoDocInstalled = true

  let active = false
  let stepNum = 0

  function handleClick(e) {
    if (!active || e.button !== 0) return
    const el = e.target
    const text = (el.textContent || el.value || el.alt || el.title || el.placeholder || '')
      .trim().replace(/\s+/g, ' ').slice(0, 80)
    const data = {
      stepNum,
      viewX: e.clientX,
      viewY: e.clientY,
      dpr: window.devicePixelRatio || 1,
      elementText: text,
      tagName: el.tagName.toLowerCase(),
      href: el.closest('a')?.href ?? null,
      domain: location.hostname,
    }
    stepNum++
    chrome.runtime.sendMessage({ type: 'LOMU_AUTODOC_CLICK', ...data }).catch(() => {})
  }

  window.startAutoDoc = function (startNum) {
    stepNum = typeof startNum === 'number' ? startNum : 0
    active = true
    document.addEventListener('click', handleClick, true)
  }

  window.stopAutoDoc = function () {
    active = false
    document.removeEventListener('click', handleClick, true)
  }
})()
