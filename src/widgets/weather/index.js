import WeatherWidget from './WeatherWidget'
import WeatherSettings from './WeatherSettings'

export default {
  id: 'weather',
  name: 'Weather',
  description: 'Current weather for any city',
  icon: 'CloudSun',
  category: 'info',

  component: WeatherWidget,
  settingsComponent: WeatherSettings,

  defaultSize: { w: 2, h: 2 },
  minSize: { w: 2, h: 2 },
  maxSize: { w: 4, h: 3 },

  defaultConfig: {
    apiKey: '',
    city: '',
    units: 'metric',
  },

  permissions: [],
}
