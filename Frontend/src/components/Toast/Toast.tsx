import { useEffect, useState } from 'react'

import { translate } from '@/i18n/translate'

import './Toast.css'

type ToastType = 'success' | 'error' | 'info'

type ToastItem = {
    id: number
    message: string
    type: ToastType
}

const DURATION_MS = 4000
const MAX_VISIBLE = 4

let nextId = 0
let listener: ((item: ToastItem) => void) | null = null

function show(message: string, type: ToastType) {
    if (!message) return
    listener?.({ id: nextId++, message, type })
}

export const toast = {
    success: (message: string) => show(message, 'success'),
    error: (message: string) => show(message, 'error'),
    info: (message: string) => show(message, 'info'),
}

const ICONS: Record<ToastType, string> = { success: '✓', error: '!', info: 'i' }

export default function Toaster() {
    const [items, setItems] = useState<ToastItem[]>([])

    function dismiss(id: number) {
        setItems((prev) => prev.filter((t) => t.id !== id))
    }

    useEffect(() => {
        listener = (item) => {
            setItems((prev) => {
                const withoutDuplicate = prev.filter(
                    (t) => !(t.message === item.message && t.type === item.type),
                )
                return [...withoutDuplicate, item].slice(-MAX_VISIBLE)
            })
            setTimeout(() => dismiss(item.id), DURATION_MS)
        }
        return () => {
            listener = null
        }
    }, [])

    return (
        <div className='toast-container' role='status' aria-live='polite'>
            {items.map((item) => (
                <div key={item.id} className={`toast toast-${item.type}`}>
                    <span className='toast-icon' aria-hidden='true'>
                        {ICONS[item.type]}
                    </span>
                    <span className='toast-message'>{item.message}</span>
                    <button
                        type='button'
                        className='toast-close'
                        onClick={() => dismiss(item.id)}
                        aria-label={translate('toast.close')}
                    >
                        ×
                    </button>
                </div>
            ))}
        </div>
    )
}
