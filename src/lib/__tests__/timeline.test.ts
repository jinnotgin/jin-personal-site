import { describe, expect, it } from 'vitest'

import { roleAt } from '@/lib/timeline'

const roles = [
	{ start: 2023, end: 2027 },
	{ start: 2012, end: 2027 },
	{ start: 2019, end: 2020 },
	{ start: 2011, end: 2011.5 },
]

describe('roleAt', () => {
	it('picks the most specific role when several overlap', () => {
		expect(roleAt(roles, 2019.5)).toBe(2)
		expect(roleAt(roles, 2025)).toBe(0)
	})

	it('falls back to the long-running role between jobs', () => {
		expect(roleAt(roles, 2015)).toBe(1)
	})

	it('picks the nearest role when none covers the date', () => {
		expect(roleAt(roles, 2011.6)).toBe(3)
		expect(roleAt(roles, 2011.9)).toBe(1)
		expect(roleAt(roles, 2030)).toBe(0)
	})
})
