import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { formatAge, formatDate, formatPrice } from '@/utils/format'
import type { PetDetails } from '@/types'
import { toastConnectionError, toastResponseError } from '@/api/errors'
import { useCart } from '@/context/CartContext'
import Carousel from '@/components/Carousel/Carousel'
import { useFavourites } from '@/context/FavouritesContext'

import heartIcon from '@/assets/navbar/heart.svg'
import heartFilledIcon from '@/assets/navbar/heart-solid-full.svg'

import './ViewPet.css'

function ViewPet() {
    const { id } = useParams()
    const [pet, setPet] = useState<PetDetails | null>(null)
    const [loading, setLoading] = useState(true)

    const { cartIds, addToCart } = useCart()
    const { favouriteIds, toggleFavourite } = useFavourites()

    useEffect(() => {
        async function fetchPet() {
            setLoading(true)
            try {
                const response = await fetch(`/api/pets/${id}`)
                if (!response.ok) {
                    await toastResponseError(response)
                    setPet(null)
                    return
                }
                const data: PetDetails = await response.json()
                data.id = String(data.id)
                data.media = [...data.media].sort((a, b) => Number(b.isCover) - Number(a.isCover))
                setPet(data)
            } catch {
                toastConnectionError()
            } finally {
                setLoading(false)
            }
        }
        fetchPet()
    }, [id])

    if (loading) return <p className='view-pet-message'>{translate('common.loading')}</p>
    if (!pet)
        return (
            <div className='view-pet-message'>
                <p>{translate('errors.PetNotFound')}</p>
                <Link to='/viewAllPets'>{translate('viewPets.title')}</Link>
            </div>
        )

    const isFavourite = favouriteIds.has(pet.id)
    const isInCart = cartIds.has(pet.id)
    const favouriteLabel = translate(isFavourite ? 'pet.unfavourite' : 'pet.favourite')

    return (
        <div className='view-pet-page'>
            <nav className='view-pet-breadcrumb' aria-label='breadcrumb'>
                <Link to='/'>{translate('nav.home')}</Link>
                <span aria-hidden='true'>/</span>
                <Link to='/viewAllPets'>{translate('viewPets.title')}</Link>
                <span aria-hidden='true'>/</span>
                <span>{pet.name}</span>
            </nav>

            <div className='view-pet'>
                <Carousel key={pet.id} items={pet.media} alt={pet.name} showThumbnails />

                <div className='view-pet-info'>
                    <h1>{pet.name}</h1>
                    {pet.breed && <p className='view-pet-subtitle'>{pet.breed}</p>}

                    <div className='view-pet-buy'>
                        <div className='view-pet-price-box'>
                            <span className='view-pet-price-label'>
                                {translate('petDetails.adoptionFee')}
                            </span>
                            <strong className='view-pet-price'>{formatPrice(pet.price)}</strong>
                        </div>

                        {pet.isAdopted ? (
                            <span className='view-pet-adopted'>{translate('admin.adopted')}</span>
                        ) : (
                            <div className='view-pet-buttons'>
                                <button
                                    type='button'
                                    className='view-pet-cart'
                                    onClick={() => addToCart(pet.id, pet.name)}
                                    disabled={isInCart}
                                >
                                    {translate(isInCart ? 'pet.inCart' : 'pet.addToCart')}
                                </button>
                                <button
                                    type='button'
                                    className={`view-pet-fav ${isFavourite ? 'is-active' : ''}`}
                                    onClick={() => toggleFavourite(pet.id, pet.name)}
                                    aria-pressed={isFavourite}
                                    aria-label={favouriteLabel}
                                    title={favouriteLabel}
                                >
                                    <img src={isFavourite ? heartFilledIcon : heartIcon} alt='' />
                                </button>
                            </div>
                        )}
                    </div>

                    <div className='view-pet-details'>
                        <p>
                            <span>{translate('petDetails.type')}</span>
                            {translate(`enums.type.${pet.type}`)}
                        </p>
                        <p>
                            <span>{translate('petDetails.sex')}</span>
                            {translate(`enums.sex.${pet.sex}`)}
                        </p>
                        <p>
                            <span>{translate('petDetails.size')}</span>
                            {translate(`enums.size.${pet.size}`)}
                        </p>
                        <p>
                            <span>{translate('petDetails.age')}</span>
                            {formatAge(pet.birthDate)}
                        </p>
                        <p>
                            <span>{translate('petDetails.shelterDate')}</span>
                            {formatDate(pet.shelterDate)}
                        </p>
                        <p>
                            <span>{translate('petDetails.neutered')}</span>
                            {translate(`enums.yesNo.${pet.isNeutered}`)}
                        </p>
                        <p>
                            <span>{translate('petDetails.vaccinated')}</span>
                            {translate(`enums.yesNo.${pet.isVaccinated}`)}
                        </p>
                    </div>

                    {pet.description && (
                        <>
                            <h2 className='view-pet-about'>{translate('petDetails.about')}</h2>
                            <p className='view-pet-description'>{pet.description}</p>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}

export default ViewPet
