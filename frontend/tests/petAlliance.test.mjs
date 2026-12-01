import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import { getAgeInMonths } from '../src/utils/age.ts'
import { toPetData } from '../src/types.ts'
import { HttpStatus } from '../src/api/httpStatus.ts'
import ro from '../src/i18n/ro.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }

describe('getAgeInMonths', () => {
    it('returns 12 months for a one year old pet', () => {
        assert.equal(getAgeInMonths('2025-11-25', new Date('2026-11-25')), 12)
    })

    it('subtracts one month when birth day has not passed yet', () => {
        assert.equal(getAgeInMonths('2025-11-25', new Date('2026-11-10')), 11)
    })

    it('returns 0 for a future birth date', () => {
        assert.equal(getAgeInMonths('2027-01-01', new Date('2026-11-25')), 0)
    })
})

describe('toPetData', () => {
    it('converts numeric id to string', () => {
        assert.equal(toPetData({ id: 5, name: 'Rex' }).id, '5')
    })

    it('converts price to number', () => {
        assert.equal(toPetData({ id: 5, name: 'Rex', price: '250' }).price, 250)
    })

    it('sets default price to 0 when missing', () => {
        assert.equal(toPetData({ id: 5, name: 'Rex' }).price, 0)
    })

    it('sets null for missing birthDate and breed', () => {
        const pet = toPetData({ id: 5, name: 'Lola' })
        assert.equal(pet.birthDate, null)
        assert.equal(pet.breed, null)
    })
})

describe('HttpStatus and i18n', () => {
    it('defines expected HTTP status codes', () => {
        assert.equal(HttpStatus.Ok, 200)
        assert.equal(HttpStatus.Unauthorized, 401)
        assert.equal(HttpStatus.TooManyRequests, 429)
    })

    it('loads Romanian translations', () => {
        assert.equal(ro.nav.home, 'Acasă')
    })

    it('loads English translations', () => {
        assert.equal(en.nav.home, 'Home')
    })
})
