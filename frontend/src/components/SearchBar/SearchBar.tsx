import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { formatPrice } from '@/utils/format'
import type { PetSuggestion } from '@/types'

import './SearchBar.css'
import { apiUrl } from '@/api/config'

const MIN_LENGTH = 2
const DEBOUNCE_MS = 250

export default function SearchBar() {
    const navigate = useNavigate()
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<PetSuggestion[]>([])
    const [open, setOpen] = useState(false)
    const [active, setActive] = useState(-1)
    const boxRef = useRef<HTMLFormElement>(null)

    const term = query.trim()
    const visible = open && term.length >= MIN_LENGTH

    useEffect(() => {
        if (term.length < MIN_LENGTH) return

        const controller = new AbortController()
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/pets/suggest?q=${encodeURIComponent(term)}`, {
                    signal: controller.signal,
                })
                if (!res.ok) return
                setResults(await res.json())
                setActive(-1)
            } catch {}
        }, DEBOUNCE_MS)

        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [term])

    useEffect(() => {
        if (!open) return
        function onPointerDown(e: PointerEvent) {
            if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown)
        return () => document.removeEventListener('pointerdown', onPointerDown)
    }, [open])

    function goToPet(id: number) {
        setOpen(false)
        setQuery('')
        navigate(`/pets/${id}`)
    }

    function goToSearch() {
        setOpen(false)
        navigate(term ? `/viewAllPets?q=${encodeURIComponent(term)}` : '/viewAllPets')
    }

    function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        if (visible && active >= 0 && results[active]) goToPet(results[active].id)
        else goToSearch()
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (!visible) return
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((i) => Math.min(i + 1, results.length - 1))
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(i - 1, -1))
        } else if (e.key === 'Escape') {
            setOpen(false)
        }
    }

    return (
        <form className='search-bar' role='search' onSubmit={handleSubmit} ref={boxRef}>
            <input
                type='search'
                value={query}
                onChange={(e) => {
                    setQuery(e.target.value)
                    setOpen(true)
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={handleKeyDown}
                placeholder={translate('navbar.search')}
                aria-label={translate('navbar.search')}
                aria-expanded={visible}
                aria-autocomplete='list'
                maxLength={100}
                autoComplete='off'
            />

            {visible && (
                <div className='search-dropdown'>
                    {results.length === 0 ? (
                        <p className='search-empty'>{translate('search.noResults')}</p>
                    ) : (
                        <ul>
                            {results.map((pet, i) => (
                                <li key={pet.id}>
                                    <button
                                        type='button'
                                        className={`search-item ${i === active ? 'is-active' : ''}`}
                                        onClick={() => goToPet(pet.id)}
                                        onMouseEnter={() => setActive(i)}
                                    >
                                        {pet.imageUrl ? (
                                            <img src={apiUrl(pet.imageUrl)} alt='' />
                                        ) : (
                                            <span className='search-item-placeholder' />
                                        )}
                                        <span className='search-item-text'>
                                            <strong>
                                                {pet.name}
                                                {pet.breed && ` - ${pet.breed}`}
                                            </strong>
                                            <span>{translate(`enums.type.${pet.type}`)}</span>
                                        </span>
                                        <span className='search-item-price'>
                                            {formatPrice(pet.price)}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    <button type='submit' className='search-all'>
                        {translate('search.viewAll', { query: term })}
                    </button>
                </div>
            )}
        </form>
    )
}
