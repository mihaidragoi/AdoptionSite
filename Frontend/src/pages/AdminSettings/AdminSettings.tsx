import { useEffect, useState } from 'react'

import { translate } from '../../i18n/translate.ts'
import { apiFetch } from '@/api/apiFetch'
import { getErrorMessage } from '../../api/errors'
import type { PetAdminData } from '@/types/admin'

import './AdminSettings.css'

type PetFormState = {
    name: string
    type: string
    breed: string
    sex: string
    size: string
    birthDate: string
    shelterDate: string
    adoptedDate: string
    isNeutered: string
    isVaccinated: string
    imageUrl: string
    description: string
}

function emptyForm(): PetFormState {
    return {
        name: '',
        type: 'Dog',
        breed: '',
        sex: 'Male',
        size: 'Medium',
        birthDate: '',
        shelterDate: new Date().toISOString().slice(0, 10),
        adoptedDate: '',
        isNeutered: 'Unknown',
        isVaccinated: 'Unknown',
        imageUrl: '',
        description: '',
    }
}

function fromPet(pet: PetAdminData): PetFormState {
    const cover = pet.media.find((m) => m.isCover)
    return {
        name: pet.name,
        type: pet.type,
        breed: pet.breed ?? '',
        sex: pet.sex,
        size: pet.size,
        birthDate: pet.birthDate ?? '',
        shelterDate: pet.shelterDate,
        adoptedDate: pet.adoptedDate ?? '',
        isNeutered: pet.isNeutered,
        isVaccinated: pet.isVaccinated,
        imageUrl: cover?.url ?? '',
        description: pet.description,
    }
}

