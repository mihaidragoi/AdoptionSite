import { createContext, useContext, useEffect, useRef, useState } from 'react'

import { apiFetch } from '@/api/apiFetch'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { useAuth } from '@/context/AuthContext'
import { translate } from '@/i18n/translate'
import { toast } from '@/components/Toast/Toast'

type FavouritesContextValue = {
    favouriteIds: Set<string>
    toggleFavourite: (id: string, name?: string) => Promise<boolean>
    removeFavourite: (id: string, name?: string) => Promise<boolean>
}

const FavouritesContext = createContext<FavouritesContextValue | null>(null)

function withId(set: Set<string>, id: string, present: boolean) {
    const next = new Set(set)
    if (present) next.add(id)
    else next.delete(id)
    return next
}

export function FavouritesProvider({ children }: { children: React.ReactNode }) {
    const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set())
    const pending = useRef(new Set<string>())
    const { user, loading: authLoading } = useAuth()

    useEffect(() => {
        if (authLoading) return
        if (!user) {
            setFavouriteIds(new Set())
            return
        }
        async function fetchIds() {
            try {
                const response = await fetch('/api/favourites/ids')
                if (!response.ok) return
                const data: unknown[] = await response.json()
                setFavouriteIds(new Set(data.map((id) => String(id))))
            } catch {}
        }
        fetchIds()
    }, [user?.id, authLoading])

    async function setFavourite(id: string, present: boolean, name?: string) {
        if (!user) {
            toast.error(translate('errors.MustBeLoggedIn'))
            return false
        }
        if (pending.current.has(id)) return false
        pending.current.add(id)

        setFavouriteIds((prev) => withId(prev, id, present))

        try {
            const response = await apiFetch(`/api/favourites/${id}`, {
                method: present ? 'POST' : 'DELETE',
            })
            if (!response.ok) {
                setFavouriteIds((prev) => withId(prev, id, !present))
                await toastResponseError(response)
                return false
            }
            const key = present ? 'toast.addedToFavourites' : 'toast.removedFromFavourites'
            const message = translate(key, { name: name ?? '' })
            if (present) toast.success(message)
            else toast.info(message)
            return true
        } catch {
            setFavouriteIds((prev) => withId(prev, id, !present))
            toastConnectionError()
            return false
        } finally {
            pending.current.delete(id)
        }
    }

    function toggleFavourite(id: string, name?: string) {
        return setFavourite(id, !favouriteIds.has(id), name)
    }

    function removeFavourite(id: string, name?: string) {
        return setFavourite(id, false, name)
    }

    return (
        <FavouritesContext.Provider value={{ favouriteIds, toggleFavourite, removeFavourite }}>
            {children}
        </FavouritesContext.Provider>
    )
}

export function useFavourites() {
    const ctx = useContext(FavouritesContext)
    if (!ctx) throw new Error('useFavourites must be used inside FavouritesProvider')
    return ctx
}
