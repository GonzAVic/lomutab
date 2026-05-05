import PomodoroWidget from './PomodoroWidget'
import PomodoroSettings from './PomodoroSettings'

export default {
  id: 'pomodoro',
  name: 'Pomodoro',
  description: '25/5 focus timer with session tracking',
  icon: 'Timer',
  category: 'productivity',

  component: PomodoroWidget,
  settingsComponent: PomodoroSettings,

  defaultSize: { w: 2, h: 3 },
  minSize: { w: 2, h: 3 },
  maxSize: { w: 3, h: 4 },

  defaultConfig: {
    workDuration: 25,
    breakDuration: 5,
    longBreakDuration: 15,
    sessionsUntilLongBreak: 4,
    autoStart: false,
  },

  permissions: [],
}
