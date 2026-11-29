import { useEffect, useState } from 'react'

import { translate } from '@/i18n/translate'
import { toPetData, type PetData } from '@/types'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { useCart } from '@/context/CartContext'
import { useFavourites } from '@/context/FavouritesContext'
import FavouriteItem from '@/components/FavouriteItem/FavouriteItem'

import './Favourite.css'

function Favourite() {
    const [items, setItems] = useState<PetData[]>([])
    const [loading, setLoading] = useState(true)
    const { cartIds, addToCart } = useCart()
    const { removeFavourite } = useFavourites()

    useEffect(() => {
        async function fetchFavourites() {
            try {
                const response = await fetch('/api/favourites')
                if (!response.ok) {
                    await toastResponseError(response)
                    return
                }
                const data: unknown[] = await response.json()
                setItems(data.map(toPetData))
            } catch {
                toastConnectionError()
            } finally {
                setLoading(false)
            }
        }
        fetchFavourites()
    }, [])

    async function handleRemove(id: string) {
        const item = items.find((i) => i.id === id)
        setItems((list) => list.filter((i) => i.id !== id))
        const ok = await removeFavourite(id, item?.name)
        if (!ok && item) {
            setItems((list) => (list.some((i) => i.id === id) ? list : [item, ...list]))
        }
    }

    function handleAddToCart(id: string) {
        const item = items.find((i) => i.id === id)
        addToCart(id, item?.name)
    }

    return (
        <main className='favourite-page'>
            <h1 className='favourite-title'>{translate('favourite.title')}</h1>
            {loading ? (
                <p className='favourite-loading'>{translate('common.loading')}</p>
            ) : items.length === 0 ? (
                <p className='favourite-empty'>{translate('favourite.empty')}</p>
            ) : (
                <div className='favourite-items'>
                    {items.map((item) => (
                        <FavouriteItem
                            key={item.id}
                            item={item}
                            isInCart={cartIds.has(item.id)}
                            onRemove={handleRemove}
                            onAddToCart={handleAddToCart}
                        />
                    ))}
                </div>
            )}
        </main>
    )
}

export default Favourite
