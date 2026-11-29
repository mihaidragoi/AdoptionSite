import { Link } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { formatAge, formatPrice } from '@/utils/format'
import type { PetData } from '@/types'

import heartIcon from '@/assets/navbar/heart.svg'
import heartFilledIcon from '@/assets/navbar/heart-solid-full.svg'
import cartIcon from '@/assets/navbar/cart.svg'

import './PetCard.css'
import { apiUrl } from '@/api/config'

type PetCardProps = {
    pet: PetData
    isFavourite: boolean
    isInCart: boolean
    onFavourite: () => void
    onAddToCart: () => void
}

export default function PetCard({ pet, isFavourite, isInCart, onFavourite, onAddToCart }: PetCardProps) {
    const favouriteLabel = translate(isFavourite ? 'pet.unfavourite' : 'pet.favourite')
    const cartLabel = translate(isInCart ? 'pet.inCart' : 'pet.addToCart')
    const link = `/pets/${pet.id}`

    return (
        <div className='pet-card'>
            <Link to={link} className='pet-card-media' tabIndex={-1} aria-hidden='true'>
                {pet.imageUrl ? (
                    <img src={apiUrl(pet.imageUrl)} alt='' loading='lazy' />
                ) : (
                    <div className='pet-card-placeholder' />
                )}
            </Link>

            <button
                type='button'
                className={`pet-card-favourite ${isFavourite ? 'is-active' : ''}`}
                onClick={onFavourite}
                aria-pressed={isFavourite}
                aria-label={favouriteLabel}
                title={favouriteLabel}
            >
                <img src={isFavourite ? heartFilledIcon : heartIcon} alt='' />
            </button>

            <div className='pet-card-body'>
                <Link to={link} className='pet-card-name'>
                    <h3>{pet.name}</h3>
                </Link>
                <h4>{formatAge(pet.birthDate)}</h4>
                <p className='pet-card-description'>{pet.description}</p>

                <div className='pet-card-footer'>
                    <span className='pet-card-price'>{formatPrice(pet.price)}</span>

                    <div className='pet-card-actions'>
                        <Link to={link} className='pet-card-view-details'>
                            {translate('pet.viewDetails')}
                        </Link>
                        <button
                            type='button'
                            className='pet-card-add-to-cart'
                            onClick={onAddToCart}
                            disabled={isInCart}
                            aria-label={cartLabel}
                            title={cartLabel}
                        >
                            <img src={cartIcon} alt='' />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
