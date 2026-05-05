import clockDescriptor from './clock'
import worldClockDescriptor from './world-clock'
import calculatorDescriptor from './calculator'
import bookmarksDescriptor from './bookmarks'
import notesDescriptor from './notes'
import weatherDescriptor from './weather'
import pomodoroDescriptor from './pomodoro'
import colorToolsDescriptor from './color-tools'

export const WIDGET_REGISTRY = [clockDescriptor, worldClockDescriptor, calculatorDescriptor, bookmarksDescriptor, notesDescriptor, weatherDescriptor, pomodoroDescriptor, colorToolsDescriptor]

export function getWidget(id) {
  return WIDGET_REGISTRY.find((w) => w.id === id) ?? null
}
