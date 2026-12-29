import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/caveat/600.css'
import './index.css'
import App from './App'
import { enterFromLink } from './store/store'

enterFromLink()
addEventListener('popstate', enterFromLink)

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
