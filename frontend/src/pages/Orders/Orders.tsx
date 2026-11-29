import { useState } from 'react'

import { useAuth } from '@/context/AuthContext'
import { translate } from '@/i18n/translate'
import Pagination from '@/components/Pagination/Pagination'
import OrderCard from './OrderCard'
import { ORDERS_PAGE_SIZE, useOrders } from './useOrders'

import './Orders.css'

function Orders() {
    const { user } = useAuth()
    const isAdmin = user?.role === 'Admin'

    const [view, setView] = useState<'all' | 'mine'>(isAdmin ? 'all' : 'mine')
    const [page, setPage] = useState(1)

    const showAll = isAdmin && view === 'all'
    const orders = useOrders(showAll ? '/api/admin/orders' : '/api/orders', page)

    function switchView(next: 'all' | 'mine') {
        setView(next)
        setPage(1)
    }

    function changePage(next: number) {
        setPage(next)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    return (
        <main className='orders-page'>
            <div className='orders-header'>
                <h1 className='orders-title'>{translate('orders.title')}</h1>

                {isAdmin && (
                    <div className='orders-tabs'>
                        <button
                            type='button'
                            className={`orders-tab ${view === 'all' ? 'active' : ''}`}
                            onClick={() => switchView('all')}
                        >
                            {translate('orders.allOrders')}
                        </button>
                        <button
                            type='button'
                            className={`orders-tab ${view === 'mine' ? 'active' : ''}`}
                            onClick={() => switchView('mine')}
                        >
                            {translate('orders.myOrders')}
                        </button>
                    </div>
                )}
            </div>

            {orders.loading && orders.items.length === 0 ? (
                <p className='orders-empty'>{translate('common.loading')}</p>
            ) : orders.items.length === 0 ? (
                <p className='orders-empty'>{translate('orders.empty')}</p>
            ) : (
                <div className='orders-list'>
                    {orders.items.map((order) => (
                        <OrderCard
                            key={order.id}
                            order={order}
                            showUser={showAll}
                            onCancel={showAll ? orders.cancelOrder : undefined}
                        />
                    ))}
                </div>
            )}

            <Pagination
                page={page}
                pageSize={ORDERS_PAGE_SIZE}
                totalCount={orders.totalCount}
                onChange={changePage}
            />
        </main>
    )
}

export default Orders
