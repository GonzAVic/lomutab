// Layout presets — applied when the user starts fresh or picks a starter kit.
// Each item: { widgetId, x, y, w, h, config? }
// Grid: 12 columns, 80px row height.

export const PRESETS = [
  {
    id: 'developer',
    name: 'Developer',
    description: 'Clock, notes, bookmarks and a calculator always at hand.',
    emoji: '💻',
    widgets: [
      { widgetId: 'clock',       x: 0, y: 0, w: 2, h: 2 },
      { widgetId: 'notes',       x: 2, y: 0, w: 3, h: 3 },
      { widgetId: 'bookmarks',   x: 5, y: 0, w: 3, h: 3 },
      { widgetId: 'calculator',  x: 0, y: 2, w: 2, h: 4 },
    ],
  },
  {
    id: 'focus',
    name: 'Focus',
    description: 'Pomodoro timer front and center. Stay on task.',
    emoji: '🎯',
    widgets: [
      { widgetId: 'pomodoro',  x: 0, y: 0, w: 2, h: 3 },
      { widgetId: 'clock',     x: 2, y: 0, w: 2, h: 2 },
      { widgetId: 'calendar',  x: 4, y: 0, w: 2, h: 4 },
      { widgetId: 'notes',     x: 0, y: 3, w: 4, h: 3 },
    ],
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Just the essentials. Clock and calendar, nothing else.',
    emoji: '✦',
    widgets: [
      { widgetId: 'clock',    x: 0, y: 0, w: 2, h: 2 },
      { widgetId: 'calendar', x: 2, y: 0, w: 2, h: 4 },
    ],
  },
  {
    id: 'productivity',
    name: 'Productivity',
    description: 'Timer, notes, docs and calendar for your daily workflow.',
    emoji: '⚡',
    widgets: [
      { widgetId: 'pomodoro',  x: 0, y: 0, w: 2, h: 3 },
      { widgetId: 'notes',     x: 2, y: 0, w: 3, h: 3 },
      { widgetId: 'calendar',  x: 5, y: 0, w: 2, h: 4 },
      { widgetId: 'docs',      x: 0, y: 3, w: 5, h: 3 },
    ],
  },
]
