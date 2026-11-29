import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { translate } from '@/i18n/translate'

import favoriteIcon from '@/assets/navbar/heart.svg'
import cartIcon from '@/assets/navbar/cart.svg'
import defaultProfilePic from '@/assets/testing/profile_pic.png'

import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import SearchBar from '@/components/SearchBar/SearchBar'

import './NavBar.css'
import { apiUrl } from '@/api/config'

function NavBar() {
    const { user, logout, profilePicVersion } = useAuth()
    const navigate = useNavigate()
    const [menuOpen, setMenuOpen] = useState(false)
    const [picFailed, setPicFailed] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)
    const { count } = useCart()

    const profilePic =
        user && !picFailed ? apiUrl(`/api/user/profile-picture?t=${profilePicVersion}`) : defaultProfilePic

    useEffect(() => {
        setPicFailed(false)
    }, [user?.id, profilePicVersion])

    useEffect(() => {
        if (!menuOpen) return

        function onPointerDown(e: PointerEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false)
            }
        }
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') setMenuOpen(false)
        }

        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
        }
    }, [menuOpen])

    async function handleLogout() {
        setMenuOpen(false)
        await logout()
        navigate('/login')
    }

    const avatar = (
        <img className='nav-account' src={profilePic} alt='' onError={() => setPicFailed(true)} />
    )

    return (
        <header className='main-nav-bar'>
            <Link to='/' className='logo'>
                Pet Alliance
            </Link>

            <SearchBar />

            <div className='account-bar'>
                {user ? (
                    <div className='nav-user' ref={menuRef}>
                        <span className='nav-username'>
                            {translate('navbar.greeting', { name: user.firstName })}
                        </span>
                        <button
                            type='button'
                            className='nav-account-button'
                            onClick={() => setMenuOpen((o) => !o)}
                            aria-haspopup='menu'
                            aria-expanded={menuOpen}
                            aria-label={translate('navbar.account')}
                        >
                            {avatar}
                        </button>

                        {menuOpen && (
                            <div className='nav-menu' role='menu'>
                                <Link
                                    to='/orders'
                                    className='nav-menu-item'
                                    role='menuitem'
                                    onClick={() => setMenuOpen(false)}
                                >
                                    {translate('navbar.orders')}
                                </Link>
                                <Link
                                    to='/settings'
                                    className='nav-menu-item'
                                    role='menuitem'
                                    onClick={() => setMenuOpen(false)}
                                >
                                    {translate('navbar.settings')}
                                </Link>
                                {user.role === 'Admin' && (
                                    <Link
                                        to='/administratorSettings'
                                        className='nav-menu-item'
                                        role='menuitem'
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        {translate('navbar.administratorSettings')}
                                    </Link>
                                )}
                                <button
                                    type='button'
                                    className='nav-menu-item'
                                    role='menuitem'
                                    onClick={handleLogout}
                                >
                                    {translate('navbar.logout')}
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <Link to='/login' aria-label={translate('navbar.account')}>
                        {avatar}
                    </Link>
                )}

                <Link to='/favourites' aria-label={translate('navbar.favorites')}>
                    <img className='nav-icon' src={favoriteIcon} alt='' />
                </Link>

                <Link to='/cart' className='nav-cart-link' aria-label={translate('navbar.cart')}>
                    <img className='nav-icon' src={cartIcon} alt='' />
                    {count > 0 && <span className='nav-cart-count'>{count}</span>}
                </Link>
            </div>
        </header>
    )
}

export default NavBar
