import { lazy } from 'react'

export default {
  id: 'http-triggers',
  name: 'Webhook Buttons',
  description: 'One-click HTTP requests — webhooks, n8n, Make, Home Assistant',
  icon: 'Zap',
  category: 'utilities',
  component: lazy(() => import('./HttpTriggersWidget')),
  settingsComponent: lazy(() => import('./HttpTriggersSettings')),
  defaultSize: { w: 2, h: 2 },
  minSize: { w: 1, h: 1 },
  maxSize: { w: 6, h: 6 },
  defaultConfig: { triggers: [] },
  permissions: [],
}
