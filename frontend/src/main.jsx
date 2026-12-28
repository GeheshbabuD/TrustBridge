import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Inter variable font (weights 100-900), bundled from node_modules; no request to a font CDN.
import '@fontsource-variable/inter'
import './index.css'
import { AppProviders } from '@/app/providers/AppProviders'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>,
)
