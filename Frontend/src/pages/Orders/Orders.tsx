import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '@/auth/AuthContext'
import { getErrorMessage } from '@/api/errors'
import { translate } from '@/i18n/translate'

import './Orders.css'

type OrderItemData = {
    petId: number
    petName: string
    imageUrl: string | null
    unitPrice: number
}

type OrderData = {
    id: number
    createdAt: string
    status: string
    totalAmount: number
    userName?: string
    userEmail?: string
    items: OrderItemData[]
}

function Orders() {
    const { user } = useAuth()
    const isAdmin = user?.role === 'Admin'

    const [view, setView] = useState<'all' | 'mine'>(isAdmin ? 'all' : 'mine')
    const [orders, setOrders] = useState<OrderData[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let active = true

        async function fetchOrders() {
            setLoading(true)
            setError(null)
            const endpoint = isAdmin && view === 'all' ? '/api/admin/orders' : '/api/orders'

            try {
                const res = await fetch(endpoint)
                if (!res.ok) {
                    if (active) setError(await getErrorMessage(res))
                    return
                }
                const data: OrderData[] = await res.json()
                if (active) setOrders(data)
            } catch {
                if (active) setError(translate('errors.NoConnection'))
            } finally {
                if (active) setLoading(false)
            }
        }

        fetchOrders()
        return () => {
            active = false
        }
    }, [isAdmin, view])

    return (
        <main className='orders-page'>
            <div className='orders-header'>
                <h1 className='orders-title'>{translate('orders.title')}</h1>

                {isAdmin && (
                    <div className='orders-tabs'>
                        <button
                            type='button'
                            className={`orders-tab ${view === 'all' ? 'active' : ''}`}
                            onClick={() => setView('all')}
                        >
                            {translate('orders.allOrders')}
                        </button>
                        <button
                            type='button'
                            className={`orders-tab ${view === 'mine' ? 'active' : ''}`}
                            onClick={() => setView('mine')}
                        >
                            {translate('orders.myOrders')}
                        </button>
                    </div>
                )}
            </div>

            {error && <p className='orders-error'>{error}</p>}

            {loading ? (
                <p className='orders-empty'>{translate('common.loading')}</p>
            ) : orders.length === 0 ? (
                <p className='orders-empty'>{translate('orders.empty')}</p>
            ) : (
                <div className='orders-list'>
                    {orders.map((order) => (
                        <article key={order.id} className='order-card'>
                            <div className='order-card-header'>
                                <div>
                                    <strong className='order-id'>
                                        {translate('orders.orderNumber', { id: order.id })}
                                    </strong>
                                    <span className='order-date'>
                                        {new Date(order.createdAt).toLocaleString()}
                                    </span>
                                    {order.userEmail && (
                                        <p className='order-user'>
                                            {order.userName} ({order.userEmail})
                                        </p>
                                    )}
                                </div>

                                <div className='order-meta'>
                                    <span className={`order-status order-status-${order.status.toLowerCase()}`}>
                                        {translate(`orders.status.${order.status}`)}
                                    </span>
                                    <strong className='order-total'>{order.totalAmount} RON</strong>
                                </div>
                            </div>

                            <ul className='order-items'>
                                {order.items.map((item) => (
                                    <li key={item.petId} className='order-item'>
                                        {item.imageUrl && (
                                            <img
                                                src={item.imageUrl}
                                                alt={item.petName}
                                                className='order-item-image'
                                            />
                                        )}
                                        <Link to={`/pets/${item.petId}`} className='order-item-name'>
                                            {item.petName}
                                        </Link>
                                        <span className='order-item-price'>{item.unitPrice} RON</span>
                                    </li>
                                ))}
                            </ul>
                        </article>
                    ))}
                </div>
            )}
        </main>
    )
}

export default Orders
