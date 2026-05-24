import React from 'react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import SettingsPanel from './SettingsPanel'

export default function SettingsDrawer({ open, onOpenChange, onApplyPreset, onShareLayout, shareLayoutCopied }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent
        showHandle={false}
        className="inset-x-auto inset-y-0 right-0 mt-0 h-full w-96 rounded-none rounded-l-[10px] border-l flex flex-col"
      >
        <DrawerHeader>
          <DrawerTitle>Settings</DrawerTitle>
        </DrawerHeader>
        <div className="flex-1 overflow-hidden">
          <SettingsPanel onApplyPreset={onApplyPreset} onShareLayout={onShareLayout} shareLayoutCopied={shareLayoutCopied} />
        </div>
      </DrawerContent>
    </Drawer>
  )
}
