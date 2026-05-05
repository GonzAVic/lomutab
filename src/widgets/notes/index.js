import NotesWidget from './NotesWidget'
import NotesSettings from './NotesSettings'

export default {
  id: 'notes',
  name: 'Notes',
  description: 'Rich text notes with autosave',
  icon: 'NotebookPen',
  category: 'productivity',

  component: NotesWidget,
  settingsComponent: NotesSettings,

  defaultSize: { w: 2, h: 3 },
  minSize: { w: 1, h: 2 },
  maxSize: { w: 6, h: 6 },

  defaultConfig: {
    fontSize: 'sm',
  },

  permissions: [],
}
