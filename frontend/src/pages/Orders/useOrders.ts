import { useEffect, useState } from 'react'

import { apiFetch } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { translate } from '@/i18n/translate'
import { toast } from '@/components/Toast/Toast'
import type { OrderData, Paged } from '@/types'

export const ORDERS_PAGE_SIZE = 10

export function useOrders(endpoint: string, page: number) {
    const [data, setData] = useState<Paged<OrderData>>({
        items: [],
        page: 1,
        pageSize: ORDERS_PAGE_SIZE,
        totalCount: 0,
    })
    const [loading, setLoading] = useState(true)

    const separator = endpoint.includes('?') ? '&' : '?'
    const url = `${endpoint}${separator}page=${page}&pageSize=${ORDERS_PAGE_SIZE}`

    useEffect(() => {
        let active = true

        async function fetchOrders() {
            setLoading(true)
            try {
                const res = await fetch(url)
                if (!res.ok) {
                    if (active) await toastResponseError(res)
                    return
                }
                const result: Paged<OrderData> = await res.json()
                if (active) setData(result)
            } catch {
                if (active) toastConnectionError()
            } finally {
                if (active) setLoading(false)
            }
        }

        fetchOrders()
        return () => {
            active = false
        }
    }, [url])

    async function cancelOrder(order: OrderData) {
        if (!window.confirm(translate('orders.confirmCancel', { id: order.id }))) return

        try {
            const res = await apiFetch(`/api/admin/orders/${order.id}/cancel`, { method: 'POST' })
            if (!res.ok) {
                await toastResponseError(res)
                return
            }
            setData((prev) => ({
                ...prev,
                items: prev.items.map((o) => (o.id === order.id ? { ...o, status: 'Cancelled' } : o)),
            }))
            toast.success(translate('orders.cancelled', { id: order.id }))
        } catch {
            toastConnectionError()
        }
    }

    return { ...data, loading, cancelOrder }
}
