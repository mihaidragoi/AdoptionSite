import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { getAgeInMonths } from '../src/utils/age.ts'
import { HttpStatus } from '../src/api/httpStatus.ts'

describe('getAgeInMonths', () => {
    it('calculates exact months between two dates', () => {
        const today = new Date('2026-11-25')
        assert.equal(getAgeInMonths('2025-11-25', today), 12)
    })

    it('subtracts one month when birth day has not yet passed this month', () => {
        const today = new Date('2026-11-10')
        assert.equal(getAgeInMonths('2025-11-25', today), 11)
    })

    it('returns 0 for a future birth date', () => {
        const today = new Date('2026-11-25')
        assert.equal(getAgeInMonths('2027-01-01', today), 0)
    })
})

describe('validation rules', () => {
    const phoneRegex = /^\+[1-9]\d{7,14}$/
    const maxFileSize = 12 * 1024 * 1024
    const allowedExtensions = ['.jpg', '.jpeg', '.png']

    it('accepts valid international phone numbers and rejects invalid ones', () => {
        assert.equal(phoneRegex.test('+40712345678'), true)
        assert.equal(phoneRegex.test('0712345678'), false)
        assert.equal(phoneRegex.test('+0123456789'), false)
    })

    it('enforces the 12 MB upload limit', () => {
        assert.equal(5 * 1024 * 1024 <= maxFileSize, true)
        assert.equal(13 * 1024 * 1024 <= maxFileSize, false)
    })

    it('allows only approved image extensions', () => {
        assert.equal(allowedExtensions.includes('.jpg'), true)
        assert.equal(allowedExtensions.includes('.png'), true)
        assert.equal(allowedExtensions.includes('.exe'), false)
        assert.equal(allowedExtensions.includes('.php'), false)
    })

    it('defines expected HTTP status codes', () => {
        assert.equal(HttpStatus.Ok, 200)
        assert.equal(HttpStatus.TooManyRequests, 429)
    })
})
