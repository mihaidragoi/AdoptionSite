import i18n from '@/i18n'
import { getAgeInMonths } from './age'

function locale() {
    return i18n.language === 'en' ? 'en-US' : 'ro-RO'
}

export function formatAge(birthDate: string | null): string {
    if (!birthDate) return i18n.t('age.unknown')

    const total = getAgeInMonths(birthDate)
    const years = Math.floor(total / 12)
    const months = total % 12

    if (years === 0) return i18n.t('age.months', { count: months })
    if (months === 0) return i18n.t('age.years', { count: years })

    return i18n.t('age.yearsAndMonths', {
        years: i18n.t('age.years', { count: years }),
        months: i18n.t('age.months', { count: months }),
    })
}

export function formatPrice(value: number): string {
    const amount = new Intl.NumberFormat(locale(), {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(value)
    return `${amount} RON`
}

export function formatDate(value: string): string {
    return new Date(value).toLocaleDateString(locale())
}

export function formatDateTime(value: string): string {
    return new Date(value).toLocaleString(locale())
}
