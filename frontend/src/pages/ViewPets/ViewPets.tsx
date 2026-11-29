import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { toPetData, type PetData } from '@/types'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { useCart } from '@/context/CartContext'
import { useFavourites } from '@/context/FavouritesContext'
import PetCard from '@/components/PetCard/PetCard'
import Pagination from '@/components/Pagination/Pagination'

import './ViewPets.css'

const PAGE_SIZE = 12
const DEBOUNCE_MS = 300

const FILTER_GROUPS = [
    { key: 'types', count: 'type', title: 'petDetails.type', label: 'enums.type', values: ['Dog', 'Cat', 'Rabbit', 'Bird', 'Other'] },
    { key: 'ages', count: 'age', title: 'petDetails.age', label: 'viewPets.ageGroups', values: ['young', 'adult', 'senior'] },
    { key: 'sexes', count: 'sex', title: 'petDetails.sex', label: 'enums.sex', values: ['Male', 'Female'] },
    { key: 'sizes', count: 'size', title: 'petDetails.size', label: 'enums.size', values: ['Small', 'Medium', 'Large'] },
] as const

const SORTS = ['newest', 'oldest', 'priceAsc', 'priceDesc', 'nameAsc', 'ageAsc']

type GroupKey = (typeof FILTER_GROUPS)[number]['key']

type Filters = Record<GroupKey, string[]> & {
    minPrice: string
    maxPrice: string
}

const EMPTY_FILTERS: Filters = { types: [], ages: [], sexes: [], sizes: [], minPrice: '', maxPrice: '' }

