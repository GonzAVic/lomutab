import React from 'react'
import ReactDOM from 'react-dom/client'
import SidePanelApp from './SidePanelApp'
import { ProProvider } from '@/shared/ProContext'
import '../shared/globals.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProProvider>
      <SidePanelApp />
    </ProProvider>
  </React.StrictMode>
)
