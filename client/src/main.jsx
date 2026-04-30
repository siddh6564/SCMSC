import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'  // ← ADD THIS

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>        {/* ← WRAP App with AuthProvider */}
      <App />
    </AuthProvider>
  </BrowserRouter>
)