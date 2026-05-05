import ColorToolsWidget from './ColorToolsWidget'
import ColorToolsSettings from './ColorToolsSettings'

export default {
  id: 'color-tools',
  name: 'Color Tools',
  description: 'HEX, RGB and HSL color converter with palette',
  icon: 'Pipette',
  category: 'utilities',

  component: ColorToolsWidget,
  settingsComponent: ColorToolsSettings,

  defaultSize: { w: 2, h: 4 },
  minSize: { w: 2, h: 3 },
  maxSize: { w: 3, h: 6 },

  defaultConfig: {
    palette: [],
    paletteSize: 10,
    copyFormat: 'hex',
  },

  permissions: [],
}
