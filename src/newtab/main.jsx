import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { ProProvider } from '@/shared/ProContext'
import '../shared/globals.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProProvider>
      <App />
    </ProProvider>
  </React.StrictMode>
)