function AdminSettings() {
    const [pets, setPets] = useState<PetAdminData[]>([])
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)

    const [formOpen, setFormOpen] = useState(false)
    const [editingId, setEditingId] = useState<number | null>(null)
    const [form, setForm] = useState<PetFormState>(emptyForm)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        async function fetchPets() {
            try {
                const response = await fetch('/api/admin/pets')
                if (!response.ok) {
                    setError(await getErrorMessage(response))
                    return
                }
                setPets(await response.json())
                setError(null)
            }
            catch {
                setError(translate('errors.NoConnection'))
            }
            finally {
                setLoading(false)
            }
        }
        fetchPets()
    }, [])

    function openAddForm() {
        setEditingId(null)
        setForm(emptyForm())
        setFormOpen(true)
        setError(null)
    }

    function openEditForm(pet: PetAdminData) {
        setEditingId(pet.id)
        setForm(fromPet(pet))
        setFormOpen(true)
        setError(null)
    }

    function closeForm() {
        setFormOpen(false)
        setEditingId(null)
    }

    function updateField(field: keyof PetFormState) {
        return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
            setForm((prev) => ({ ...prev, [field]: e.target.value }))
    }

    async function handleSave(e: React.SyntheticEvent<HTMLFormElement>) {
        e.preventDefault()
        setSaving(true)
        setError(null)

        const payload = {
            name: form.name,
            type: form.type,
            breed: form.breed || null,
            sex: form.sex,
            size: form.size,
            birthDate: form.birthDate || null,
            shelterDate: form.shelterDate,
            adoptedDate: form.adoptedDate || null,
            description: form.description,
            isNeutered: form.isNeutered,
            isVaccinated: form.isVaccinated,
            imageUrl: form.imageUrl || null,
        }

        try {
            const url = editingId === null ? '/api/admin/pets' : `/api/admin/pets/${editingId}`
            const method = editingId === null ? 'POST' : 'PUT'

            const res = await apiFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            })

            if (!res.ok) {
                setError(await getErrorMessage(res))
                return
            }

            const saved: PetAdminData = await res.json()
            setPets((prev) =>
                editingId === null
                    ? [saved, ...prev]
                    : prev.map((p) => (p.id === saved.id ? saved : p))
            )
            closeForm()
        } catch {
            setError(translate('errors.NoConnection'))
        } finally {
            setSaving(false)
        }
    }

    async function handleDelete(pet: PetAdminData) {
        if (!window.confirm(translate('admin.confirmDelete', { name: pet.name })))
            return

        setError(null)
        try {
            const res = await apiFetch(`/api/admin/pets/${pet.id}`, { method: 'DELETE' })
            if (!res.ok) {
                setError(await getErrorMessage(res))
                return
            }
            setPets((prev) => prev.filter((p) => p.id !== pet.id))
        } catch {
            setError(translate('errors.NoConnection'))
        }
    }

    return (
        <main className="admin-settings-page">
            <h1 className="admin-settings-title">{translate('navbar.administratorSettings')}</h1>

            <button type="button" className="admin-button admin-button-add" onClick={openAddForm}>
                {translate('admin.addPet')}
            </button>

            {error && <p className="admin-error">{error}</p>}

            {formOpen && (
                <form className="admin-form" onSubmit={handleSave}>
                    <h2>{editingId === null ? translate('admin.addPet') : translate('admin.editPet')}</h2>

                    <div className="admin-form-grid">
                        <label className="admin-field">
                            <span>{translate('admin.name')}</span>
                            <input value={form.name} onChange={updateField('name')} maxLength={100} required />
                        </label>

                        <label className="admin-field">
                            <span>{translate('admin.type')}</span>
                            <select value={form.type} onChange={updateField('type')}>
                                <option value="Dog">{translate('enums.type.Dog')}</option>
                                <option value="Cat">{translate('enums.type.Cat')}</option>
                                <option value="Rabbit">{translate('enums.type.Rabbit')}</option>
                                <option value="Bird">{translate('enums.type.Bird')}</option>
                                <option value="Other">{translate('enums.type.Other')}</option>
                            </select>
                        </label>

                        <label className="admin-field">
                            <span>{translate('petDetails.breed')}</span>
                            <input value={form.breed} onChange={updateField('breed')} maxLength={100} />
                        </label>

                        <label className="admin-field">
                            <span>{translate('petDetails.sex')}</span>
                            <select value={form.sex} onChange={updateField('sex')}>
                                <option value="Male">{translate('enums.sex.Male')}</option>
                                <option value="Female">{translate('enums.sex.Female')}</option>
                                <option value="Unknown">{translate('enums.yesNo.Unknown')}</option>
                            </select>
                        </label>

                        <label className="admin-field">
                            <span>{translate('petDetails.size')}</span>
                            <select value={form.size} onChange={updateField('size')}>
                                <option value="Small">{translate('enums.size.Small')}</option>
                                <option value="Medium">{translate('enums.size.Medium')}</option>
                                <option value="Large">{translate('enums.size.Large')}</option>
                            </select>
                        </label>

                        <label className="admin-field">
                            <span>{translate('petDetails.birthDate')}</span>
                            <input type="date" value={form.birthDate} onChange={updateField('birthDate')} />
                        </label>

                        <label className="admin-field">
                            <span>{translate('admin.shelterDate')}</span>
                            <input type="date" value={form.shelterDate} onChange={updateField('shelterDate')} required />
                        </label>

                        {editingId !== null && (
                            <label className="admin-field">
                                <span>{translate('admin.adoptedDate')}</span>
                                <input type="date" value={form.adoptedDate} onChange={updateField('adoptedDate')} />
                            </label>
                        )}

                        <label className="admin-field">
                            <span>{translate('petDetails.neutered')}</span>
                            <select value={form.isNeutered} onChange={updateField('isNeutered')}>
                                <option value="Yes">{translate('enums.yesNo.Yes')}</option>
                                <option value="No">{translate('enums.yesNo.No')}</option>
                                <option value="Unknown">{translate('enums.yesNo.Unknown')}</option>
                            </select>
                        </label>

                        <label className="admin-field">
                            <span>{translate('petDetails.vaccinated')}</span>
                            <select value={form.isVaccinated} onChange={updateField('isVaccinated')}>
                                <option value="Yes">{translate('enums.yesNo.Yes')}</option>
                                <option value="No">{translate('enums.yesNo.No')}</option>
                                <option value="Unknown">{translate('enums.yesNo.Unknown')}</option>
                            </select>
                        </label>
                    </div>

                    <label className="admin-field">
                        <span>{translate('admin.imageUrl')}</span>
                        <input
                            type="url"
                            value={form.imageUrl}
                            onChange={updateField('imageUrl')}
                            placeholder="https://..."
                        />
                    </label>

                    <label className="admin-field">
                        <span>{translate('petDetails.about')}</span>
                        <textarea
                            rows={3}
                            value={form.description}
                            onChange={updateField('description')}
                            maxLength={2000}
                        />
                    </label>

                    <div className="admin-form-actions">
                        <button type="submit" className="admin-button" disabled={saving}>
                            {translate('admin.save')}
                        </button>
                        <button type="button" className="admin-button admin-button-secondary" onClick={closeForm}>
                            {translate('admin.cancel')}
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <p className="admin-loading">{translate('common.loading')}</p>
            ) : (
                <div className="admin-table-wrapper">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th></th>
                                <th>{translate('admin.name')}</th>
                                <th>{translate('admin.type')}</th>
                                <th>{translate('admin.shelterDate')}</th>
                                <th>{translate('admin.status')}</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {pets.map((pet) => {
                                const cover = pet.media.find(m => m.isCover)
                                return (
                                    <tr key={pet.id}>
                                        <td>
                                            {cover && <img src={cover.url} alt={pet.name} className="admin-table-img" />}
                                        </td>
                                        <td>{pet.name}</td>
                                        <td>{pet.type}</td>
                                        <td>{pet.shelterDate}</td>
                                        <td>
                                            <span className={`admin-status ${pet.isAdopted ? 'admin-status-adopted' : 'admin-status-available'}`}>
                                                {pet.isAdopted ? translate('admin.adopted') : translate('admin.available')}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="admin-actions">
                                                <button type="button" className="admin-button" onClick={() => openEditForm(pet)}>
                                                    {translate('admin.edit')}
                                                </button>
                                                <button type="button" className="admin-button admin-button-danger" onClick={() => handleDelete(pet)}>
                                                    {translate('admin.delete')}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </main>
    )
}

export default AdminSettings
