import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import './i18n/index.ts'
import { installApiFetch } from './api/config.ts'

import './index.css'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { CartProvider } from './context/CartContext.tsx'
import { FavouritesProvider } from './context/FavouritesContext.tsx'

installApiFetch()

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
            <AuthProvider>
                <CartProvider>
                    <FavouritesProvider>
                        <App />
                    </FavouritesProvider>
                </CartProvider>
            </AuthProvider>
        </BrowserRouter>
    </StrictMode>,
)
