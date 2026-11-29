import { Link } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { formatDate, formatDateTime, formatPrice } from '@/utils/format'
import type { OrderData } from '@/types'

import './Orders.css'
import { apiUrl } from '@/api/config'

type OrderCardProps = {
    order: OrderData
    showUser?: boolean
    onCancel?: (order: OrderData) => void
}

export default function OrderCard({ order, showUser, onCancel }: OrderCardProps) {
    const canCancel = onCancel && order.status === 'Paid'

    return (
        <article className='order-card'>
            <div className='order-card-header'>
                <div>
                    <strong className='order-id'>
                        {translate('orders.orderNumber', { id: order.id })}
                    </strong>
                    <span className='order-date'>{formatDateTime(order.createdAt)}</span>
                    {showUser && (
                        <p className='order-user'>
                            {translate('orders.customer')}:{' '}
                            <Link to={`/administratorSettings/users/${order.userId}`}>
                                {order.userName}
                            </Link>{' '}
                            ({order.userEmail})
                        </p>
                    )}
                </div>

                <div className='order-meta'>
                    <span className={`order-status order-status-${order.status.toLowerCase()}`}>
                        {translate(`orders.status.${order.status}`)}
                    </span>
                    <strong className='order-total'>{formatPrice(order.totalAmount)}</strong>
                </div>
            </div>

            {order.appointmentDate && order.appointmentTime && (
                <p className='order-appointment'>
                    {translate('appointment.orderLabel', {
                        date: formatDate(order.appointmentDate),
                        time: order.appointmentTime.slice(0, 5),
                        count: order.appointmentMinutes ?? 0,
                    })}
                </p>
            )}

            <ul className='order-items'>
                {order.items.map((item) => (
                    <li key={item.petId} className='order-item'>
                        {item.imageUrl && (
                            <img src={apiUrl(item.imageUrl)} alt={item.petName} className='order-item-image' />
                        )}
                        <Link to={`/pets/${item.petId}`} className='order-item-name'>
                            {item.petName}
                        </Link>
                        <span className='order-item-price'>{formatPrice(item.unitPrice)}</span>
                    </li>
                ))}
            </ul>

            {canCancel && (
                <div className='order-actions'>
                    <button type='button' className='order-cancel' onClick={() => onCancel?.(order)}>
                        {translate('orders.cancel')}
                    </button>
                </div>
            )}
        </article>
    )
}
