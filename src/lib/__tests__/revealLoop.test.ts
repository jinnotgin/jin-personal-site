import { describe, expect, it } from 'vitest'

import { RevealLoop, type Spot } from '@/lib/revealLoop'

/** Runs the loop for a while and reports how far the photo spread, frame by frame. */
function run(loop: RevealLoop, seconds: number) {
	const frames: { spread: number; centre: Spot }[] = []
	for (let t = 0; t < seconds; t += 1 / 60) {
		loop.step(1 / 60)
		frames.push({ spread: loop.spread, centre: loop.centre })
	}
	return frames
}
const widest = (frames: { spread: number }[]) => Math.max(...frames.map((f) => f.spread))

describe('the portrait left alone', () => {
	it('keeps showing part of the photo, never all of it', () => {
		const frames = run(new RevealLoop(), 30)
		expect(widest(frames)).toBeGreaterThan(0.2)
		expect(widest(frames)).toBeLessThan(0.3)
		expect(frames.filter((f) => f.spread === 0).length).toBeGreaterThan(60)
	})

	it('starts somewhere new each time, only while nothing shows', () => {
		const frames = run(new RevealLoop(), 60)
		const moves = frames.slice(1).filter((f, i) => f.centre !== frames[i]!.centre)
		expect(moves.length).toBeGreaterThan(8)
		expect(moves.every((f) => f.spread < 0.001)).toBe(true)
		const spots = [...new Set(frames.map((f) => f.centre))]
		spots.slice(1).forEach(([x, y], i) => {
			expect(Math.hypot(x - spots[i]![0], y - spots[i]![1])).toBeGreaterThan(0.25)
		})
	})
})

describe('pressing and holding', () => {
	it('spreads the whole photo from the finger, and keeps it there', () => {
		const loop = new RevealLoop()
		loop.press([0.2, 0.8])
		expect(loop.centre).toEqual([0.2, 0.8])
		run(loop, 2)
		expect(loop.spread).toBe(1)
		run(loop, 20)
		expect(loop.spread).toBe(1)
		expect(loop.centre).toEqual([0.2, 0.8])
	})

	it('shrinks back to the finger, then loops again', () => {
		const loop = new RevealLoop()
		loop.press([0.2, 0.8])
		run(loop, 2)
		loop.release()
		const fading = run(loop, 1)
		expect(fading.every((f) => f.centre[0] === 0.2)).toBe(true)
		expect(fading[fading.length - 1]!.spread).toBe(0)
		const after = run(loop, 5)
		expect(widest(after)).toBeGreaterThan(0.2)
		expect(after[after.length - 1]!.centre).not.toEqual([0.2, 0.8])
	})

	it('does not jump when pressed again elsewhere before the photo has gone', () => {
		const loop = new RevealLoop()
		loop.press([0.2, 0.8])
		run(loop, 2)
		loop.release()
		run(loop, 0.2)
		loop.press([0.9, 0.1])
		expect(loop.centre).toEqual([0.2, 0.8])
	})
})

describe('with reduced motion', () => {
	it('never loops, and shows or hides the photo at once', () => {
		const loop = new RevealLoop({ still: true })
		expect(widest(run(loop, 20))).toBe(0)
		loop.press([0.5, 0.5])
		loop.step(0)
		expect(loop.spread).toBe(1)
		loop.release()
		loop.step(0)
		expect(loop.spread).toBe(0)
	})
})
