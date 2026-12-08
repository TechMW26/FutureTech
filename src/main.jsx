import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

const initialData = JSON.parse(document.getElementById('site-initial-data')?.textContent || '{}')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App initialSettings={initialData.settings} initialPosts={initialData.posts} />
    </BrowserRouter>
  </StrictMode>,
)
