import ClockWidget from './ClockWidget'
import ClockSettings from './ClockSettings'

export default {
  id: 'clock',
  name: 'Clock',
  description: 'Live time and date with timezone support',
  icon: 'Clock',
  category: 'utilities',

  component: ClockWidget,
  settingsComponent: ClockSettings,

  defaultSize: { w: 2, h: 2 },
  minSize: { w: 1, h: 1 },
  maxSize: { w: 6, h: 6 },

  defaultConfig: {
    timezone: 'local',
    format: '24h',
    showDate: true,
    showSeconds: true,
  },

  permissions: [],
}
