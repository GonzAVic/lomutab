import CalendarWidget from './CalendarWidget'
import CalendarSettings from './CalendarSettings'

export default {
  id: 'calendar',
  name: 'Calendar',
  description: 'Monthly calendar with today highlighted',
  icon: 'CalendarDays',
  category: 'utilities',

  component: CalendarWidget,
  settingsComponent: CalendarSettings,

  defaultSize: { w: 2, h: 3 },
  minSize: { w: 2, h: 3 },
  maxSize: { w: 4, h: 4 },

  defaultConfig: {
    startOnMonday: true,
  },

  permissions: [],
}
