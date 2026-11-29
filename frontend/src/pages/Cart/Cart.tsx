import { useEffect, useState } from 'react'

import { translate } from '@/i18n/translate'
import { toPetData, type PetData } from '@/types'
import { apiFetch } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { formatPrice } from '@/utils/format'
import { useCart } from '@/context/CartContext'
import { toast } from '@/components/Toast/Toast'
import CartItem from '@/components/CartItem/CartItem'
import AppointmentPicker, { type AppointmentValue } from '@/components/AppointmentPicker/AppointmentPicker'

import './Cart.css'

function Cart() {
    const [items, setItems] = useState<PetData[]>([])
    const [loading, setLoading] = useState(true)
    const [paying, setPaying] = useState(false)
    const [appointment, setAppointment] = useState<AppointmentValue>({ date: '', time: '', minutes: 30 })
    const { removeFromCart } = useCart()

    useEffect(() => {
        async function fetchCart() {
            try {
                const response = await fetch('/api/cart')
                if (!response.ok) {
                    await toastResponseError(response)
                    return
                }
                const data: unknown[] = await response.json()
                setItems(data.map(toPetData))
            } catch {
                toastConnectionError()
            } finally {
                setLoading(false)
            }
        }
        fetchCart()
    }, [])

    async function handleRemove(id: string) {
        const item = items.find((i) => i.id === id)
        setItems((list) => list.filter((i) => i.id !== id))
        const ok = await removeFromCart(id, item?.name)
        if (!ok && item) {
            setItems((list) => (list.some((i) => i.id === id) ? list : [item, ...list]))
        }
    }

    async function handleCheckout() {
        if (!appointment.date || !appointment.time) {
            toast.error(translate('appointment.required'))
            return
        }

        setPaying(true)
        try {
            const response = await apiFetch('/api/payments/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(appointment),
            })
            if (!response.ok) {
                await toastResponseError(response)
                return
            }
            const data: { url: string } = await response.json()
            if (data.url.startsWith('https://checkout.stripe.com/')) {
                window.location.href = data.url
            } else {
                toastConnectionError()
            }
        } catch {
            toastConnectionError()
        } finally {
            setPaying(false)
        }
    }

    const total = items.reduce((sum, item) => sum + item.price, 0)

    return (
        <main className='cart-page'>
            <h1 className='cart-title'>{translate('cart.title')}</h1>

            {loading ? (
                <p className='cart-loading'>{translate('common.loading')}</p>
            ) : items.length === 0 ? (
                <p className='cart-empty'>{translate('cart.empty')}</p>
            ) : (
                <div className='cart-layout'>
                    <div className='cart-items'>
                        {items.map((item) => (
                            <CartItem key={item.id} item={item} onRemove={handleRemove} />
                        ))}
                    </div>

                    <aside className='cart-summary'>
                        <AppointmentPicker value={appointment} onChange={setAppointment} />
                        <div className='cart-summary-row cart-summary-divider'>
                            <span>{translate('cart.pets', { count: items.length })}</span>
                            <span>{formatPrice(total)}</span>
                        </div>
                        <div className='cart-summary-total'>
                            <span>{translate('cart.total')}</span>
                            <strong>{formatPrice(total)}</strong>
                        </div>
                        <button
                            className='cart-checkout-button'
                            onClick={handleCheckout}
                            disabled={paying || !appointment.date || !appointment.time}
                        >
                            {paying ? translate('cart.redirecting') : translate('cart.checkout')}
                        </button>
                    </aside>
                </div>
            )}
        </main>
    )
}

export default Cart
