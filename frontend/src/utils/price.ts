import i18n from '@/i18n'

export function formatPrice(value: number): string {
    const locale = i18n.language === 'en' ? 'en-US' : 'ro-RO'
    const amount = new Intl.NumberFormat(locale, {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(value)
    return `${amount} RON`
}
