import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { apiFetch } from '@/api/apiFetch'
import { getErrorMessage } from '@/api/errors'
import { useAuth } from '@/auth/AuthContext'
import { translate } from '@/i18n/translate.ts'
import { useToast } from '@/toast/ToastContext'

type CartContextValue = {
    cartIds: Set<string>
    count: number
    addToCart: (id: string, name?: string) => Promise<string | null>
    removeFromCart: (id: string, name?: string) => Promise<string | null>
    clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function withId(set: Set<string>, id: string, present: boolean) {
    const next = new Set(set)
    if (present) next.add(id)
    else next.delete(id)
    return next
}

export function CartProvider({ children }: { children: React.ReactNode }) {
    const [cartIds, setCartIds] = useState<Set<string>>(new Set())
    const pending = useRef(new Set<string>())
    const { user, loading: authLoading } = useAuth()
    const { showToast } = useToast()

    useEffect(() => {
        if (authLoading) return
        if (!user) {
            setCartIds(new Set())
            return
        }
        async function fetchCartIds() {
            try {
                const response = await fetch('/api/cart/ids')
                if (!response.ok) return
                const data: unknown[] = await response.json()
                setCartIds(new Set(data.map((id) => String(id))))
            } catch {}
        }
        fetchCartIds()
    }, [user?.id, authLoading])

    // Optimistic: the UI updates immediately and is rolled back if the request fails.
    async function setInCart(id: string, present: boolean, name?: string) {
        if (!user) {
            const message = translate('errors.MustBeLoggedIn')
            showToast(message, 'error')
            return message
        }
        if (pending.current.has(id)) return null
        pending.current.add(id)

        setCartIds((prev) => withId(prev, id, present))

        try {
            const response = await apiFetch(`/api/cart/${id}`, {
                method: present ? 'POST' : 'DELETE',
            })
            if (!response.ok) {
                setCartIds((prev) => withId(prev, id, !present))
                const message = await getErrorMessage(response)
                showToast(message, 'error')
                return message
            }
            showToast(
                translate(present ? 'toast.addedToCart' : 'toast.removedFromCart', {
                    name: name ?? '',
                }),
                present ? 'success' : 'info',
            )
            return null
        } catch {
            setCartIds((prev) => withId(prev, id, !present))
            const message = translate('errors.NoConnection')
            showToast(message, 'error')
            return message
        } finally {
            pending.current.delete(id)
        }
    }

    function addToCart(id: string, name?: string) {
        return setInCart(id, true, name)
    }

    function removeFromCart(id: string, name?: string) {
        return setInCart(id, false, name)
    }

    function clearCart() {
        setCartIds(new Set())
    }

    return (
        <CartContext.Provider
            value={{ cartIds, count: cartIds.size, addToCart, removeFromCart, clearCart }}
        >
            {children}
        </CartContext.Provider>
    )
}

export function useCart() {
    const ctx = useContext(CartContext)
    if (!ctx) throw new Error('useCart must be used inside CartProvider')
    return ctx
}
