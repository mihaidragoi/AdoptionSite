import { useEffect, useState } from 'react'

import { translate } from '@/i18n/translate'
import './Captcha.css'

type CaptchaProps = {
    value: string
    onChange: (value: string) => void
    onIdChange: (id: string) => void
    refreshKey: number
}

function Captcha({ value, onChange, onIdChange, refreshKey }: CaptchaProps) {
    const [svg, setSvg] = useState('')
    const [reloadCount, setReloadCount] = useState(0)

    useEffect(() => {
        let active = true

        async function loadCaptcha() {
            try {
                const res = await fetch('/api/captcha')
                if (!res.ok) return
                const data: { id: string; svg: string } = await res.json()
                if (!active) return
                setSvg(data.svg)
                onIdChange(data.id)
                onChange('')
            } catch {
                // ignorat - erorile de retea sunt afisate la submit
            }
        }

        loadCaptcha()
        return () => {
            active = false
        }
    }, [refreshKey, reloadCount])

    const imgSrc = svg ? `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` : ''

    return (
        <div className='captcha-field'>
            <span className='captcha-label'>{translate('captcha.label')}</span>
            <div className='captcha-row'>
                {imgSrc && (
                    <img
                        src={imgSrc}
                        alt={translate('captcha.alt')}
                        className='captcha-image'
                    />
                )}
                <button
                    type='button'
                    className='captcha-refresh'
                    onClick={() => setReloadCount((c) => c + 1)}
                    title={translate('captcha.refresh')}
                    aria-label={translate('captcha.refresh')}
                >
                    ↻
                </button>
            </div>
            <input
                type='text'
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={translate('captcha.placeholder')}
                autoComplete='off'
                maxLength={5}
                required
            />
        </div>
    )
}

export default Captcha
