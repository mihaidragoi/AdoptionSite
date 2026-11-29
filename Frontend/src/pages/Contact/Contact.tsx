import { useState } from 'react'

import { translate } from '@/i18n/translate'
import { toast } from '@/components/Toast/Toast'

import './Contact.css'

const CONTACT_EMAIL = 'contact@petalliance.ro'
const CONTACT_PHONE = '+40 712 345 678'
const CONTACT_ADDRESS = 'Str. Exemplu nr. 1, București'

function Contact() {
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [subject, setSubject] = useState('')
    const [message, setMessage] = useState('')

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        const body = `${message}\n\n— ${name} (${email})`
        const href =
            `mailto:${CONTACT_EMAIL}` +
            `?subject=${encodeURIComponent(subject || translate('contact.defaultSubject'))}` +
            `&body=${encodeURIComponent(body)}`
        window.location.href = href
        toast.info(translate('toast.contactOpened'))
    }

    return (
        <main className='contact-page'>
            <header className='contact-header'>
                <h1>{translate('contact.title')}</h1>
                <p>{translate('contact.subtitle')}</p>
            </header>

            <div className='contact-layout'>
                <section className='contact-info'>
                    <div className='contact-card'>
                        <span className='contact-card-label'>{translate('contact.email')}</span>
                        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                    </div>
                    <div className='contact-card'>
                        <span className='contact-card-label'>{translate('contact.phone')}</span>
                        <a href={`tel:${CONTACT_PHONE.replace(/\s/g, '')}`}>{CONTACT_PHONE}</a>
                    </div>
                    <div className='contact-card'>
                        <span className='contact-card-label'>{translate('contact.address')}</span>
                        <span>{CONTACT_ADDRESS}</span>
                    </div>
                    <div className='contact-card'>
                        <span className='contact-card-label'>{translate('contact.hours')}</span>
                        <span>{translate('contact.hoursWeek')}</span>
                        <span>{translate('contact.hoursWeekend')}</span>
                    </div>
                </section>

                <form className='contact-form' onSubmit={handleSubmit}>
                    <h2>{translate('contact.formTitle')}</h2>

                    <div className='contact-form-row'>
                        <label className='contact-field'>
                            <span>{translate('contact.name')}</span>
                            <input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                maxLength={100}
                                required
                            />
                        </label>
                        <label className='contact-field'>
                            <span>{translate('contact.email')}</span>
                            <input
                                type='email'
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                maxLength={254}
                                required
                            />
                        </label>
                    </div>

                    <label className='contact-field'>
                        <span>{translate('contact.subject')}</span>
                        <input
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            maxLength={150}
                        />
                    </label>

                    <label className='contact-field'>
                        <span>{translate('contact.message')}</span>
                        <textarea
                            rows={6}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            maxLength={2000}
                            required
                        />
                    </label>

                    <button type='submit' className='contact-submit'>
                        {translate('contact.send')}
                    </button>
                </form>
            </div>
        </main>
    )
}

export default Contact
