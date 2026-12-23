import { describe, expect, it } from 'vitest'

import { journey } from '@/data/journey'
import { jobForYear } from '@/lib/timeline'

const jobs = [
	{ start: 2023.4, end: 2027 },
	{ start: 2024.2, end: 2025.8 },
	{ start: 2019.8, end: 2020.2 },
	{ start: 2019.2, end: 2020 },
	{ start: 2011.9, end: 2012.25 },
]

describe('jobForYear', () => {
	it('prefers the last job begun that year', () => {
		expect(jobForYear(jobs, 2023)).toBe(0)
		expect(jobForYear(jobs, 2019)).toBe(2)
	})

	it('otherwise uses the most specific job still running', () => {
		expect(jobForYear(jobs, 2012)).toBe(4)
		expect(jobForYear(jobs, 2025)).toBe(1)
		expect(jobForYear(jobs, 2026)).toBe(0)
	})

	it('goes to the nearest job in a year without one', () => {
		expect(jobForYear(jobs, 2014)).toBe(4)
		expect(jobForYear(jobs, 2017)).toBe(3)
	})
})

describe('journey', () => {
	it('counts down through the years, with side work last', () => {
		const years = journey
			.filter((j) => !j.marker)
			.map((j) => Number(j.period.match(/\d{4}/)![0]))
		expect(years).toEqual([...years].sort((a, b) => b - a))
		expect(journey[0]!.marker).toBe('Now')
		expect(journey.map((j) => j.alongside ?? false).lastIndexOf(false)).toBe(journey.length - 2)
	})
})
