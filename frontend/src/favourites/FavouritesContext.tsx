import { createContext, useContext, useEffect, useRef, useState } from 'react'

import { apiFetch } from '@/api/apiFetch'
import { getErrorMessage } from '@/api/errors'
import { useAuth } from '@/auth/AuthContext'
import { translate } from '@/i18n/translate'
import { useToast } from '@/toast/ToastContext'

type FavouritesContextValue = {
    favouriteIds: Set<string>
    toggleFavourite: (id: string, name?: string) => Promise<void>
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
    const { showToast } = useToast()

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

    // The heart changes instantly; the request runs afterwards and is rolled back on failure.
    async function setFavourite(id: string, present: boolean, name?: string) {
        if (!user) {
            showToast(translate('errors.MustBeLoggedIn'), 'error')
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
                showToast(await getErrorMessage(response), 'error')
                return false
            }
            showToast(
                translate(present ? 'toast.addedToFavourites' : 'toast.removedFromFavourites', {
                    name: name ?? '',
                }),
                present ? 'success' : 'info',
            )
            return true
        } catch {
            setFavouriteIds((prev) => withId(prev, id, !present))
            showToast(translate('errors.NoConnection'), 'error')
            return false
        } finally {
            pending.current.delete(id)
        }
    }

    async function toggleFavourite(id: string, name?: string) {
        await setFavourite(id, !favouriteIds.has(id), name)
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
