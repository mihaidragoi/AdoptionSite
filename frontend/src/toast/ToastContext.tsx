import { createContext, useContext, useEffect, useRef, useState } from 'react'

import { translate } from '@/i18n/translate'

import './Toast.css'

export type ToastType = 'success' | 'error' | 'info'

type Toast = {
    id: number
    message: string
    type: ToastType
}

type ToastContextValue = {
    showToast: (message: string, type?: ToastType) => void
}

const TOAST_DURATION_MS = 3500
const MAX_TOASTS = 4

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([])
    const nextId = useRef(0)
    const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

    useEffect(() => {
        const map = timers.current
        return () => map.forEach((t) => clearTimeout(t))
    }, [])

    function dismiss(id: number) {
        clearTimeout(timers.current.get(id))
        timers.current.delete(id)
        setToasts((prev) => prev.filter((t) => t.id !== id))
    }

    function showToast(message: string, type: ToastType = 'success') {
        const id = nextId.current++
        setToasts((prev) => [...prev, { id, message, type }].slice(-MAX_TOASTS))
        timers.current.set(
            id,
            setTimeout(() => dismiss(id), TOAST_DURATION_MS),
        )
    }

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div className='toast-container' role='status' aria-live='polite'>
                {toasts.map((toast) => (
                    <div key={toast.id} className={`toast toast-${toast.type}`}>
                        <span className='toast-icon' aria-hidden='true'>
                            {toast.type === 'success' ? '✓' : toast.type === 'error' ? '!' : 'i'}
                        </span>
                        <span className='toast-message'>{toast.message}</span>
                        <button
                            type='button'
                            className='toast-close'
                            onClick={() => dismiss(toast.id)}
                            aria-label={translate('toast.close')}
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}

export function useToast() {
    const ctx = useContext(ToastContext)
    if (!ctx) throw new Error('useToast must be used inside ToastProvider')
    return ctx
}
