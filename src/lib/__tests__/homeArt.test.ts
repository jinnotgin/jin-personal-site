import { describe, expect, it } from 'vitest'

import { arrangeHome, type HomeScene } from '@/lib/homeArt'

const desktop: HomeScene = {
	width: 1440,
	height: 792,
	words: 145,
	now: { x: 1378, y: 690 },
	pull: 0,
}
const phone: HomeScene = {
	width: 390,
	height: 792,
	words: 460,
	now: { x: 370, y: 700 },
	pull: 0,
}

describe('the kite on the homepage', () => {
	it('is flown from just above "Now" on a wide screen', () => {
		const { flyer, kite } = arrangeHome(desktop)
		expect(flyer.x).toBe(desktop.now.x)
		expect(desktop.now.y - flyer.y).toBe(24)
		expect(kite.x).toBeLessThan(flyer.x)
		expect(flyer.facing).toBe(-1)
	})

	it('is flown from just above the greeting on a phone', () => {
		const { flyer, kite } = arrangeHome(phone)
		expect(phone.words - flyer.y).toBe(15)
		expect(flyer.x).toBeLessThan(phone.width / 4)
		expect(kite.x).toBeGreaterThan(flyer.x)
		expect(flyer.facing).toBe(1)
	})

	it.each([desktop, phone])('leans when the dial is pulled, while the flyer stays put', (scene) => {
		const rest = arrangeHome(scene)
		const pulled = arrangeHome({ ...scene, pull: -0.3 })
		expect(pulled.kite.turn).toBeLessThan(rest.kite.turn)
		expect(pulled.kite.x).toBeLessThan(rest.kite.x)
		expect([pulled.flyer.x, pulled.flyer.y]).toEqual([rest.flyer.x, rest.flyer.y])
	})

	it('never leans further than one station', () => {
		expect(arrangeHome({ ...desktop, pull: -20 })).toEqual(arrangeHome({ ...desktop, pull: -1 }))
	})

	it('keeps the kite clear of the words on an upright tablet', () => {
		const tablet = { width: 820, height: 1110, words: 300, now: { x: 780, y: 1010 }, pull: 0 }
		const { kite, flyer } = arrangeHome(tablet)
		expect(kite.x - kite.size).toBeGreaterThan(tablet.width * 0.5)
		expect(flyer.x + flyer.size * 0.25).toBeLessThan(tablet.width)
	})
})
