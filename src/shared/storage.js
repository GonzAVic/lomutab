// Fallback to localStorage when chrome.storage is not available (outside extension context)
const isExtension = typeof chrome !== 'undefined' && chrome.storage

const localFallback = {
  get: (keys) =>
    Promise.resolve(
      Object.fromEntries(
        (Array.isArray(keys) ? keys : Object.keys(keys)).map((k) => {
          const val = localStorage.getItem(k)
          return [k, val ? JSON.parse(val) : undefined]
        })
      )
    ),
  set: (items) => {
    Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)))
    return Promise.resolve()
  },
}

export const storage = {
  get: (keys) =>
    isExtension
      ? new Promise((resolve) => chrome.storage.sync.get(keys, resolve))
      : localFallback.get(keys),
  set: (items) =>
    isExtension
      ? new Promise((resolve) => chrome.storage.sync.set(items, resolve))
      : localFallback.set(items),
  getLocal: (keys) =>
    isExtension
      ? new Promise((resolve) => chrome.storage.local.get(keys, resolve))
      : localFallback.get(keys),
  setLocal: (items) =>
    isExtension
      ? new Promise((resolve) => chrome.storage.local.set(items, resolve))
      : localFallback.set(items),
}
