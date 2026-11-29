import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { apiFetch } from '@/api/apiFetch'
import { getErrorMessage } from '@/api/errors'
import { useCart } from '@/cart/CartContext'
import { translate } from '@/i18n/translate'

import './PaymentSuccess.css'

const inFlight = new Map<string, Promise<Response>>()

function confirmOnce(sessionId: string) {
    let p = inFlight.get(sessionId)
    if (!p) {
        p = apiFetch('/api/payments/confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }),
        })
        inFlight.set(sessionId, p)
    }
    return p
}

function PaymentSuccess() {
    const [params] = useSearchParams()
    const { clearCart } = useCart()
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
    const [error, setError] = useState<string | null>(null)
    const sessionId = params.get('session_id')

    useEffect(() => {
        if (!sessionId) {
            setStatus('error')
            setError(translate('errors.PaymentFailed'))
            return
        }

        let active = true

        async function confirm(id: string) {
            try {
                const res = await confirmOnce(id)

                if (!active) return

                if (!res.ok) {
                    setStatus('error')
                    setError(await getErrorMessage(res.clone()))
                    return
                }

                clearCart()
                setStatus('success')
            } catch {
                if (!active) return
                setStatus('error')
                setError(translate('errors.NoConnection'))
            }
        }

        confirm(sessionId)

        return () => {
            active = false
        }
    }, [sessionId])

    return (
        <main className='payment-result'>
            <div className='payment-card'>
                {status === 'loading' && <p>{translate('payment.confirming')}</p>}

                {status === 'success' && (
                    <>
                        <h1>{translate('payment.successTitle')}</h1>
                        <p>{translate('payment.successMessage')}</p>
                        <Link to='/orders' className='payment-link'>
                            {translate('payment.viewOrders')}
                        </Link>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <h1>{translate('payment.errorTitle')}</h1>
                        <p className='payment-error'>{error}</p>
                        <Link to='/cart' className='payment-link'>
                            {translate('payment.backCart')}
                        </Link>
                    </>
                )}
            </div>
        </main>
    )
}

export default PaymentSuccess
