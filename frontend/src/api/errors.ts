import i18n from '@/i18n'
import { HttpStatus } from '@/api/httpStatus'
import { toast } from '@/components/Toast/Toast'

export async function getErrorMessage(res: Response): Promise<string> {
    if (res.status === HttpStatus.TooManyRequests) {
        return i18n.t('errors.TooManyRequests')
    }

    if (res.status >= HttpStatus.InternalServerError) {
        return i18n.t('errors.NoConnection')
    }

    const code = await res.json().catch(() => null)

    if (typeof code === 'string') {
        return i18n.t(`errors.${code}`, { defaultValue: i18n.t('errors.Unknown') })
    }

    return i18n.t('errors.Unknown')
}

export async function toastResponseError(res: Response): Promise<string> {
    const message = await getErrorMessage(res)
    toast.error(message)
    return message
}

export function toastConnectionError(): string {
    const message = i18n.t('errors.NoConnection')
    toast.error(message)
    return message
}
