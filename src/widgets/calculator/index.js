import CalculatorWidget from './CalculatorWidget'

export default {
  id: 'calculator',
  name: 'Calculator',
  description: 'Calculator and unit converter',
  icon: 'Calculator',
  category: 'utilities',

  component: CalculatorWidget,
  settingsComponent: null,

  defaultSize: { w: 2, h: 4 },
  minSize: { w: 2, h: 4 },
  maxSize: { w: 3, h: 6 },

  defaultConfig: {},

  permissions: [],
}
