import { translate } from '@/i18n/translate'

import './Pagination.css'

type PaginationProps = {
    page: number
    pageSize: number
    totalCount: number
    onChange: (page: number) => void
}

function pageNumbers(page: number, totalPages: number): (number | null)[] {
    const pages: (number | null)[] = []
    for (let p = 1; p <= totalPages; p++) {
        const nearCurrent = Math.abs(p - page) <= 1
        if (p === 1 || p === totalPages || nearCurrent) {
            pages.push(p)
        } else if (pages[pages.length - 1] !== null) {
            pages.push(null)
        }
    }
    return pages
}

export default function Pagination({ page, pageSize, totalCount, onChange }: PaginationProps) {
    const totalPages = Math.ceil(totalCount / pageSize)
    if (totalPages <= 1) return null

    return (
        <nav className='pagination' aria-label={translate('pagination.label')}>
            <button
                type='button'
                onClick={() => onChange(page - 1)}
                disabled={page <= 1}
                aria-label={translate('pagination.previous')}
            >
                ‹
            </button>

            {pageNumbers(page, totalPages).map((p, i) =>
                p === null ? (
                    <span key={`gap-${i}`} className='pagination-gap'>
                        …
                    </span>
                ) : (
                    <button
                        key={p}
                        type='button'
                        className={p === page ? 'is-active' : ''}
                        onClick={() => onChange(p)}
                        aria-current={p === page ? 'page' : undefined}
                    >
                        {p}
                    </button>
                ),
            )}

            <button
                type='button'
                onClick={() => onChange(page + 1)}
                disabled={page >= totalPages}
                aria-label={translate('pagination.next')}
            >
                ›
            </button>
        </nav>
    )
}
