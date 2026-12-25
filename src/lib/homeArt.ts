/**
 * The picture at "Now": someone flying a kite. You cannot see the wind, so you build
 * something that shows it to you. Unlike the project pictures it is laid out against the
 * page, so the flyer can stand by the dial or on the greeting. White on black, as in signalArt.
 */
export type Ctx = CanvasRenderingContext2D
export type Point = [number, number]

const TAU = Math.PI * 2
/** Below this width the picture sits above the words instead of beside them. */
export const PHONE = 760

/** Everything is in page pixels from the receiver's top left corner. */
export interface HomeScene {
	width: number
	height: number
	/** Where the words start, from the top. */
	words: number
	/** The top of the dial's knob when it rests at "Now". */
	now: { x: number; y: number }
	/** How far the knob is from "Now", in stations. */
	pull: number
}

export interface Arrangement {
	/** `size` is from the cross to a side corner; `turn` is in radians. */
	kite: { x: number; y: number; size: number; turn: number }
	/** `x` and `y` are the feet, `size` the height. Facing 1 is right, -1 left. */
	flyer: { x: number; y: number; size: number; facing: 1 | -1; lean: number }
}

export function arrangeHome({ width, height, words, now, pull }: HomeScene): Arrangement {
	const tug = Math.max(-1, Math.min(1, pull))
	if (width < PHONE) {
		return {
			kite: {
				x: width * (0.74 + tug * 0.05),
				y: words * 0.2,
				size: words * 0.135,
				turn: 0.42 + tug * 0.3,
			},
			flyer: { x: width * 0.155, y: words - 15, size: words * 0.17, facing: 1, lean: tug * 0.2 },
		}
	}
	// Upright tablets are tall but narrow, so there the width sets the size.
	const scale = Math.min(height, width * 0.8)
	return {
		kite: {
			x: width * (0.69 + tug * 0.04),
			y: height * 0.25,
			size: scale * 0.165,
			turn: -0.36 + tug * 0.3,
		},
		flyer: { x: now.x, y: now.y - 24, size: scale * 0.135, facing: -1, lean: -tug * 0.2 },
	}
}

/** How much longer the kite is below its cross than above it. */
const TAPER = 1.75

/** Returns the foot of the kite, where the string is tied. */
export function drawKite(c: Ctx, { x, y, size, turn }: Arrangement['kite']): Point {
	c.save()
	c.translate(x, y)
	c.rotate(turn)
	for (const [side, shade] of [
		[-1, '#fff'],
		[1, '#4d4d4d'],
	] as const) {
		c.fillStyle = shade
		c.beginPath()
		c.moveTo(0, -size)
		c.lineTo(side * size, 0)
		c.lineTo(0, size * TAPER)
		c.fill()
	}
	c.restore()
	return [x - Math.sin(turn) * size * TAPER, y + Math.cos(turn) * size * TAPER]
}

/** The figure is drawn 19 units tall, facing right, with its feet at 0,0. */
const TALL = 19
const HAND: Point = [4.4, -14.4]

/** Returns the raised hand, which holds the string. */
export function drawFlyer(c: Ctx, { x, y, size, facing, lean }: Arrangement['flyer']): Point {
	const unit = size / TALL
	const tilt = lean * facing
	c.save()
	c.translate(x, y)
	c.scale(unit * facing, unit)
	c.rotate(tilt)
	c.beginPath()
	c.arc(-0.9, -16.4, 2.6, 0, TAU)
	c.fill()
	c.lineWidth = 3.5
	c.beginPath()
	c.moveTo(-1.2, -11.3)
	c.lineTo(-1.5, -7.6)
	c.stroke()
	c.lineWidth = 1.9
	c.beginPath()
	c.moveTo(-1.2, -11.8)
	c.lineTo(2, -11.6)
	c.lineTo(...HAND)
	c.moveTo(-1.9, -6.6)
	c.lineTo(-3.4, -0.9)
	c.moveTo(-1.1, -6.6)
	c.lineTo(1.5, -0.9)
	c.stroke()
	c.restore()
	const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)]
	return [
		x + facing * unit * (HAND[0] * cos - HAND[1] * sin),
		y + unit * (HAND[0] * sin + HAND[1] * cos),
	]
}

/** Clears the canvas and sets it up to be drawn on in page pixels, whatever its resolution. */
export function openSheet(canvas: HTMLCanvasElement, width: number, height: number): Ctx {
	const c = canvas.getContext('2d')!
	c.setTransform(1, 0, 0, 1, 0, 0)
	c.fillStyle = '#000'
	c.fillRect(0, 0, canvas.width, canvas.height)
	c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
	return c
}

/** Paints the scene over the whole canvas. */
export function paintHome(canvas: HTMLCanvasElement, scene: HomeScene) {
	const { width, height, words } = scene
	const c = openSheet(canvas, width, height)

	const { kite, flyer } = arrangeHome(scene)
	const [kx, ky] = drawKite(c, kite)
	c.fillStyle = c.strokeStyle = '#fff'
	c.lineCap = c.lineJoin = 'round'
	const [hx, hy] = drawFlyer(c, flyer)

	// The string leaves the hand almost level, sags, then climbs to the kite.
	c.beginPath()
	c.moveTo(hx, hy)
	if (width < PHONE) {
		c.lineWidth = 4.4
		c.bezierCurveTo(hx + width * 0.32, hy + 16, kx - width * 0.05, ky + words * 0.3, kx, ky)
	} else {
		const across = hx - kx
		c.lineWidth = Math.max(6.4, width / 225)
		c.bezierCurveTo(hx - across * 0.36, hy + 12, kx + across * 0.16, ky + (hy - ky) * 0.66, kx, ky)
	}
	c.stroke()
}

/** The kite by itself in a square, for pictures too small to hold the person flying it. */
export function paintKiteOnly(canvas: HTMLCanvasElement) {
	const c = canvas.getContext('2d')!
	c.setTransform(1, 0, 0, 1, 0, 0)
	c.fillStyle = '#000'
	c.fillRect(0, 0, canvas.width, canvas.height)
	c.setTransform(canvas.width / 100, 0, 0, canvas.height / 100, 0, 0)
	const [x, y] = drawKite(c, { x: 60, y: 34, size: 28, turn: 0.42 })
	c.strokeStyle = '#fff'
	c.lineWidth = 6
	c.lineCap = 'round'
	c.beginPath()
	c.moveTo(x, y)
	c.quadraticCurveTo(x - 6, 96, 8, 94)
	c.stroke()
}