function ViewPets() {
    const [searchParams, setSearchParams] = useSearchParams()
    const query = searchParams.get('q')?.trim() ?? ''
    const page = Math.max(1, Number(searchParams.get('page')) || 1)

    const [pets, setPets] = useState<PetData[]>([])
    const [totalCount, setTotalCount] = useState(0)
    const [counts, setCounts] = useState<Record<string, number>>({})
    const [loading, setLoading] = useState(true)
    const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
    const [sort, setSort] = useState('newest')
    const [filtersOpen, setFiltersOpen] = useState(false)

    const { cartIds, addToCart } = useCart()
    const { favouriteIds, toggleFavourite } = useFavourites()

    const params = new URLSearchParams()
    if (query) params.set('q', query)
    for (const group of FILTER_GROUPS) {
        if (filters[group.key].length) params.set(group.key, filters[group.key].join(','))
    }
    if (filters.minPrice) params.set('minPrice', filters.minPrice)
    if (filters.maxPrice) params.set('maxPrice', filters.maxPrice)
    params.set('sort', sort)
    params.set('page', String(page))
    params.set('pageSize', String(PAGE_SIZE))
    const requestUrl = `/api/pets/all?${params.toString()}`

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setLoading(true)
            try {
                const response = await fetch(requestUrl, { signal: controller.signal })
                if (!response.ok) {
                    await toastResponseError(response)
                    return
                }
                const data = await response.json()
                setPets(data.items.map(toPetData))
                setTotalCount(data.totalCount)
                setCounts(data.counts)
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
    }, [requestUrl])

    const activeFilterCount =
        FILTER_GROUPS.reduce((sum, g) => sum + filters[g.key].length, 0) +
        (filters.minPrice ? 1 : 0) +
        (filters.maxPrice ? 1 : 0)

    function goToPage(next: number) {
        const updated = new URLSearchParams(searchParams)
        if (next <= 1) updated.delete('page')
        else updated.set('page', String(next))
        setSearchParams(updated)
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    function updateFilters(change: Partial<Filters>) {
        setFilters((prev) => ({ ...prev, ...change }))
        if (page !== 1) goToPage(1)
    }

    function toggle(key: GroupKey, value: string) {
        const current = filters[key]
        const change: Partial<Filters> = {}
        change[key] = current.includes(value)
            ? current.filter((v) => v !== value)
            : [...current, value]
        updateFilters(change)
    }

    function clearAll() {
        setFilters(EMPTY_FILTERS)
        setSearchParams(new URLSearchParams())
    }

    return (
        <div className='view-pets'>
            <div className='view-pets-header'>
                <h1>
                    {query
                        ? translate('viewPets.searchResults', { query })
                        : translate('viewPets.title')}
                </h1>
                <p className='view-pets-count'>
                    {translate('viewPets.resultsCount', { count: totalCount })}
                </p>
            </div>

            <div className='view-pets-layout'>
                <aside className={`view-pets-filters ${filtersOpen ? 'is-open' : ''}`}>
                    <div className='filters-header'>
                        <h2>{translate('viewPets.filters')}</h2>
                        {activeFilterCount > 0 && (
                            <button
                                type='button'
                                className='filters-reset'
                                onClick={() => updateFilters(EMPTY_FILTERS)}
                            >
                                {translate('viewPets.resetFilters')}
                            </button>
                        )}
                    </div>

                    {FILTER_GROUPS.map((group) => (
                        <fieldset key={group.key} className='filter-group'>
                            <legend>{translate(group.title)}</legend>
                            {group.values.map((value) => (
                                <label key={value} className='filter-option'>
                                    <input
                                        type='checkbox'
                                        checked={filters[group.key].includes(value)}
                                        onChange={() => toggle(group.key, value)}
                                    />
                                    <span>{translate(`${group.label}.${value}`)}</span>
                                    <span className='filter-count'>
                                        {counts[`${group.count}:${value}`] ?? 0}
                                    </span>
                                </label>
                            ))}
                        </fieldset>
                    ))}

                    <fieldset className='filter-group'>
                        <legend>{translate('viewPets.price')}</legend>
                        <div className='filter-price'>
                            <input
                                type='number'
                                min={0}
                                inputMode='decimal'
                                placeholder={translate('viewPets.min')}
                                aria-label={translate('viewPets.min')}
                                value={filters.minPrice}
                                onChange={(e) => updateFilters({ minPrice: e.target.value })}
                            />
                            <span aria-hidden='true'>–</span>
                            <input
                                type='number'
                                min={0}
                                inputMode='decimal'
                                placeholder={translate('viewPets.max')}
                                aria-label={translate('viewPets.max')}
                                value={filters.maxPrice}
                                onChange={(e) => updateFilters({ maxPrice: e.target.value })}
                            />
                        </div>
                    </fieldset>
                </aside>

                <section className='view-pets-results'>
                    <div className='view-pets-toolbar'>
                        <button
                            type='button'
                            className='filters-toggle'
                            onClick={() => setFiltersOpen((o) => !o)}
                            aria-expanded={filtersOpen}
                        >
                            {translate('viewPets.filters')}
                            {activeFilterCount > 0 && ` (${activeFilterCount})`}
                        </button>

                        <label className='view-pets-sort'>
                            <span>{translate('viewPets.sortBy')}</span>
                            <select
                                value={sort}
                                onChange={(e) => {
                                    setSort(e.target.value)
                                    if (page !== 1) goToPage(1)
                                }}
                            >
                                {SORTS.map((s) => (
                                    <option key={s} value={s}>
                                        {translate(`viewPets.sort.${s}`)}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    <div className={`view-pets-grid ${loading ? 'is-loading' : ''}`}>
                        {loading && pets.length === 0 ? (
                            <p className='view-pets-message'>{translate('common.loading')}</p>
                        ) : pets.length === 0 ? (
                            <div className='view-pets-message'>
                                <p>{translate('viewPets.noMatches')}</p>
                                {(activeFilterCount > 0 || query) && (
                                    <button type='button' className='filters-reset' onClick={clearAll}>
                                        {translate('viewPets.clearSearch')}
                                    </button>
                                )}
                            </div>
                        ) : (
                            pets.map((pet) => (
                                <PetCard
                                    key={pet.id}
                                    pet={pet}
                                    isFavourite={favouriteIds.has(pet.id)}
                                    isInCart={cartIds.has(pet.id)}
                                    onFavourite={() => toggleFavourite(pet.id, pet.name)}
                                    onAddToCart={() => addToCart(pet.id, pet.name)}
                                />
                            ))
                        )}
                    </div>

                    <Pagination
                        page={page}
                        pageSize={PAGE_SIZE}
                        totalCount={totalCount}
                        onChange={goToPage}
                    />
                </section>
            </div>
        </div>
    )
}

export default ViewPets
