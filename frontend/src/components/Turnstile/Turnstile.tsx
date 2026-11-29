import { useEffect, useRef } from 'react'

import { translate } from '@/i18n/translate'
import { toast } from '@/components/Toast/Toast'

type TurnstileApi = {
    render: (element: HTMLElement, options: Record<string, unknown>) => string
    reset: (widgetId: string) => void
    remove: (widgetId: string) => void
}

declare global {
    interface Window {
        turnstile?: TurnstileApi
    }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const SITE_KEY: string | undefined = import.meta.env.VITE_TURNSTILE_SITE_KEY

let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
    if (window.turnstile) return Promise.resolve()
    if (!scriptPromise) {
        scriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script')
            script.src = SCRIPT_URL
            script.async = true
            script.onload = () => resolve()
            script.onerror = () => {
                scriptPromise = null
                reject(new Error('Turnstile failed to load'))
            }
            document.head.appendChild(script)
        })
    }
    return scriptPromise
}

type TurnstileProps = {
    onToken: (token: string | null) => void
    resetKey: number
}

export default function Turnstile({ onToken, resetKey }: TurnstileProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const widgetIdRef = useRef<string | null>(null)
    const onTokenRef = useRef(onToken)

    useEffect(() => {
        onTokenRef.current = onToken
    }, [onToken])

    useEffect(() => {
        let cancelled = false

        if (!SITE_KEY) {
            console.error('Turnstile: VITE_TURNSTILE_SITE_KEY is not set')
            toast.error(translate('errors.CaptchaUnavailable'))
            return
        }

        loadScript()
            .then(() => {
                if (cancelled || !containerRef.current || !window.turnstile) return
                try {
                    widgetIdRef.current = window.turnstile.render(containerRef.current, {
                        sitekey: SITE_KEY.trim(),
                        language: 'auto',
                        theme: 'light',
                        callback: (token: string) => onTokenRef.current(token),
                        'expired-callback': () => onTokenRef.current(null),
                        'error-callback': (code: string) => {
                            console.error('Turnstile error code:', code)
                            onTokenRef.current(null)
                        },
                    })
                } catch (error) {
                    console.error('Turnstile render failed:', error)
                    toast.error(translate('errors.CaptchaFailed'))
                }
            })
            .catch((error) => {
                console.error('Turnstile script failed to load:', error)
                toast.error(translate('errors.CaptchaUnavailable'))
            })

        return () => {
            cancelled = true
            if (widgetIdRef.current && window.turnstile) {
                window.turnstile.remove(widgetIdRef.current)
            }
            widgetIdRef.current = null
        }
    }, [])

    useEffect(() => {
        if (resetKey === 0 || !widgetIdRef.current || !window.turnstile) return
        window.turnstile.reset(widgetIdRef.current)
        onTokenRef.current(null)
    }, [resetKey])

    return <div ref={containerRef} className='turnstile-widget' />
}
