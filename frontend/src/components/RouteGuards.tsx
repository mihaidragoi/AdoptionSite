import { Navigate, Outlet } from 'react-router-dom'

import { useAuth } from '@/context/AuthContext'
import Spinner from '@/components/Spinner/Spinner'

export function GuestRoute() {
    const { user, loading } = useAuth()

    if (loading) return <Spinner fullPage size='lg' />
    if (user) return <Navigate to='/' replace />
    return <Outlet />
}

export function ProtectedRoute() {
    const { user, loading } = useAuth()

    if (loading) return <Spinner fullPage size='lg' />
    if (!user) return <Navigate to='/login' replace />
    return <Outlet />
}

export function AdminRoute() {
    const { user, loading } = useAuth()

    if (loading) return <Spinner fullPage size='lg' />
    if (!user || user.role !== 'Admin') return <Navigate to='/' replace />
    return <Outlet />
}
