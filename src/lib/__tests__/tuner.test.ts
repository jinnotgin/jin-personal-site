import { describe, expect, it } from 'vitest'

import { appBySlug } from '@/data/apps'
import { journey } from '@/data/journey'
import { tones } from '@/data/tones'
import { artIds } from '@/lib/signalArt'
import { listProjects } from '@/lib/projectsIndex'
import { contrast, nearestStation, signalAt, stations } from '@/lib/tuner'

describe('stations', () => {
	it('puts every project on the dial, oldest first, with Jin at the "now" end', () => {
		expect(stations).toHaveLength(listProjects().length + 1)
		expect(stations[stations.length - 1]?.slug).toBe('jin')
		const years = stations.slice(0, -1).map((s) => s.year)
		expect(years).toEqual([...years].sort((a, b) => a - b))
		expect(years[0]).toBe(2012)
	})

	it('gives every station its own colours and picture', () => {
		const slugs = stations.map((s) => s.slug)
		expect(artIds).toEqual(expect.arrayContaining(slugs))
		expect(Object.keys(tones).sort()).toEqual(slugs.filter((slug) => slug !== 'jin').sort())
	})

	it('keeps text readable in every station’s colours', () => {
		const faint = stations.filter((s) => contrast(s.tone.bg, s.tone.ink) < 4.5)
		expect(faint.map((s) => s.slug)).toEqual([])
	})

	it('links stations with a public app to that app', () => {
		expect(stations.find((s) => s.slug === 'pixelpress')?.app).toEqual(appBySlug('pixelpress'))
		expect(stations.find((s) => s.slug === 'promptpal')?.app).toBeUndefined()
	})
})

describe('tuning', () => {
	it('is clear on a station and lost halfway between two', () => {
		expect(signalAt(3)).toBe(1)
		expect(signalAt(3.5)).toBe(0)
		expect(signalAt(3.05)).toBe(1)
		expect(signalAt(3.3)).toBeGreaterThan(0)
		expect(signalAt(3.3)).toBeLessThan(1)
	})

	it('snaps to a station that exists', () => {
		expect(nearestStation(3.4)).toBe(3)
		expect(nearestStation(-2)).toBe(0)
		expect(nearestStation(999)).toBe(stations.length - 1)
	})
})

describe('journey', () => {
	it('only points at projects that exist', () => {
		const slugs = listProjects().map((p) => p.slug)
		const made = journey.flatMap((entry) => entry.projects ?? [])
		expect(slugs).toEqual(expect.arrayContaining(made))
	})
})
