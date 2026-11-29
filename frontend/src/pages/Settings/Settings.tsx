import { useState } from 'react'

import i18n from '@/i18n'
import { translate } from '@/i18n/translate'
import { useAuth } from '@/context/AuthContext'
import { apiFetch } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { toast } from '@/components/Toast/Toast'
import Spinner from '@/components/Spinner/Spinner'
import defaultProfilePic from '@/assets/testing/profile_pic.png'

import './Settings.css'
import { apiUrl } from '@/api/config'

const EMPTY_PASSWORD = { current: '', next: '', confirm: '' }

function Settings() {
    const { user, setUser, refreshProfilePic, profilePicVersion } = useAuth()

    const [profile, setProfile] = useState({
        firstName: user?.firstName ?? '',
        lastName: user?.lastName ?? '',
        email: user?.email ?? '',
        phoneNumber: user?.phoneNumber ?? '',
    })
    const [password, setPassword] = useState(EMPTY_PASSWORD)
    const [profileLoading, setProfileLoading] = useState(false)
    const [passwordLoading, setPasswordLoading] = useState(false)
    const [avatarLoading, setAvatarLoading] = useState(false)
    const [preview, setPreview] = useState<string | null>(null)
    const [picFailed, setPicFailed] = useState(false)

    const profilePic =
        preview ?? (picFailed ? defaultProfilePic : apiUrl(`/api/user/profile-picture?t=${profilePicVersion}`))

    async function sendAvatar(request: RequestInit) {
        setAvatarLoading(true)
        try {
            const res = await apiFetch('/api/user/profile-picture', request)
            if (!res.ok) {
                await toastResponseError(res)
                return
            }
            setPicFailed(false)
            refreshProfilePic()
            toast.success(translate('settings.saved'))
        } catch {
            toastConnectionError()
        } finally {
            setAvatarLoading(false)
            setPreview(null)
        }
    }

    function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return

        setPreview(URL.createObjectURL(file))
        const body = new FormData()
        body.append('file', file)
        sendAvatar({ method: 'PUT', body })
    }

    function changeLanguage(lang: 'en' | 'ro') {
        if (i18n.language === lang) return
        const url = new URL(window.location.href)
        url.searchParams.set('lang', lang)
        window.location.href = url.toString()
    }

    async function handleProfileSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
        e.preventDefault()
        setProfileLoading(true)
        try {
            const res = await apiFetch('/api/user/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(profile),
            })
            if (!res.ok) {
                await toastResponseError(res)
                return
            }
            setUser(await res.json())
            toast.success(translate('settings.saved'))
        } catch {
            toastConnectionError()
        } finally {
            setProfileLoading(false)
        }
    }

    async function handlePasswordSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
        e.preventDefault()
        if (password.next !== password.confirm) {
            toast.error(translate('settings.passwordMismatch'))
            return
        }

        setPasswordLoading(true)
        try {
            const res = await apiFetch('/api/user/password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword: password.current, newPassword: password.next }),
            })
            if (!res.ok) {
                await toastResponseError(res)
                return
            }
            setPassword(EMPTY_PASSWORD)
            toast.success(translate('settings.passwordChanged'))
        } catch {
            toastConnectionError()
        } finally {
            setPasswordLoading(false)
        }
    }

    function onProfileChange(e: React.ChangeEvent<HTMLInputElement>) {
        setProfile((p) => ({ ...p, [e.target.name]: e.target.value }))
    }

    function onPasswordChange(e: React.ChangeEvent<HTMLInputElement>) {
        setPassword((p) => ({ ...p, [e.target.name]: e.target.value }))
    }

    return (
        <main className='settings'>
            <h1 className='settings-title'>{translate('settings.title')}</h1>

            <div className='settings-layout'>
                <aside className='settings-card settings-summary'>
                    <div className='avatar-preview'>
                        {avatarLoading ? (
                            <Spinner size='sm' />
                        ) : (
                            <img
                                src={profilePic}
                                alt={translate('settings.profilePictureAlt')}
                                onError={() => setPicFailed(true)}
                            />
                        )}
                    </div>
                    <p className='settings-name'>
                        {user?.firstName} {user?.lastName}
                    </p>
                    <p className='settings-email'>{user?.email}</p>

                    <div className='avatar-actions'>
                        <label className={`settings-button ${avatarLoading ? 'is-disabled' : ''}`}>
                            {translate('settings.changePicture')}
                            <input
                                type='file'
                                accept='.jpg,.jpeg,.png'
                                onChange={handleAvatarChange}
                                disabled={avatarLoading}
                                hidden
                            />
                        </label>
                        <button
                            type='button'
                            className='settings-button-outline'
                            onClick={() => sendAvatar({ method: 'DELETE' })}
                            disabled={avatarLoading}
                        >
                            {translate('settings.removePicture')}
                        </button>
                    </div>

                    <div className='settings-language'>
                        <span>{translate('settings.language')}</span>
                        <div className='settings-language-options'>
                            {(['ro', 'en'] as const).map((lang) => (
                                <button
                                    key={lang}
                                    type='button'
                                    className={i18n.language === lang ? 'is-active' : ''}
                                    onClick={() => changeLanguage(lang)}
                                >
                                    {lang.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>
                </aside>

                <div className='settings-forms'>
                    <form className='settings-card' onSubmit={handleProfileSubmit}>
                        <h2>{translate('settings.profile')}</h2>
                        <p className='settings-hint'>{translate('settings.profileHint')}</p>

                        <div className='settings-row'>
                            <label className='settings-field'>
                                <span>{translate('settings.lastName')}</span>
                                <input
                                    name='lastName'
                                    value={profile.lastName}
                                    onChange={onProfileChange}
                                    autoComplete='family-name'
                                    maxLength={100}
                                    required
                                />
                            </label>
                            <label className='settings-field'>
                                <span>{translate('settings.firstName')}</span>
                                <input
                                    name='firstName'
                                    value={profile.firstName}
                                    onChange={onProfileChange}
                                    autoComplete='given-name'
                                    maxLength={100}
                                    required
                                />
                            </label>
                        </div>

                        <div className='settings-row'>
                            <label className='settings-field'>
                                <span>{translate('settings.email')}</span>
                                <input
                                    type='email'
                                    name='email'
                                    value={profile.email}
                                    onChange={onProfileChange}
                                    autoComplete='email'
                                    maxLength={254}
                                    required
                                />
                            </label>
                            <label className='settings-field'>
                                <span>{translate('settings.phone')}</span>
                                <input
                                    type='tel'
                                    name='phoneNumber'
                                    value={profile.phoneNumber}
                                    onChange={onProfileChange}
                                    autoComplete='tel'
                                    pattern='^\+[1-9]\d{7,14}$'
                                    title={translate('register.phoneHint')}
                                    required
                                />
                            </label>
                        </div>

                        <div className='settings-actions'>
                            <button type='submit' className='settings-button' disabled={profileLoading}>
                                {profileLoading ? <Spinner size='sm' /> : translate('settings.save')}
                            </button>
                        </div>
                    </form>

                    <form className='settings-card' onSubmit={handlePasswordSubmit}>
                        <h2>{translate('settings.security')}</h2>
                        <p className='settings-hint'>{translate('settings.securityHint')}</p>

                        <label className='settings-field'>
                            <span>{translate('settings.currentPassword')}</span>
                            <input
                                type='password'
                                name='current'
                                value={password.current}
                                onChange={onPasswordChange}
                                autoComplete='current-password'
                                maxLength={200}
                                required
                            />
                        </label>

                        <div className='settings-row'>
                            <label className='settings-field'>
                                <span>{translate('settings.newPassword')}</span>
                                <input
                                    type='password'
                                    name='next'
                                    value={password.next}
                                    onChange={onPasswordChange}
                                    autoComplete='new-password'
                                    minLength={8}
                                    maxLength={72}
                                    required
                                />
                            </label>
                            <label className='settings-field'>
                                <span>{translate('settings.confirmPassword')}</span>
                                <input
                                    type='password'
                                    name='confirm'
                                    value={password.confirm}
                                    onChange={onPasswordChange}
                                    autoComplete='new-password'
                                    minLength={8}
                                    maxLength={72}
                                    required
                                />
                            </label>
                        </div>

                        <div className='settings-actions'>
                            <button type='submit' className='settings-button' disabled={passwordLoading}>
                                {passwordLoading ? <Spinner size='sm' /> : translate('settings.changePassword')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </main>
    )
}

export default Settings
