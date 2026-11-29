import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { apiFetch, resetCsrfToken } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { useAuth } from '@/context/AuthContext'
import Turnstile from '@/components/Turnstile/Turnstile'

import './Login.css'

function Login() {
    const navigate = useNavigate()
    const { setUser } = useAuth()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [token, setToken] = useState<string | null>(null)
    const [resetKey, setResetKey] = useState(0)
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!token) return

        setLoading(true)
        try {
            const res = await apiFetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, turnstileToken: token }),
            })

            if (!res.ok) {
                await toastResponseError(res)
                setResetKey((n) => n + 1)
                return
            }

            resetCsrfToken()
            setUser(await res.json())
            navigate('/')
        } catch {
            toastConnectionError()
            setResetKey((n) => n + 1)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className='login'>
            <form className='login-card' onSubmit={handleSubmit}>
                <h1>{translate('login.title')}</h1>
                <p className='login-subtitle'>{translate('login.subtitle')}</p>

                <label className='login-field'>
                    <span>{translate('login.email')}</span>
                    <input
                        type='email'
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete='email'
                        maxLength={254}
                        required
                    />
                </label>

                <label className='login-field'>
                    <span>{translate('login.password')}</span>
                    <input
                        type='password'
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete='current-password'
                        maxLength={200}
                        required
                    />
                </label>

                <Turnstile onToken={setToken} resetKey={resetKey} />

                <button className='login-button' type='submit' disabled={loading || !token}>
                    {loading ? translate('login.submitting') : translate('login.submit')}
                </button>

                <p className='login-footer'>
                    {translate('login.noAccount')}{' '}
                    <Link to='/register'>{translate('login.register')}</Link>
                </p>
            </form>
        </div>
    )
}

export default Login
