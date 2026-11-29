import { useRef, useState } from 'react'

import { translate } from '@/i18n/translate'
import { apiFetch } from '@/api/apiFetch'
import { getErrorMessage, toastConnectionError, toastResponseError } from '@/api/errors'
import { toast } from '@/components/Toast/Toast'
import type { PetAdminData } from '@/types'
import { apiUrl } from '@/api/config'

type MediaItem = {
    url: string
    type: 'Image' | 'Video'
    isCover: boolean
}

type FormState = {
    name: string
    type: string
    breed: string
    sex: string
    size: string
    birthDate: string
    birthDateUnknown: boolean
    shelterDate: string
    adoptedDate: string
    isNeutered: string
    isVaccinated: string
    price: string
    description: string
}

const ACCEPTED_MEDIA = '.jpg,.jpeg,.png,.webp,.mp4,image/jpeg,image/png,image/webp,video/mp4'
const MAX_FILE_SIZE = 12 * 1024 * 1024
const TYPES = ['Dog', 'Cat', 'Rabbit', 'Bird', 'Other']
const SIZES = ['Small', 'Medium', 'Large']
const YES_NO = ['Yes', 'No', 'Unknown']

function today() {
    return new Date().toISOString().slice(0, 10)
}

function ensureCover(media: MediaItem[]): MediaItem[] {
    if (media.some((m) => m.isCover && m.type === 'Image')) return media
    const firstImage = media.findIndex((m) => m.type === 'Image')
    return media.map((m, i) => ({ ...m, isCover: i === firstImage }))
}

function initialForm(pet: PetAdminData | null): FormState {
    if (!pet) {
        return {
            name: '',
            type: 'Dog',
            breed: '',
            sex: 'Male',
            size: 'Medium',
            birthDate: '',
            birthDateUnknown: false,
            shelterDate: today(),
            adoptedDate: '',
            isNeutered: 'Unknown',
            isVaccinated: 'Unknown',
            price: '100',
            description: '',
        }
    }
    return {
        name: pet.name,
        type: pet.type,
        breed: pet.breed ?? '',
        sex: pet.sex,
        size: pet.size,
        birthDate: pet.birthDate ?? '',
        birthDateUnknown: pet.birthDate === null,
        shelterDate: pet.shelterDate,
        adoptedDate: pet.adoptedDate ?? '',
        isNeutered: pet.isNeutered,
        isVaccinated: pet.isVaccinated,
        price: String(pet.price),
        description: pet.description,
    }
}

function initialMedia(pet: PetAdminData | null): MediaItem[] {
    if (!pet) return []
    return [...pet.media]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((m) => ({ url: m.url, type: m.type === 'Video' ? 'Video' : 'Image', isCover: m.isCover }))
}

type PetFormProps = {
    pet: PetAdminData | null
    onSaved: (pet: PetAdminData) => void
    onCancel: () => void
}

