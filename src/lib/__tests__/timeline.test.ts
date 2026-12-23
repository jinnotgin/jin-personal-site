import { describe, expect, it } from 'vitest'

import { journey } from '@/data/journey'
import { roleAt, roleForYear } from '@/lib/timeline'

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

describe('roleForYear', () => {
	it('prefers a role that began that year', () => {
		expect(roleForYear(roles, 2012)).toBe(1)
		expect(roleForYear(roles, 2023)).toBe(0)
	})

	it('otherwise uses what was happening mid-year', () => {
		expect(roleForYear(roles, 2025)).toBe(0)
		expect(roleForYear(roles, 2015)).toBe(1)
	})

	it('takes the latest when two began in the same year', () => {
		expect(roleForYear([{ start: 2019.2, end: 2020 }, { start: 2019.8, end: 2020 }], 2019)).toBe(1)
	})
})

describe('journey', () => {
	it('counts down through the years, with side work last', () => {
		const years = journey
			.filter((j) => !j.marker)
			.map((j) => Number(j.period.match(/\d{4}/)![0]))
		expect(years).toEqual([...years].sort((a, b) => b - a))
		expect(journey[0]!.marker).toBe('Now')
		expect(journey[journey.length - 1]!.marker).toBe('All along')
	})
})
