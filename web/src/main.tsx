import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/be-vietnam-pro/vietnamese-400.css'
import '@fontsource/be-vietnam-pro/vietnamese-600.css'
import '@fontsource/be-vietnam-pro/latin-400.css'
import '@fontsource/be-vietnam-pro/latin-600.css'
import '@fontsource/vt323/latin-400.css'
import '@fontsource/vt323/vietnamese-400.css'
import './styles.css'
import { App } from './App'
import { UiProvider } from './Dialogs'

// Đăng ký service worker để app cài được về máy. Lỗi thì bỏ qua, app vẫn chạy bình thường.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <UiProvider>
      <App />
    </UiProvider>
  </React.StrictMode>,
)
