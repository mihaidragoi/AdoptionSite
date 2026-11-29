const configured: string | undefined = import.meta.env.VITE_API_URL

export const API_BASE = (configured ?? '').trim().replace(/\/+$/, '')

export function apiUrl<T extends string | null | undefined>(path: T): T {
    if (API_BASE && typeof path === 'string' && path.startsWith('/api/')) {
        return (API_BASE + path) as T
    }
    return path
}

export function installApiFetch() {
    if (!API_BASE) return

    const originalFetch = window.fetch.bind(window)
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
        if (typeof input === 'string' && input.startsWith('/api/')) {
            return originalFetch(API_BASE + input, { ...init, credentials: 'include' })
        }
        return originalFetch(input, init)
    }
}
