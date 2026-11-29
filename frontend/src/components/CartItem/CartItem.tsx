import { Link } from 'react-router-dom'

import { translate } from '@/i18n/translate'
import { formatAge, formatPrice } from '@/utils/format'
import type { PetData } from '@/types'

import './CartItem.css'
import { apiUrl } from '@/api/config'

type CartItemProps = {
    item: PetData
    onRemove: (id: string) => void
}

function CartItem({ item, onRemove }: CartItemProps) {
    return (
        <div className='cart-item'>
            <Link to={`/pets/${item.id}`} className='cart-item-image-link' tabIndex={-1}>
                {item.imageUrl ? (
                    <img src={apiUrl(item.imageUrl)} alt={item.name} className='cart-item-image' />
                ) : (
                    <div className='cart-item-image' />
                )}
            </Link>
            <div className='cart-item-details'>
                <Link to={`/pets/${item.id}`} className='cart-item-link'>
                    <h3 className='cart-item-name'>{item.name}</h3>
                </Link>
                <p className='cart-item-description'>{item.description}</p>
                <p className='cart-item-age'>
                    {translate('cart.age')}: {formatAge(item.birthDate)}
                </p>
            </div>
            <div className='cart-item-side'>
                <strong className='cart-item-price'>{formatPrice(item.price)}</strong>
                <button className='cart-item-remove-button' onClick={() => onRemove(item.id)}>
                    {translate('cart.remove')}
                </button>
            </div>
        </div>
    )
}

export default CartItem
