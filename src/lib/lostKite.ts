import { drawFlyer, drawKite, openSheet, PHONE, type Arrangement } from '@/lib/homeArt'

/**
 * The picture on the 404 page: the homepage's kite after its string has snapped. It
 * drifts off while the flyer is left holding the end.
 */
export interface LostScene {
	/** Page pixels, from the picture's top left corner. */
	width: number
	height: number
	words: { top: number; right: number }
	/** Seconds since the string snapped. */
	time: number
}

export function arrangeLost({ width, height, words, time }: LostScene): Arrangement {
	const gone = 1 - Math.exp(-time * 0.75)
	const bob = Math.sin(time * 1.1) * gone
	const sway = Math.sin(time * 0.7 + 1) * gone
	const phone = width < PHONE
	const ground = phone ? words.top - 15 : height
	const size = phone ? ground * 0.11 : Math.min(height * 0.155, width * 0.085)
	const flyerSize = phone ? ground * 0.24 : Math.min(height * 0.27, width * 0.13)
	const flyerX = phone ? width * 0.17 : words.right + flyerSize * 0.5
	const from = { x: flyerX + size * 1.6, y: ground * 0.42 }
	const to = { x: width * (phone ? 0.82 : 0.9), y: ground * (phone ? 0.2 : 0.24) }
	return {
		kite: {
			x: from.x + (to.x - from.x) * gone + sway * size * 0.12,
			y: from.y + (to.y - from.y) * gone + bob * size * 0.14,
			size,
			turn: 0.2 + gone * 0.5 + sway * 0.1,
		},
		flyer: { x: flyerX, y: ground, size: flyerSize, facing: 1, lean: 0.04 },
	}
}

export function paintLost(canvas: HTMLCanvasElement, scene: LostScene) {
	const { width, height, time } = scene
	const c = openSheet(canvas, width, height)
	const { kite, flyer } = arrangeLost(scene)
	const [kx, ky] = drawKite(c, kite)
	c.fillStyle = c.strokeStyle = '#fff'
	c.lineCap = c.lineJoin = 'round'
	const [hx, hy] = drawFlyer(c, flyer)
	c.lineWidth = width < PHONE ? 4.4 : Math.max(6.4, width / 225)

	// What is left on the kite streams behind it.
	const s = kite.size
	const wave = Math.sin(time * 1.9) * s * 0.16
	c.beginPath()
	c.moveTo(kx, ky)
	c.bezierCurveTo(kx - s * 0.1, ky + s * 0.5, kx - s * 0.75, ky + s * 0.1 + wave, kx - s * 0.95, ky + s * 0.75 + wave)
	c.stroke()

	// What is left in the hand hangs down and curls on the ground.
	const f = flyer.size
	const floor = flyer.y - c.lineWidth / 2
	c.beginPath()
	c.moveTo(hx, hy)
	c.bezierCurveTo(hx + f * 0.24, hy + f * 0.05, hx + f * 0.02, floor, hx + f * 0.3, floor)
	c.quadraticCurveTo(hx + f * 0.52, floor, hx + f * 0.5, floor - f * 0.12)
	c.stroke()
}
