import { useEffect, useState } from 'react'

import { translate } from '@/i18n/translate'
import { apiFetch } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { formatDate, formatPrice } from '@/utils/format'
import { toast } from '@/components/Toast/Toast'
import Pagination from '@/components/Pagination/Pagination'
import type { Paged, PetAdminData } from '@/types'
import PetForm from './PetForm'

import './AdminSettings.css'
import { apiUrl } from '@/api/config'

const PAGE_SIZE = 15
const DEBOUNCE_MS = 300

type FormMode = { pet: PetAdminData | null } | null

function AdminSettings() {
    const [pets, setPets] = useState<PetAdminData[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [page, setPage] = useState(1)
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(true)
    const [reloadKey, setReloadKey] = useState(0)
    const [formMode, setFormMode] = useState<FormMode>(null)

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setLoading(true)
            const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
            if (search.trim()) params.set('q', search.trim())
            try {
                const res = await fetch(`/api/admin/pets?${params}`, { signal: controller.signal })
                if (!res.ok) {
                    await toastResponseError(res)
                    return
                }
                const data: Paged<PetAdminData> = await res.json()
                setPets(data.items)
                setTotalCount(data.totalCount)
            } catch (e) {
                if ((e as Error).name !== 'AbortError') toastConnectionError()
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }, DEBOUNCE_MS)

        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [page, search, reloadKey])

    function handleSaved(saved: PetAdminData) {
        if (formMode?.pet) {
            setPets((prev) => prev.map((p) => (p.id === saved.id ? saved : p)))
        } else {
            setPage(1)
            setReloadKey((k) => k + 1)
        }
        setFormMode(null)
    }

    async function handleDelete(pet: PetAdminData) {
        if (!window.confirm(translate('admin.confirmDelete', { name: pet.name }))) return

        try {
            const res = await apiFetch(`/api/admin/pets/${pet.id}`, { method: 'DELETE' })
            if (!res.ok) {
                await toastResponseError(res)
                return
            }
            toast.info(translate('admin.deleted', { name: pet.name }))
            setReloadKey((k) => k + 1)
        } catch {
            toastConnectionError()
        }
    }

    return (
        <main className='admin-settings-page'>
            <h1 className='admin-settings-title'>{translate('navbar.administratorSettings')}</h1>

            <div className='admin-toolbar'>
                <input
                    type='search'
                    className='admin-search'
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value)
                        setPage(1)
                    }}
                    placeholder={translate('admin.searchPlaceholder')}
                    aria-label={translate('admin.searchPlaceholder')}
                    maxLength={100}
                />
                <button
                    type='button'
                    className='admin-button admin-button-add'
                    onClick={() => setFormMode({ pet: null })}
                >
                    {translate('admin.addPet')}
                </button>
            </div>

            {formMode && (
                <PetForm
                    key={formMode.pet?.id ?? 'new'}
                    pet={formMode.pet}
                    onSaved={handleSaved}
                    onCancel={() => setFormMode(null)}
                />
            )}

            <p className='admin-count'>{translate('viewPets.resultsCount', { count: totalCount })}</p>

            <div className={`admin-table-wrapper ${loading ? 'is-loading' : ''}`}>
                <table className='admin-table'>
                    <thead>
                        <tr>
                            <th></th>
                            <th>{translate('admin.name')}</th>
                            <th>{translate('admin.type')}</th>
                            <th>{translate('admin.price')}</th>
                            <th>{translate('admin.shelterDate')}</th>
                            <th>{translate('admin.status')}</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {pets.length === 0 && !loading && (
                            <tr>
                                <td colSpan={7} className='admin-empty'>
                                    {translate('viewPets.noMatches')}
                                </td>
                            </tr>
                        )}
                        {pets.map((pet) => {
                            const cover = pet.media.find((m) => m.isCover)
                            return (
                                <tr key={pet.id}>
                                    <td>
                                        {cover && (
                                            <img src={apiUrl(cover.url)} alt={pet.name} className='admin-table-img' />
                                        )}
                                    </td>
                                    <td>{pet.name}</td>
                                    <td>{translate(`enums.type.${pet.type}`)}</td>
                                    <td>{formatPrice(pet.price)}</td>
                                    <td>{formatDate(pet.shelterDate)}</td>
                                    <td>
                                        <span
                                            className={`admin-status ${pet.isAdopted ? 'admin-status-adopted' : 'admin-status-available'}`}
                                        >
                                            {pet.isAdopted
                                                ? translate('admin.adopted')
                                                : translate('admin.available')}
                                        </span>
                                    </td>
                                    <td>
                                        <div className='admin-actions'>
                                            <button
                                                type='button'
                                                className='admin-button'
                                                onClick={() => {
                                                    setFormMode({ pet })
                                                    window.scrollTo({ top: 0, behavior: 'smooth' })
                                                }}
                                            >
                                                {translate('admin.edit')}
                                            </button>
                                            <button
                                                type='button'
                                                className='admin-button admin-button-danger'
                                                onClick={() => handleDelete(pet)}
                                            >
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

            <Pagination page={page} pageSize={PAGE_SIZE} totalCount={totalCount} onChange={setPage} />
        </main>
    )
}

export default AdminSettings
