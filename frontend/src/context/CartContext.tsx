import { createContext, useContext, useEffect, useRef, useState } from 'react'

import { apiFetch } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { useAuth } from '@/context/AuthContext'
import { translate } from '@/i18n/translate'
import { toast } from '@/components/Toast/Toast'

type CartContextValue = {
    cartIds: Set<string>
    count: number
    addToCart: (id: string, name?: string) => Promise<boolean>
    removeFromCart: (id: string, name?: string) => Promise<boolean>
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

    async function setInCart(id: string, present: boolean, name?: string) {
        if (!user) {
            toast.error(translate('errors.MustBeLoggedIn'))
            return false
        }
        if (pending.current.has(id)) return false
        pending.current.add(id)

        setCartIds((prev) => withId(prev, id, present))

        try {
            const response = await apiFetch(`/api/cart/${id}`, {
                method: present ? 'POST' : 'DELETE',
            })
            if (!response.ok) {
                setCartIds((prev) => withId(prev, id, !present))
                await toastResponseError(response)
                return false
            }
            const key = present ? 'toast.addedToCart' : 'toast.removedFromCart'
            const message = translate(key, { name: name ?? '' })
            if (present) toast.success(message)
            else toast.info(message)
            return true
        } catch {
            setCartIds((prev) => withId(prev, id, !present))
            toastConnectionError()
            return false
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
