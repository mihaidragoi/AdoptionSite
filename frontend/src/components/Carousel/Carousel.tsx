import { useEffect, useState } from 'react'

import { translate } from '@/i18n/translate'

import './Carousel.css'
import { apiUrl } from '@/api/config'

export type CarouselItem = {
    url: string
    type: string
}

type CarouselProps = {
    items: CarouselItem[]
    alt?: string
    interval?: number
    showThumbnails?: boolean
    className?: string
}

export default function Carousel({
    items,
    alt = '',
    interval = 5000,
    showThumbnails = false,
    className = '',
}: CarouselProps) {
    const [index, setIndex] = useState(0)
    const count = items.length
    const current = items[Math.min(index, count - 1)]
    const isVideo = current?.type === 'Video'

    function goTo(next: number) {
        setIndex(((next % count) + count) % count)
    }

    useEffect(() => {
        if (count < 2 || isVideo) return
        const timer = setTimeout(() => setIndex((i) => (i + 1) % count), interval)
        return () => clearTimeout(timer)
    }, [index, count, isVideo, interval])

    if (!current) return <div className={`carousel carousel-empty ${className}`} />

    return (
        <div className={`carousel ${className}`}>
            <div className='carousel-stage'>
                {isVideo ? (
                    <video
                        key={current.url}
                        className='carousel-slide'
                        src={apiUrl(current.url)}
                        autoPlay
                        muted
                        playsInline
                        controls
                        onEnded={() => count > 1 && goTo(index + 1)}
                        onError={() => count > 1 && goTo(index + 1)}
                    />
                ) : (
                    <img key={current.url} className='carousel-slide' src={apiUrl(current.url)} alt={alt} />
                )}

                {count > 1 && (
                    <>
                        <button
                            type='button'
                            className='carousel-arrow carousel-prev'
                            onClick={() => goTo(index - 1)}
                            aria-label={translate('carousel.previous')}
                        >
                            ‹
                        </button>
                        <button
                            type='button'
                            className='carousel-arrow carousel-next'
                            onClick={() => goTo(index + 1)}
                            aria-label={translate('carousel.next')}
                        >
                            ›
                        </button>
                    </>
                )}

                {count > 1 && !showThumbnails && (
                    <div className='carousel-dots'>
                        {items.map((item, i) => (
                            <button
                                key={item.url}
                                type='button'
                                className={i === index ? 'is-active' : ''}
                                onClick={() => goTo(i)}
                                aria-label={translate('carousel.goTo', { index: i + 1 })}
                            />
                        ))}
                    </div>
                )}
            </div>

            {count > 1 && showThumbnails && (
                <div className='carousel-thumbs'>
                    {items.map((item, i) => (
                        <button
                            key={item.url}
                            type='button'
                            className={`carousel-thumb ${i === index ? 'is-active' : ''}`}
                            onClick={() => goTo(i)}
                            aria-label={translate('carousel.goTo', { index: i + 1 })}
                        >
                            {item.type === 'Video' ? (
                                <>
                                    <video src={apiUrl(item.url)} muted preload='metadata' />
                                    <span className='carousel-play' aria-hidden='true'>
                                        ▶
                                    </span>
                                </>
                            ) : (
                                <img src={apiUrl(item.url)} alt='' loading='lazy' />
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}
