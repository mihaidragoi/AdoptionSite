import { translate } from '@/i18n/translate.ts'
import { getAgeInMonths } from './age.ts'

export { getAgeInMonths }

export function formatAge(birthDate: Date | string): string {
    const total = getAgeInMonths(birthDate);
    const years = Math.floor(total / 12);
    const months = total % 12;

    if (years === 0) return translate('age.months', { count: months });
    if (months === 0) return translate('age.years', { count: years });

    return translate('age.yearsAndMonths', {
        years: translate('age.years', { count: years }),
        months: translate('age.months', { count: months }),
    });
}
