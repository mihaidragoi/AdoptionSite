import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { formatDateTime, formatPrice } from '@/utils/format'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import type { AdminUserDetails } from '@/types'
import Pagination from '@/components/Pagination/Pagination'
import OrderCard from '../Orders/OrderCard'
import { ORDERS_PAGE_SIZE, useOrders } from '../Orders/useOrders'

import './AdminUser.css'

function AdminUser() {
    const { id } = useParams()
    const userId = Number(id)
    const [details, setDetails] = useState<AdminUserDetails | null>(null)
    const [loading, setLoading] = useState(true)
    const [page, setPage] = useState(1)

    const orders = useOrders(`/api/admin/orders?userId=${userId}`, page)

    useEffect(() => {
        async function fetchUser() {
            setLoading(true)
            try {
                const res = await fetch(`/api/admin/users/${userId}`)
                if (!res.ok) {
                    await toastResponseError(res)
                    setDetails(null)
                    return
                }
                setDetails(await res.json())
            } catch {
                toastConnectionError()
            } finally {
                setLoading(false)
            }
        }
        if (Number.isInteger(userId) && userId > 0) fetchUser()
    }, [userId])

    if (loading) return <p className='admin-user-message'>{translate('common.loading')}</p>
    if (!details) return <p className='admin-user-message'>{translate('errors.UserNotFound')}</p>

    const fields: [string, React.ReactNode][] = [
        [translate('settings.lastName'), details.lastName],
        [translate('settings.firstName'), details.firstName],
        [translate('settings.email'), <a href={`mailto:${details.email}`}>{details.email}</a>],
        [translate('settings.phone'), <a href={`tel:${details.phoneNumber}`}>{details.phoneNumber}</a>],
        [translate('adminUser.role'), translate(`adminUser.roles.${details.role}`)],
        [translate('adminUser.createdAt'), formatDateTime(details.createdAt)],
        [translate('adminUser.id'), `#${details.id}`],
    ]

    const stats: [string, string][] = [
        [translate('adminUser.orders'), String(details.orderCount)],
        [translate('adminUser.cancelledOrders'), String(details.cancelledOrderCount)],
        [translate('adminUser.totalSpent'), formatPrice(details.totalSpent)],
        [translate('adminUser.favourites'), String(details.favouriteCount)],
        [translate('adminUser.cart'), String(details.cartCount)],
    ]

    return (
        <main className='admin-user-page'>
            <Link to='/orders' className='admin-user-back'>
                ← {translate('orders.title')}
            </Link>

            <h1 className='admin-user-title'>
                {details.firstName} {details.lastName}
            </h1>

            <div className='admin-user-grid'>
                <section className='admin-user-card'>
                    <h2>{translate('adminUser.info')}</h2>
                    <dl className='admin-user-fields'>
                        {fields.map(([label, value]) => (
                            <div key={label}>
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className='admin-user-card'>
                    <h2>{translate('adminUser.activity')}</h2>
                    <div className='admin-user-stats'>
                        {stats.map(([label, value]) => (
                            <div key={label} className='admin-user-stat'>
                                <strong>{value}</strong>
                                <span>{label}</span>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <h2 className='admin-user-subtitle'>{translate('adminUser.orderHistory')}</h2>

            {orders.items.length === 0 ? (
                <p className='admin-user-message'>
                    {orders.loading ? translate('common.loading') : translate('orders.empty')}
                </p>
            ) : (
                <div className='orders-list'>
                    {orders.items.map((order) => (
                        <OrderCard key={order.id} order={order} onCancel={orders.cancelOrder} />
                    ))}
                </div>
            )}

            <Pagination
                page={page}
                pageSize={ORDERS_PAGE_SIZE}
                totalCount={orders.totalCount}
                onChange={setPage}
            />
        </main>
    )
}

export default AdminUser
