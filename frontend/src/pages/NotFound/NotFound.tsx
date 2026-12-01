import { Link } from 'react-router-dom'

import { translate } from '@/i18n/translate'

import './NotFound.css'

function NotFound() {
    return (
        <main className='not-found'>
            <div className='not-found-card'>
                <span className='not-found-code'>404</span>
                <h1>{translate('notFound.title')}</h1>
                <p>{translate('notFound.message')}</p>
                <div className='not-found-actions'>
                    <Link to='/' className='not-found-btn not-found-btn-primary'>
                        {translate('notFound.backHome')}
                    </Link>
                    <Link to='/viewAllPets' className='not-found-btn not-found-btn-secondary'>
                        {translate('notFound.browsePets')}
                    </Link>
                </div>
            </div>
        </main>
    )
}

export default NotFound
