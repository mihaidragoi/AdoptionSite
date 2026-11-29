let cachedToken: string | null = null

export function resetCsrfToken() {
    cachedToken = null
}

async function getCsrfToken(): Promise<string> {
    if (cachedToken) return cachedToken

    const res = await fetch('/api/antiforgery/token')
    const data = await res.json()
    cachedToken = data.token
    return cachedToken!
}

export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
    const method = (options.method ?? 'GET').toUpperCase()
    const needsCsrf = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS'

    if (!needsCsrf) {
        return fetch(url, options)
    }

    const token = await getCsrfToken()
    const headers = new Headers(options.headers)
    headers.set('X-CSRF-TOKEN', token)

    const res = await fetch(url, { ...options, headers })

    if (res.status === 400) {
        const clone = res.clone()
        const body = await clone.json().catch(() => null)
        if (body === 'InvalidCsrfToken') {
            cachedToken = null
            headers.set('X-CSRF-TOKEN', await getCsrfToken())
            return fetch(url, { ...options, headers })
        }
    }

    return res
}
