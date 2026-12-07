import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { StoreDataProvider } from './api/storeData'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StoreDataProvider>
      <App />
    </StoreDataProvider>
  </React.StrictMode>,
)
