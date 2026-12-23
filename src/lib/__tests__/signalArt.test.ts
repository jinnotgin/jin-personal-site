import { describe, expect, it } from 'vitest'

import { speechLevel, STILL_TIME } from '@/lib/signalArt'

describe('the voice in the shhsaid picture', () => {
	const STEP = 0.02
	const levels = Array.from({ length: 1000 }, (_, i) => speechLevel(i * STEP))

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
		expect(longest).toBeLessThan(0.8)
	})

	it('is caught mid-sentence in the still', () => {
		expect(speechLevel(STILL_TIME)).toBeGreaterThan(0.7)
	})
})
