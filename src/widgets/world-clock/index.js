import WorldClockWidget from './WorldClockWidget'
import WorldClockSettings from './WorldClockSettings'

export default {
  id: 'world-clock',
  name: 'World Clock',
  description: 'Multiple timezones at a glance',
  icon: 'Globe',
  category: 'utilities',

  component: WorldClockWidget,
  settingsComponent: WorldClockSettings,

  defaultSize: { w: 2, h: 3 },
  minSize: { w: 1, h: 2 },
  maxSize: { w: 6, h: 6 },

  defaultConfig: {
    clocks: [
      { label: 'New York', timezone: 'America/New_York' },
      { label: 'London', timezone: 'Europe/London' },
      { label: 'Tokyo', timezone: 'Asia/Tokyo' },
    ],
    format: '24h',
  },

  permissions: [],
}