export default function PetForm({ pet, onSaved, onCancel }: PetFormProps) {
    const [form, setForm] = useState<FormState>(() => initialForm(pet))
    const [media, setMedia] = useState<MediaItem[]>(() => initialMedia(pet))
    const [saving, setSaving] = useState(false)
    const [uploading, setUploading] = useState(0)
    const [mediaUrl, setMediaUrl] = useState('')
    const fileInputRef = useRef<HTMLInputElement>(null)

    function update(field: keyof FormState) {
        return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm((prev) => ({ ...prev, [field]: e.target.value }))
    }

    async function uploadFile(file: File): Promise<MediaItem | null> {
        if (file.size > MAX_FILE_SIZE) {
            toast.error(`${file.name}: ${translate('errors.BadMediaSize')}`)
            return null
        }

        const body = new FormData()
        body.append('file', file)
        try {
            const res = await apiFetch('/api/admin/pets/media', { method: 'POST', body })
            if (!res.ok) {
                toast.error(`${file.name}: ${await getErrorMessage(res)}`)
                return null
            }
            const data: { url: string; type: string } = await res.json()
            return { url: data.url, type: data.type === 'Video' ? 'Video' : 'Image', isCover: false }
        } catch {
            toastConnectionError()
            return null
        }
    }

    async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(e.target.files ?? [])
        e.target.value = ''
        if (files.length === 0) return

        setUploading((n) => n + files.length)
        for (const file of files) {
            const item = await uploadFile(file)
            setUploading((n) => n - 1)
            if (item) setMedia((prev) => ensureCover([...prev, item]))
        }
    }

    function addMediaUrl() {
        const url = mediaUrl.trim()
        if (!url) return
        if (!url.startsWith('https://')) {
            toast.error(translate('errors.BadMediaUrl'))
            return
        }
        if (media.some((m) => m.url === url)) return
        const type = /\.mp4($|\?)/i.test(url) ? 'Video' : 'Image'
        setMedia((prev) => ensureCover([...prev, { url, type, isCover: false }]))
        setMediaUrl('')
    }

    function setCover(url: string) {
        setMedia((prev) => prev.map((m) => ({ ...m, isCover: m.url === url })))
    }

    function removeMedia(url: string) {
        setMedia((prev) => ensureCover(prev.filter((m) => m.url !== url)))
    }

    function moveMedia(index: number, delta: number) {
        setMedia((prev) => {
            const target = index + delta
            if (target < 0 || target >= prev.length) return prev
            const next = [...prev]
            const tmp = next[index]
            next[index] = next[target]
            next[target] = tmp
            return next
        })
    }

    async function handleSave(e: React.SyntheticEvent<HTMLFormElement>) {
        e.preventDefault()

        if (media.length === 0) {
            toast.error(translate('errors.MediaRequired'))
            return
        }
        if (!media.some((m) => m.isCover && m.type === 'Image')) {
            toast.error(translate('errors.CoverRequired'))
            return
        }
        const price = Number(form.price)
        if (form.price.trim() === '' || Number.isNaN(price) || price < 0) {
            toast.error(translate('errors.BadPrice'))
            return
        }
        if (!form.birthDateUnknown && !form.birthDate) {
            toast.error(translate('admin.birthDateRequired'))
            return
        }

        const payload = {
            name: form.name,
            type: form.type,
            breed: form.breed || null,
            sex: form.sex,
            size: form.size,
            birthDate: form.birthDateUnknown ? null : form.birthDate,
            shelterDate: form.shelterDate,
            adoptedDate: form.adoptedDate || null,
            description: form.description,
            isNeutered: form.isNeutered,
            isVaccinated: form.isVaccinated,
            price,
            media,
        }

        setSaving(true)
        try {
            const res = await apiFetch(pet ? `/api/admin/pets/${pet.id}` : '/api/admin/pets', {
                method: pet ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })
            if (!res.ok) {
                await toastResponseError(res)
                return
            }
            toast.success(translate('admin.saved', { name: form.name }))
            onSaved(await res.json())
        } catch {
            toastConnectionError()
        } finally {
            setSaving(false)
        }
    }

    return (
        <form className='admin-form' onSubmit={handleSave}>
            <h2>{pet ? translate('admin.editPet') : translate('admin.addPet')}</h2>

            <div className='admin-form-grid'>
                <label className='admin-field'>
                    <span>{translate('admin.name')}</span>
                    <input value={form.name} onChange={update('name')} maxLength={100} required />
                </label>

                <label className='admin-field'>
                    <span>{translate('admin.type')}</span>
                    <select value={form.type} onChange={update('type')}>
                        {TYPES.map((t) => (
                            <option key={t} value={t}>
                                {translate(`enums.type.${t}`)}
                            </option>
                        ))}
                    </select>
                </label>

                <label className='admin-field'>
                    <span>{translate('petDetails.breed')}</span>
                    <input value={form.breed} onChange={update('breed')} maxLength={100} />
                </label>

                <label className='admin-field'>
                    <span>{translate('petDetails.sex')}</span>
                    <select value={form.sex} onChange={update('sex')}>
                        <option value='Male'>{translate('enums.sex.Male')}</option>
                        <option value='Female'>{translate('enums.sex.Female')}</option>
                        <option value='Unknown'>{translate('enums.sex.Unknown')}</option>
                    </select>
                </label>

                <label className='admin-field'>
                    <span>{translate('petDetails.size')}</span>
                    <select value={form.size} onChange={update('size')}>
                        {SIZES.map((s) => (
                            <option key={s} value={s}>
                                {translate(`enums.size.${s}`)}
                            </option>
                        ))}
                    </select>
                </label>

                <div className='admin-field'>
                    <label htmlFor='pet-birth-date'>{translate('petDetails.birthDate')}</label>
                    <input
                        id='pet-birth-date'
                        type='date'
                        value={form.birthDateUnknown ? '' : form.birthDate}
                        onChange={update('birthDate')}
                        max={today()}
                        disabled={form.birthDateUnknown}
                        required={!form.birthDateUnknown}
                    />
                    <label className='admin-checkbox'>
                        <input
                            type='checkbox'
                            checked={form.birthDateUnknown}
                            onChange={(e) =>
                                setForm((prev) => ({ ...prev, birthDateUnknown: e.target.checked }))
                            }
                        />
                        {translate('admin.birthDateUnknown')}
                    </label>
                </div>

                <label className='admin-field'>
                    <span>{translate('admin.shelterDate')}</span>
                    <input
                        type='date'
                        value={form.shelterDate}
                        onChange={update('shelterDate')}
                        max={today()}
                        required
                    />
                </label>

                {pet && (
                    <label className='admin-field'>
                        <span>{translate('admin.adoptedDate')}</span>
                        <input
                            type='date'
                            value={form.adoptedDate}
                            onChange={update('adoptedDate')}
                            max={today()}
                        />
                    </label>
                )}

                <label className='admin-field'>
                    <span>{translate('petDetails.neutered')}</span>
                    <select value={form.isNeutered} onChange={update('isNeutered')}>
                        {YES_NO.map((v) => (
                            <option key={v} value={v}>
                                {translate(`enums.yesNo.${v}`)}
                            </option>
                        ))}
                    </select>
                </label>

                <label className='admin-field'>
                    <span>{translate('petDetails.vaccinated')}</span>
                    <select value={form.isVaccinated} onChange={update('isVaccinated')}>
                        {YES_NO.map((v) => (
                            <option key={v} value={v}>
                                {translate(`enums.yesNo.${v}`)}
                            </option>
                        ))}
                    </select>
                </label>

                <label className='admin-field'>
                    <span>{translate('admin.price')}</span>
                    <div className='admin-price-input'>
                        <input
                            type='number'
                            min={0}
                            max={100000}
                            step='0.01'
                            inputMode='decimal'
                            value={form.price}
                            onChange={update('price')}
                            required
                        />
                        <span>RON</span>
                    </div>
                </label>
            </div>

            <div className='admin-media'>
                <div className='admin-media-header'>
                    <span className='admin-media-title'>{translate('admin.media')}</span>
                    <span className='admin-media-hint'>{translate('admin.mediaHint')}</span>
                </div>

                {media.length > 0 && (
                    <div className='admin-media-grid'>
                        {media.map((m, i) => (
                            <div key={m.url} className={`admin-media-item ${m.isCover ? 'is-cover' : ''}`}>
                                <div className='admin-media-preview'>
                                    {m.type === 'Video' ? (
                                        <video src={apiUrl(m.url)} muted preload='metadata' />
                                    ) : (
                                        <img src={apiUrl(m.url)} alt='' />
                                    )}
                                    {m.isCover && (
                                        <span className='admin-media-badge'>{translate('admin.mainImage')}</span>
                                    )}
                                    {m.type === 'Video' && <span className='admin-media-video'>▶</span>}
                                </div>
                                <div className='admin-media-controls'>
                                    {m.type === 'Image' ? (
                                        <label className='admin-media-cover'>
                                            <input
                                                type='radio'
                                                name='cover'
                                                checked={m.isCover}
                                                onChange={() => setCover(m.url)}
                                            />
                                            {translate('admin.setMain')}
                                        </label>
                                    ) : (
                                        <span className='admin-media-cover'>{translate('admin.video')}</span>
                                    )}
                                    <div className='admin-media-buttons'>
                                        <button
                                            type='button'
                                            onClick={() => moveMedia(i, -1)}
                                            disabled={i === 0}
                                            aria-label={translate('admin.moveLeft')}
                                            title={translate('admin.moveLeft')}
                                        >
                                            ←
                                        </button>
                                        <button
                                            type='button'
                                            onClick={() => moveMedia(i, 1)}
                                            disabled={i === media.length - 1}
                                            aria-label={translate('admin.moveRight')}
                                            title={translate('admin.moveRight')}
                                        >
                                            →
                                        </button>
                                        <button
                                            type='button'
                                            className='admin-media-remove'
                                            onClick={() => removeMedia(m.url)}
                                            aria-label={translate('admin.removeMedia')}
                                            title={translate('admin.removeMedia')}
                                        >
                                            ×
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className='admin-media-add'>
                    <input
                        ref={fileInputRef}
                        type='file'
                        accept={ACCEPTED_MEDIA}
                        multiple
                        hidden
                        onChange={handleFiles}
                    />
                    <button
                        type='button'
                        className='admin-button admin-button-upload'
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading > 0}
                    >
                        {uploading > 0
                            ? translate('admin.uploading', { count: uploading })
                            : translate('admin.uploadMedia')}
                    </button>

                    <div className='admin-media-url'>
                        <input
                            type='url'
                            value={mediaUrl}
                            onChange={(e) => setMediaUrl(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault()
                                    addMediaUrl()
                                }
                            }}
                            placeholder={translate('admin.mediaUrlPlaceholder')}
                            aria-label={translate('admin.mediaUrlPlaceholder')}
                            maxLength={500}
                        />
                        <button type='button' className='admin-button admin-button-secondary' onClick={addMediaUrl}>
                            {translate('admin.addUrl')}
                        </button>
                    </div>
                </div>
            </div>

            <label className='admin-field'>
                <span>{translate('petDetails.about')}</span>
                <textarea rows={4} value={form.description} onChange={update('description')} maxLength={2000} />
            </label>

            <div className='admin-form-actions'>
                <button type='submit' className='admin-button' disabled={saving || uploading > 0}>
                    {translate('admin.save')}
                </button>
                <button type='button' className='admin-button admin-button-secondary' onClick={onCancel}>
                    {translate('admin.cancel')}
                </button>
            </div>
        </form>
    )
}
