import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { apiFetch } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { toast } from '@/components/Toast/Toast'
import Turnstile from '@/components/Turnstile/Turnstile'

import '../Login/Login.css'
import './Register.css'

function Register() {
    const navigate = useNavigate()

    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        password: '',
        confirmPassword: '',
    })
    const [token, setToken] = useState<string | null>(null)
    const [resetKey, setResetKey] = useState(0)
    const [loading, setLoading] = useState(false)

    function update(field: keyof typeof form) {
        return (e: React.ChangeEvent<HTMLInputElement>) =>
            setForm((f) => ({ ...f, [field]: e.target.value }))
    }

    async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!token) return

        if (form.password !== form.confirmPassword) {
            toast.error(translate('errors.PasswordsDontMatch'))
            return
        }

        setLoading(true)
        try {
            const { confirmPassword: _confirmPassword, ...payload } = form

            const res = await apiFetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...payload, turnstileToken: token }),
            })

            if (!res.ok) {
                await toastResponseError(res)
                setResetKey((n) => n + 1)
                return
            }

            toast.success(translate('register.success'))
            navigate('/login')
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
                <h1>{translate('register.title')}</h1>
                <p className='login-subtitle'>{translate('register.subtitle')}</p>

                <div className='register-row'>
                    <label className='login-field'>
                        <span>{translate('register.firstName')}</span>
                        <input
                            value={form.firstName}
                            onChange={update('firstName')}
                            autoComplete='given-name'
                            maxLength={100}
                            required
                        />
                    </label>

                    <label className='login-field'>
                        <span>{translate('register.lastName')}</span>
                        <input
                            value={form.lastName}
                            onChange={update('lastName')}
                            autoComplete='family-name'
                            maxLength={100}
                            required
                        />
                    </label>
                </div>

                <label className='login-field'>
                    <span>{translate('register.email')}</span>
                    <input
                        type='email'
                        value={form.email}
                        onChange={update('email')}
                        autoComplete='email'
                        maxLength={254}
                        required
                    />
                </label>

                <label className='login-field'>
                    <span>{translate('register.phone')}</span>
                    <input
                        type='tel'
                        value={form.phoneNumber}
                        onChange={update('phoneNumber')}
                        placeholder='+40712345678'
                        pattern='^\+[1-9]\d{7,14}$'
                        title={translate('register.phoneHint')}
                        autoComplete='tel'
                        required
                    />
                </label>

                <label className='login-field'>
                    <span>{translate('register.password')}</span>
                    <input
                        type='password'
                        value={form.password}
                        onChange={update('password')}
                        autoComplete='new-password'
                        minLength={8}
                        maxLength={72}
                        required
                    />
                </label>

                <label className='login-field'>
                    <span>{translate('register.confirmPassword')}</span>
                    <input
                        type='password'
                        value={form.confirmPassword}
                        onChange={update('confirmPassword')}
                        autoComplete='new-password'
                        minLength={8}
                        maxLength={72}
                        required
                    />
                </label>

                <Turnstile onToken={setToken} resetKey={resetKey} />

                <button className='login-button' type='submit' disabled={loading || !token}>
                    {loading ? translate('register.submitting') : translate('register.submit')}
                </button>

                <p className='login-footer'>
                    {translate('register.haveAccount')}{' '}
                    <Link to='/login'>{translate('register.logIn')}</Link>
                </p>
            </form>
        </div>
    )
}

export default Register
