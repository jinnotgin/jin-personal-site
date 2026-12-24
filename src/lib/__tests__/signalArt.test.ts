import { describe, expect, it } from 'vitest'

import { speechLevel, STILL_TIME } from '@/lib/signalArt'

describe('the voice in the shhsaid picture', () => {
	const STEP = 0.02
	const levels = Array.from({ length: 1000 }, (_, i) => speechLevel(i * STEP))

	/** Every unbroken stretch of levels that pass. */
	const runs = (passes: (level: number) => boolean) => {
		const found: number[][] = [[]]
		for (const level of levels) {
			if (passes(level)) found[found.length - 1]!.push(level)
			else if (found[found.length - 1]!.length) found.push([])
		}
		return found.filter((run) => run.length)
	}

	it('goes from a hush to full volume', () => {
		expect(Math.min(...levels)).toBeLessThan(0.1)
		expect(Math.max(...levels)).toBeGreaterThan(0.95)
		expect(Math.max(...levels)).toBeLessThanOrEqual(1)
	})

	it('never stays quiet for long', () => {
		let run = 0
		let longest = 0
		for (const level of levels) {
			run = level < 0.2 ? run + STEP : 0
			longest = Math.max(longest, run)
		}
		expect(longest).toBeLessThan(1)
	})

	it('has loud turns and hushed ones', () => {
		const spoken = runs((level) => level >= 0.2).filter((run) => run.length * STEP > 3)
		const loudest = spoken.map((run) => Math.max(...run))
		expect(Math.max(...loudest) - Math.min(...loudest)).toBeGreaterThan(0.4)
	})

	it('dips by different amounts, for different lengths of time', () => {
		const dips = levels.filter((level, i) => level < levels[i - 1]! && level <= levels[i + 1]!)
		for (const [from, to] of [[0, 0.05], [0.05, 0.2], [0.2, 0.3], [0.3, 0.5], [0.5, 0.9]] as const)
			expect(dips.some((dip) => dip >= from && dip < to), `a dip to ${from}–${to}`).toBe(true)
		const pauses = runs((level) => level < 0.2).map((run) => run.length * STEP)
		expect(Math.max(...pauses)).toBeGreaterThan(Math.min(...pauses) * 2)
	})

	it('never jumps, even where the loop turns', () => {
		const jumps = levels.slice(1).map((level, i) => Math.abs(level - levels[i]!))
		expect(Math.max(...jumps, Math.abs(speechLevel(18.999) - speechLevel(19)))).toBeLessThan(0.1)
	})

	it('is caught mid-sentence in the still', () => {
		expect(speechLevel(STILL_TIME)).toBeGreaterThan(0.7)
	})
})
