import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import slide0 from '@/assets/home/slideshow0.jpg'
import slide1 from '@/assets/home/slideshow1.jpg'
import slide2 from '@/assets/home/slideshow2.jpg'

import { translate } from '@/i18n/translate'
import { toPetData, type PetData } from '@/types'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { useCart } from '@/context/CartContext'
import { useFavourites } from '@/context/FavouritesContext'
import PetCard from '@/components/PetCard/PetCard'
import Carousel from '@/components/Carousel/Carousel'

import './Home.css'

const slides = [slide1, slide0, slide2].map((url) => ({ url, type: 'Image' }))

function Home() {
    const [pets, setPets] = useState<PetData[]>([])
    const [loading, setLoading] = useState(true)
    const { cartIds, addToCart } = useCart()
    const { favouriteIds, toggleFavourite } = useFavourites()

    useEffect(() => {
        async function fetchPets() {
            try {
                const response = await fetch('/api/pets')
                if (!response.ok) {
                    await toastResponseError(response)
                    return
                }
                const data: unknown[] = await response.json()
                setPets(data.map(toPetData))
            } catch {
                toastConnectionError()
            } finally {
                setLoading(false)
            }
        }
        fetchPets()
    }, [])

    return (
        <div className='home'>
            <div className='motive'>
                <Carousel items={slides} interval={4000} className='home-carousel' />

                <div className='motive-text'>
                    <h1>{translate('home.title')}</h1>
                    <p>{translate('home.welcome')}</p>
                    <Link to='/viewAllPets' className='home-cta'>
                        {translate('home.viewAll')}
                    </Link>
                </div>
            </div>

            <div className='recently-added'>
                <div className='recently-added-title'>
                    <h2>{translate('home.recentlySheltered')}</h2>
                </div>

                <div className='recently-added-pets'>
                    {loading ? (
                        <p className='home-loading'>{translate('common.loading')}</p>
                    ) : pets.length === 0 ? (
                        <p className='home-empty'>{translate('home.noPets')}</p>
                    ) : (
                        pets.map((pet, i) => (
                            <div
                                key={pet.id}
                                className='pet-appear'
                                style={{ animationDelay: `${i * 80}ms` }}
                            >
                                <PetCard
                                    pet={pet}
                                    isFavourite={favouriteIds.has(pet.id)}
                                    isInCart={cartIds.has(pet.id)}
                                    onFavourite={() => toggleFavourite(pet.id, pet.name)}
                                    onAddToCart={() => addToCart(pet.id, pet.name)}
                                />
                            </div>
                        ))
                    )}
                </div>
                <Link to='/viewAllPets' className='home-view-all'>
                    {translate('home.viewAll')}
                </Link>
            </div>
        </div>
    )
}

export default Home
