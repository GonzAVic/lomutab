import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { PLANS } from './plans'

const CACHE_TTL = 24 * 60 * 60 * 1000 // 24h

const ProContext = createContext({ plan: 'free', isPro: false, isLoading: true })

async function validateWithLemonSqueezy(licenseKey) {
  // TODO: fill in once Lemon Squeezy products are created
  // const variantId = PLANS.pro.lemonsqueezy.monthlyVariantId
  try {
    const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ license_key: licenseKey }),
    })
    if (!res.ok) return 'free'
    const json = await res.json()
    return json.data?.attributes?.status === 'active' ? 'pro' : 'free'
  } catch {
    return 'free'
  }
}

async function resolvePlan(licenseKey) {
  // Dev shortcut — avoids hitting the API during development
  if (import.meta.env.DEV && licenseKey === 'LOMU-DEV') return 'pro'
  return validateWithLemonSqueezy(licenseKey)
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
    const plan = await resolvePlan(trimmed)
    await chrome.storage.sync.set({
      pro_license_key: trimmed,
      pro_plan: plan,
      pro_validated_at: Date.now(),
    })
    setState(s => ({ ...s, plan, licenseKey: trimmed }))
    return plan
  }, [])

  const deactivate = useCallback(async () => {
    await chrome.storage.sync.remove(['pro_license_key', 'pro_plan', 'pro_validated_at'])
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
