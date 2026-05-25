import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'

const CACHE_TTL = 24 * 60 * 60 * 1000 // 24h

const ProContext = createContext({ plan: 'free', isPro: false, isLoading: true })

async function lsRequest(endpoint, body) {
  const res = await fetch(`https://api.lemonsqueezy.com/v1/licenses/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) return null
  return res.json()
}

async function resolvePlan(licenseKey) {
  if (import.meta.env.DEV && licenseKey === 'LOMU-DEV') return 'pro'
  try {
    const { ls_instance_id } = await chrome.storage.sync.get(['ls_instance_id'])
    const body = { license_key: licenseKey }
    if (ls_instance_id) body.instance_id = ls_instance_id
    const json = await lsRequest('validate', body)
    return json?.valid && json.license_key?.status === 'active' ? 'pro' : 'free'
  } catch {
    return 'free'
  }
}

export function ProProvider({ children }) {
  const [state, setState] = useState({ plan: 'free', licenseKey: null, isLoading: true })

  useEffect(() => {
    chrome.storage.sync.get(
      ['pro_license_key', 'pro_plan', 'pro_validated_at'],
      async ({ pro_license_key, pro_plan, pro_validated_at }) => {
        const cacheAlive = pro_validated_at && Date.now() - pro_validated_at < CACHE_TTL

        if (cacheAlive && pro_plan) {
          setState({ plan: pro_plan, licenseKey: pro_license_key, isLoading: false })
          return
        }

        if (pro_license_key) {
          const plan = await resolvePlan(pro_license_key)
          await chrome.storage.sync.set({ pro_plan: plan, pro_validated_at: Date.now() })
          setState({ plan, licenseKey: pro_license_key, isLoading: false })
          return
        }

        setState({ plan: 'free', licenseKey: null, isLoading: false })
      }
    )
  }, [])

  const activate = useCallback(async (licenseKey) => {
    const trimmed = licenseKey.trim()

    if (import.meta.env.DEV && trimmed === 'LOMU-DEV') {
      await chrome.storage.sync.set({ pro_license_key: trimmed, pro_plan: 'pro', pro_validated_at: Date.now() })
      setState(s => ({ ...s, plan: 'pro', licenseKey: trimmed }))
      return 'pro'
    }

    try {
      const json = await lsRequest('activate', { license_key: trimmed, instance_name: 'LomuTab' })

      if (json?.activated && json.instance?.id) {
        await chrome.storage.sync.set({
          pro_license_key: trimmed,
          pro_plan: 'pro',
          pro_validated_at: Date.now(),
          ls_instance_id: json.instance.id,
        })
        setState(s => ({ ...s, plan: 'pro', licenseKey: trimmed }))
        return 'pro'
      }

      // Key might already be activated on another instance — fall back to validate
      const plan = await resolvePlan(trimmed)
      await chrome.storage.sync.set({ pro_license_key: trimmed, pro_plan: plan, pro_validated_at: Date.now() })
      setState(s => ({ ...s, plan, licenseKey: trimmed }))
      return plan
    } catch {
      return 'free'
    }
  }, [])

  const deactivate = useCallback(async () => {
    try {
      const { pro_license_key, ls_instance_id } = await chrome.storage.sync.get(['pro_license_key', 'ls_instance_id'])
      if (pro_license_key && ls_instance_id) {
        await lsRequest('deactivate', { license_key: pro_license_key, instance_id: ls_instance_id })
      }
    } catch {}
    await chrome.storage.sync.remove(['pro_license_key', 'pro_plan', 'pro_validated_at', 'ls_instance_id'])
    setState({ plan: 'free', licenseKey: null, isLoading: false })
  }, [])

  return (
    <ProContext.Provider value={{ ...state, isPro: state.plan === 'pro', activate, deactivate }}>
      {children}
    </ProContext.Provider>
  )
}

export function usePro() {
  return useContext(ProContext)
}
