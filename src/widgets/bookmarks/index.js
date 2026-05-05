import BookmarksWidget from './BookmarksWidget'
import BookmarksSettings from './BookmarksSettings'

export default {
  id: 'bookmarks',
  name: 'Bookmarks',
  description: 'Quick access to your bookmarks and folders',
  icon: 'Bookmark',
  category: 'utilities',

  component: BookmarksWidget,
  settingsComponent: BookmarksSettings,

  defaultSize: { w: 2, h: 3 },
  minSize: { w: 1, h: 2 },
  maxSize: { w: 6, h: 6 },

  defaultConfig: {
    rootFolderId: '1',
  },

  permissions: ['bookmarks'],
}
