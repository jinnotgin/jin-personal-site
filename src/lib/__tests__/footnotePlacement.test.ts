import { describe, expect, it } from 'vitest'
import { placeFootnote } from '@/lib/footnotePlacement'

const viewport = { width: 1000, height: 800 }
const card = { width: 300, height: 120 }
const anchor = (left: number, top: number) => ({ left, top, width: 10, bottom: top + 10 })

describe('footnote placement', () => {
	it('sits centred above the reference when there is room', () => {
		const place = placeFootnote(anchor(495, 400), card, viewport)
		expect(place.side).toBe('above')
		expect(place.left).toBe(350)
		expect(place.top + card.height).toBeLessThan(400)
	})

	it('flips below when it would run under the site header', () => {
		const place = placeFootnote(anchor(495, 150), card, viewport)
		expect(place.side).toBe('below')
		expect(place.top).toBeGreaterThan(160)
	})

	it('stays inside both sides of the window', () => {
		expect(placeFootnote(anchor(2, 400), card, viewport).left).toBe(16)
		expect(placeFootnote(anchor(990, 400), card, viewport).left).toBe(1000 - 300 - 16)
	})

	it('takes the roomier side and scrolls when it fits on neither', () => {
		const tall = { width: 300, height: 900 }
		const low = placeFootnote(anchor(495, 600), tall, viewport)
		expect(low.side).toBe('above')
		expect(low.top + low.maxHeight).toBeLessThan(600)
		const high = placeFootnote(anchor(495, 200), tall, viewport)
		expect(high.side).toBe('below')
		expect(high.top + high.maxHeight).toBeLessThanOrEqual(800)
	})
})
