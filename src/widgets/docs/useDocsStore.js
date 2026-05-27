import { useState, useEffect, useCallback, useRef } from 'react'
import { storage } from '@/shared/storage'

const META_KEY = 'docs_meta'

function makeId() {
  return `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
}

export const docContentKey = (id) => `doc_content_${id}`

function applyMeta(meta, setDocs) {
  if (!meta?.order || !meta?.docs) return
  setDocs(meta.order.map((id) => meta.docs[id]).filter(Boolean))
}

export function useDocsStore() {
  const [docs, setDocs] = useState([])
  const myWriteIds = useRef(new Set())

  useEffect(() => {
    storage.getLocal([META_KEY]).then((data) => {
      applyMeta(data[META_KEY], setDocs)
    })

    function onChanged(changes, area) {
      if (area !== 'local' || !changes[META_KEY]) return
      const newVal = changes[META_KEY].newValue
      if (!newVal) return
      if (myWriteIds.current.has(newVal._wid)) {
        myWriteIds.current.delete(newVal._wid)
        return
      }
      applyMeta(newVal, setDocs)
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onChanged)
      return () => chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [])

  const writeMeta = useCallback((updater) => {
    storage.getLocal([META_KEY]).then((data) => {
      const prev = data[META_KEY] || { docs: {}, order: [] }
      const next = updater(prev)
      const wid = `${Date.now()}-${Math.random()}`
      myWriteIds.current.add(wid)
      storage.setLocal({ [META_KEY]: { ...next, _wid: wid } })
      applyMeta(next, setDocs)
    })
  }, [])

  const createDoc = useCallback(
    (name = 'Untitled') => {
      const id = makeId()
      writeMeta((prev) => ({
        docs: { ...prev.docs, [id]: { id, name, updatedAt: Date.now(), preview: '' } },
        order: [id, ...prev.order],
      }))
      return id
    },
    [writeMeta]
  )

  const renameDoc = useCallback(
    (id, name) => {
      writeMeta((prev) => ({
        ...prev,
        docs: { ...prev.docs, [id]: { ...prev.docs[id], name, updatedAt: Date.now() } },
      }))
    },
    [writeMeta]
  )

  const deleteDoc = useCallback(
    (id) => {
      storage.setLocal({ [docContentKey(id)]: null })
      writeMeta((prev) => ({
        docs: Object.fromEntries(Object.entries(prev.docs).filter(([k]) => k !== id)),
        order: prev.order.filter((i) => i !== id),
      }))
    },
    [writeMeta]
  )

  const updatePreview = useCallback(
    (id, preview) => {
      writeMeta((prev) => {
        if (!prev.docs[id]) return prev
        return {
          ...prev,
          docs: { ...prev.docs, [id]: { ...prev.docs[id], preview, updatedAt: Date.now() } },
        }
      })
    },
    [writeMeta]
  )

  return { docs, createDoc, renameDoc, deleteDoc, updatePreview }
}

// Converts legacy stepBlock nodes to orderedList+listItem so old docs still open correctly.
function migrateStepBlocks(json) {
  if (!json || typeof json !== 'object' || json.type !== 'doc') return json
  function process(nodes) {
    if (!Array.isArray(nodes)) return nodes
    const out = []
    let i = 0
    while (i < nodes.length) {
      if (nodes[i].type === 'stepBlock') {
        const items = []
        while (i < nodes.length && nodes[i].type === 'stepBlock') {
          const n = nodes[i++]
          const liContent = [{ type: 'paragraph', content: n.content ?? [] }]
          if (n.attrs?.src) liContent.push({ type: 'image', attrs: { src: n.attrs.src } })
          items.push({ type: 'listItem', content: liContent })
        }
        out.push({ type: 'orderedList', content: items })
      } else {
        out.push({ ...nodes[i], content: process(nodes[i].content) })
        i++
      }
    }
    return out
  }
  return { ...json, content: process(json.content) }
}

export function useDocContent(docId, editor) {
  const myWriteIds = useRef(new Set())
  const saveTimer = useRef(null)
  const docIdRef = useRef(docId)
  docIdRef.current = docId

  useEffect(() => {
    if (!editor || !docId) return
    storage.getLocal([docContentKey(docId)]).then((data) => {
      const saved = data[docContentKey(docId)]
      const raw = saved?.content ?? saved ?? ''
      editor.commands.setContent(
        raw && typeof raw === 'object' ? migrateStepBlocks(raw) : raw,
        false
      )
    })
  }, [editor, docId])

  useEffect(() => {
    if (!editor || !docId) return
    const key = docContentKey(docId)

    function onChanged(changes, area) {
      if (area !== 'local' || !changes[key]) return
      const newVal = changes[key].newValue
      if (!newVal) return
      if (myWriteIds.current.has(newVal._wid)) {
        myWriteIds.current.delete(newVal._wid)
        return
      }
      const raw = newVal.content ?? newVal
      editor.commands.setContent(
        raw && typeof raw === 'object' ? migrateStepBlocks(raw) : raw,
        false
      )
    }

    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onChanged)
      return () => chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [editor, docId])

  useEffect(() => () => clearTimeout(saveTimer.current), [])

  return useCallback(
    (content) => {
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        const id = docIdRef.current
        if (!id) return
        const wid = `${Date.now()}-${Math.random()}`
        myWriteIds.current.add(wid)
        storage.setLocal({ [docContentKey(id)]: { content, _wid: wid } })
      }, 800)
    },
    []
  )
}
