import { Link } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { formatAge, formatPrice } from '@/utils/format'
import type { PetData } from '@/types'

import './FavouriteItem.css'
import { apiUrl } from '@/api/config'

type FavouriteItemProps = {
    item: PetData
    isInCart: boolean
    onRemove: (id: string) => void
    onAddToCart: (id: string) => void
}

function FavouriteItem({ item, isInCart, onRemove, onAddToCart }: FavouriteItemProps) {
    return (
        <div className='favourite-item'>
            <Link to={`/pets/${item.id}`} className='favourite-item-image-link' tabIndex={-1}>
                {item.imageUrl ? (
                    <img src={apiUrl(item.imageUrl)} alt={item.name} className='favourite-item-image' />
                ) : (
                    <div className='favourite-item-image' />
                )}
            </Link>
            <div className='favourite-item-details'>
                <Link to={`/pets/${item.id}`} className='favourite-item-link'>
                    <h3 className='favourite-item-name'>{item.name}</h3>
                </Link>
                <p className='favourite-item-description'>{item.description}</p>
                <p className='favourite-item-age'>
                    {translate('cart.age')}: {formatAge(item.birthDate)}
                </p>
            </div>
            <div className='favourite-item-actions'>
                <strong className='favourite-item-price'>{formatPrice(item.price)}</strong>
                <button
                    className='favourite-item-add-to-cart-button'
                    onClick={() => onAddToCart(item.id)}
                    disabled={isInCart}
                >
                    {translate(isInCart ? 'pet.inCart' : 'pet.addToCart')}
                </button>
                <button className='favourite-item-remove-button' onClick={() => onRemove(item.id)}>
                    {translate('cart.remove')}
                </button>
            </div>
        </div>
    )
}

export default FavouriteItem
