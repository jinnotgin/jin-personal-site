import { describe, expect, it } from 'vitest'
import { arrangeLost } from '@/lib/lostKite'

const desktop = { width: 1280, height: 560, words: { top: 300, right: 540 } }
const phone = { width: 390, height: 640, words: { top: 380, right: 390 } }

describe('the kite that got away', () => {
	it('leaves the flyer standing on the ground beside the words on a wide screen', () => {
		const { flyer } = arrangeLost({ ...desktop, time: 10 })
		expect(flyer.y).toBe(desktop.height)
		expect(flyer.x - flyer.size * 0.3).toBeGreaterThan(desktop.words.right)
	})

	it('leaves the flyer standing on the headline on a phone', () => {
		const { flyer } = arrangeLost({ ...phone, time: 10 })
		expect(flyer.y).toBeLessThan(phone.words.top)
		expect(flyer.y).toBeGreaterThan(phone.words.top - 24)
	})

	it.each([desktop, phone])('drifts away from the flyer, then stays in view', (scene) => {
		const away = (time: number) => {
			const { kite, flyer } = arrangeLost({ ...scene, time })
			return Math.hypot(kite.x - flyer.x, kite.y - flyer.y)
		}
		expect(away(6)).toBeGreaterThan(away(0))
		expect(away(6)).toBeGreaterThan(scene.width * 0.4)
		for (const time of [6, 9, 60, 600]) {
			const { kite } = arrangeLost({ ...scene, time })
			expect(kite.x + kite.size * 0.7).toBeLessThan(scene.width)
			expect(kite.y - kite.size).toBeGreaterThan(0)
		}
	})
})
