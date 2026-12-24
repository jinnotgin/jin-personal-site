/**
 * The pictures behind the halftone: one small moving drawing per project, in
 * white on black over a 100 × 100 space. Brighter means a bigger dot. `t` is in
 * seconds, and every drawing should also hold up as a still at STILL_TIME.
 */
type Ctx = CanvasRenderingContext2D
/** `coarse` is set when there are too few dots for fine detail. */
type Art = (c: Ctx, t: number, coarse: boolean) => void

export const STILL_TIME = 2.4
/** Below this many dots across, a drawing may leave out its fine detail. */
const COARSE_DOTS = 56
const TAU = Math.PI * 2
const CJK = '"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC","Noto Sans SC","Microsoft YaHei",sans-serif'

const grey = (v: number) => `rgb(${Math.round(v * 255)} ${Math.round(v * 255)} ${Math.round(v * 255)})`
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => {
	const x = clamp(v)
	return x * x * (3 - 2 * x)
}
/** 0 → 1 → hold → 0 over a period. */
const breathe = (t: number, period: number) => 0.5 - 0.5 * Math.cos((t / period) * TAU)

function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, v: number) {
	c.fillStyle = grey(v)
	c.beginPath()
	c.roundRect(x, y, w, h, r)
	c.fill()
}
function disc(c: Ctx, x: number, y: number, r: number, v: number) {
	c.fillStyle = grey(v)
	c.beginPath()
	c.arc(x, y, Math.max(0, r), 0, TAU)
	c.fill()
}
function line(c: Ctx, pts: number[][], w: number, v: number) {
	c.strokeStyle = grey(v)
	c.lineWidth = w
	c.lineCap = 'round'
	c.lineJoin = 'round'
	c.beginPath()
	pts.forEach(([x, y], i) => (i ? c.lineTo(x!, y!) : c.moveTo(x!, y!)))
	c.stroke()
}
function ring(c: Ctx, x: number, y: number, r: number, w: number, v: number) {
	c.strokeStyle = grey(v)
	c.lineWidth = w
	c.beginPath()
	c.arc(x, y, Math.max(0, r), 0, TAU)
	c.stroke()
}
/** Draws the first `k` (0–1) of a polyline, as a pen would. */
function pen(c: Ctx, pts: number[][], k: number, w: number, v: number) {
	const lengths = pts.slice(1).map((p, i) => Math.hypot(p[0]! - pts[i]![0]!, p[1]! - pts[i]![1]!))
	let left = lengths.reduce((a, b) => a + b, 0) * k
	const out = [pts[0]!]
	for (let i = 0; i < lengths.length && left > 0; i++) {
		const f = Math.min(1, left / lengths[i]!)
		const [a, b] = [pts[i]!, pts[i + 1]!]
		out.push([a[0]! + (b[0]! - a[0]!) * f, a[1]! + (b[1]! - a[1]!) * f])
		left -= lengths[i]!
	}
	if (k > 0) line(c, out, w, v)
}

const XIE: number[][][] = [
	[[17, 20], [13, 36]],
	[[17, 21], [86, 21], [79, 34]],
	[[42, 41], [70, 39]],
	[[41, 32], [36, 57], [76, 54], [71, 84], [59, 79]],
	[[11, 71], [60, 69]],
]

/** Jin's outline in the portrait photo, as fractions of its width and height. */
const CROWN = [
	[0.352, 0.335], [0.339, 0.285], [0.347, 0.24], [0.38, 0.195], [0.43, 0.16], [0.5, 0.139],
	[0.57, 0.142], [0.635, 0.172], [0.695, 0.222], [0.735, 0.275], [0.773, 0.325], [0.789, 0.39],
	[0.784, 0.455], [0.755, 0.503], [0.738, 0.512],
]
const HAIRLINE = [
	[0.728, 0.488], [0.695, 0.476], [0.662, 0.452], [0.655, 0.4], [0.636, 0.345], [0.618, 0.3],
	[0.56, 0.27], [0.5, 0.252], [0.44, 0.25], [0.395, 0.272], [0.365, 0.325],
]
const REST_OF_HIM = [
	[0.73, 0.545], [0.7, 0.592], [0.665, 0.607], [0.645, 0.65], [0.7, 0.69], [0.82, 0.742],
	[0.942, 0.808], [0.975, 0.88], [1.01, 1.02], [-0.01, 1.02], [0.025, 0.88], [0.075, 0.798],
	[0.18, 0.735], [0.3, 0.685], [0.345, 0.655], [0.326, 0.6], [0.315, 0.51], [0.308, 0.44],
	[0.31, 0.375], [0.345, 0.352],
]

/** The shaved side above his ear, where skin shows through the hair. */
const TEMPLE = [
	[0.61, 0.29], [0.68, 0.3], [0.73, 0.36], [0.735, 0.5], [0.69, 0.5], [0.64, 0.45], [0.63, 0.37],
]

/** Fixed noise, 0–1: the same numbers always give the same answer. */
function scatter(x: number, y: number): number {
	const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
	return n - Math.floor(n)
}
/** Soft, uneven patches, 0–1, about this many pixels across. */
const PATCH = 26
function blotch(x: number, y: number): number {
	const [px, py] = [Math.floor(x / PATCH), Math.floor(y / PATCH)]
	const [fx, fy] = [ease(x / PATCH - px), ease(y / PATCH - py)]
	const row = (r: number) => scatter(px, r) + (scatter(px + 1, r) - scatter(px, r)) * fx
	return ease((row(py) + (row(py + 1) - row(py)) * fy - 0.3) / 0.5)
}

let portrait: HTMLCanvasElement | null = null
let portraitRequested = false
const portraitWaiters = new Set<() => void>()

/** Runs once the portrait can be drawn. Returns a way to stop waiting. */
export function whenPortraitReady(fn: () => void): () => void {
	if (portrait) fn()
	else portraitWaiters.add(fn)
	return () => portraitWaiters.delete(fn)
}

function blur(src: Float32Array, size: number, r: number): Float32Array {
	const pass = (from: Float32Array, step: number, row: number) => {
		const out = new Float32Array(from.length)
		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
				let sum = 0
				let n = 0
				for (let k = Math.max(0, x - r); k <= Math.min(size - 1, x + r); k += 3) {
					sum += from[y * row + k * step]!
					n++
				}
				out[y * row + x * step] = sum / n
			}
		}
		return out
	}
	return pass(pass(src, 1, size), size, 1)
}

function loadPortrait() {
	if (portraitRequested) return
	portraitRequested = true
	const img = new Image()
	img.onload = () => {
		const size = 480
		const sheet = () => {
			const el = document.createElement('canvas')
			el.width = el.height = size
			return el
		}
		const canvas = sheet()
		const c = canvas.getContext('2d', { willReadFrequently: true })!
		c.drawImage(img, 0, 0, size, size)
		const data = c.getImageData(0, 0, size, size)
		const d = data.data

		/** How much of each pixel falls inside an outline, 0–1, with a slightly soft edge. */
		const cutOut = (outline: number[][]) => {
			const m = sheet().getContext('2d', { willReadFrequently: true })!
			m.beginPath()
			outline.forEach(([x, y]) => m.lineTo(x! * size, y! * size))
			m.fill()
			const alpha = m.getImageData(0, 0, size, size).data
			return blur(Float32Array.from({ length: size * size }, (_, i) => alpha[i * 4 + 3]! / 255), size, 3)
		}
		const person = cutOut([...CROWN, ...REST_OF_HIM])
		const hair = cutOut([...CROWN, ...HAIRLINE])
		const temple = blur(cutOut(TEMPLE), size, 9)
		// The side is shaved, so there the skin darkens into hair instead of stopping.
		const side = blur(temple, size, 15)
		const faded = blur(hair, size, 30)
		const depth = blur(person, size, 15)

		const lum = new Float32Array(size * size)
		for (let i = 0; i < lum.length; i++) {
			lum[i] = (0.35 * d[i * 4]! + 0.45 * d[i * 4 + 1]! + 0.2 * d[i * 4 + 2]!) / 255
		}
		const strands = blur(lum, size, 3)
		const blurred = blur(lum, size, 15)
		for (let i = 0; i < lum.length; i++) {
			// Compare each point with its surroundings, so eyes and smile survive the dots.
			const skin = clamp((lum[i]! + (lum[i]! - blurred[i]!) * 1.5 - 0.12) * 1.02) ** 1.55
			// Black hair, so only a trace of its shine shows, with a faint edge to hold the
			// shape against the dark page and faint blotches to keep the dark from going flat.
			const edge = clamp((0.97 - depth[i]!) * 2)
			const tone = strands[i]! * (1 - temple[i]! * 0.68)
			const grain = (lum[i]! - strands[i]!) * (1 - temple[i]! * 0.5)
			const shine = Math.min(clamp((tone - 0.07) * 0.9 + grain), 0.06)
			// The edge catches light only where the hair just inside it does.
			const [x, y] = [i % size, Math.floor(i / size)]
			const inside = Math.round(y + (0.35 * size - y) * 0.1) * size + Math.round(x + (0.56 * size - x) * 0.1)
			const rim = 0.015 + clamp((strands[inside]! - 0.02) * 10) * 0.055
			const lit = 0.01 + shine + blotch(x, y) * 0.035 + edge * rim
			const cover = hair[i]! + (faded[i]! - hair[i]!) * clamp(side[i]! * 2.4)
			const v = skin + (lit - skin) * cover
			// He dissolves at the foot of the picture instead of ending in a straight cut.
			const foot = 1 - ease((i / lum.length - 0.86) / 0.14)
			d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v * person[i]! * foot * 255
		}
		c.putImageData(data, 0, 0)
		portrait = canvas
		portraitWaiters.forEach((fn) => fn())
		portraitWaiters.clear()
	}
	img.src = '/img/jin-portrait-square-800.jpg'
}

/** What pops out of the Student Learning Space book: three pieces a page, centred on 0,0. */
const LESSONS: ((c: Ctx) => void)[][] = [
	// Science: a planet, a flask, a leaf.
	[
		(c) => {
			disc(c, 0, 0, 11.5, 1)
			for (const [w, v] of [[7.4, 0], [3.6, 1]] as const) {
				c.strokeStyle = grey(v)
				c.lineWidth = w
				c.beginPath()
				c.ellipse(0, 0, 17, 4, -0.4, -0.35, Math.PI + 0.35)
				c.stroke()
			}
		},
		(c) => {
			box(c, -8, -18, 16, 5, 1.5, 1)
			c.fillStyle = grey(1)
			c.beginPath()
			c.moveTo(-4.5, -14); c.lineTo(4.5, -14); c.lineTo(4.5, -5); c.lineTo(16, 15)
			c.lineTo(-16, 15); c.lineTo(-4.5, -5)
			c.fill()
		},
		(c) => {
			c.fillStyle = grey(1)
			c.beginPath()
			c.moveTo(-11, 12)
			c.quadraticCurveTo(-17, -12, 13, -14)
			c.quadraticCurveTo(15, 14, -11, 12)
			c.fill()
			line(c, [[-13, 14], [4, -5]], 2.8, 0)
		},
	],
	// Something to watch, among the building blocks of a lesson.
	[
		(c) => box(c, -11.5, -11.5, 23, 23, 2, 1),
		(c) => {
			c.fillStyle = grey(1)
			c.beginPath()
			c.moveTo(-11, -17); c.lineTo(15, 0); c.lineTo(-11, 17)
			c.fill()
		},
		(c) => disc(c, 0, 0, 12.5, 1),
	],
	// Words and sums.
	[
		(c) => {
			line(c, [[-9, 11], [0, -11], [9, 11]], 6, 1)
			line(c, [[-5, 4.5], [5, 4.5]], 4.5, 1)
		},
		(c) => {
			box(c, -16.5, -17, 33, 25, 6, 1)
			c.fillStyle = grey(1)
			c.beginPath()
			c.moveTo(-11, 5); c.lineTo(3, 5); c.lineTo(-11, 17)
			c.fill()
			for (const x of [-8.5, 0, 8.5]) disc(c, x, -4.5, 2.8, 0)
		},
		(c) => {
			box(c, -12, -3, 24, 6, 1, 1)
			disc(c, 0, -10, 4, 1)
			disc(c, 0, 10, 4, 1)
		},
	],
]

/**
 * One loop of talk: how loud each phrase peaks. Each turn is about four seconds and ends
 * in its own kind of pause, from a full stop to barely a breath.
 */
const PHRASES = [
	// Excited, then a long silence.
	...[0.15, 0.7, 1, 0.8, 1, 0.45, 0.95, 1, 0.85, 0.9, 0, 0],
	// Building to a point, then hardly a pause.
	...[0.3, 0.4, 0.6, 0.4, 0.7, 0.9, 1, 0.6, 0.25],
	// Chatting, then trailing off.
	...[0.5, 0.8, 0.35, 0.9, 0.7, 0.8, 0.55, 0.45, 0.1],
	// Murmuring, then a short stop where the loop turns.
	...[0.3, 0.45, 0.25, 0.5, 0.42, 0.22, 0.35, 0],
]
/** Seconds between phrases. Each lasts twice this, so it fades into the next. */
const BEAT = 0.5
const TALK = PHRASES.length * BEAT

/** How loud the speaker is, 0–1: turns of talk, some hushed and some loud, with uneven pauses between. */
export function speechLevel(t: number): number {
	const at = t % TALK
	return clamp(
		PHRASES.reduce((sum, peak, i) => {
			const k = (at / BEAT - i) / 2
			return k > 0 && k < 1 ? sum + peak * Math.sin(k * Math.PI) ** 2 : sum
		}, 0),
	)
}

const arts: Record<string, Art> = {
	jin(c) {
		loadPortrait()
		if (portrait) c.drawImage(portrait, 0, 0, 100, 100)
	},

	// A car pulls in, idling.
	'jt-concierge'(c, t) {
		const y = Math.sin(t * 9) * 0.35
		line(c, [[4, 78], [96, 78]], 1.6, 0.5)
		for (let i = 0; i < 4; i++) {
			const x = 100 - ((t * 26 + i * 30) % 120)
			line(c, [[x, 86], [x + 12, 86]], 1.6, 0.45)
		}
		c.save()
		c.translate(0, y)
		c.fillStyle = grey(0.95)
		c.beginPath()
		c.moveTo(6, 68)
		c.quadraticCurveTo(5, 53, 20, 51)
		c.lineTo(32, 36)
		c.quadraticCurveTo(35, 33, 41, 33)
		c.lineTo(60, 33)
		c.quadraticCurveTo(66, 33, 70, 38)
		c.lineTo(79, 50)
		c.quadraticCurveTo(95, 52, 95, 62)
		c.lineTo(95, 70)
		c.lineTo(6, 70)
		c.fill()
		c.fillStyle = grey(0.12)
		c.beginPath()
		c.moveTo(29, 50); c.lineTo(38, 38.5); c.lineTo(50, 38.5); c.lineTo(50, 50)
		c.moveTo(54, 50); c.lineTo(54, 38.5); c.lineTo(62, 38.5); c.lineTo(71, 50)
		c.fill()
		c.restore()
		for (const x of [27, 75]) {
			disc(c, x, 70, 11.5, 0)
			ring(c, x, 70, 7.6, 3.4, 1)
			for (let i = 0; i < 3; i++) {
				const a = t * 4 + (i * TAU) / 3
				line(c, [[x, 70], [x + Math.cos(a) * 6, 70 + Math.sin(a) * 6]], 1.4, 0.8)
			}
		}
	},

	// Five role cards; one of them turns out to be a spy.
	'the-resistance'(c, t) {
		const flip = Math.cos(ease(breathe(t, 5) * 1.6 - 0.3) * Math.PI)
		for (let i = 0; i < 5; i++) {
			c.save()
			c.translate(50, 108)
			c.rotate((i - 2) * 0.27)
			c.translate(0, -62 - (i === 3 ? 6 : 0))
			if (i === 3) c.scale(Math.max(0.05, Math.abs(flip)), 1)
			box(c, -13.5, -19, 27, 38, 3, 0)
			const spy = i === 3 && flip < 0
			box(c, -12, -17.5, 24, 35, 2.5, spy ? 1 : 0.32)
			if (spy) {
				c.fillStyle = grey(0)
				c.beginPath()
				c.ellipse(0, -2, 9, 5, 0, 0, TAU)
				c.fill()
				disc(c, 0, -2, 3, 1)
			} else {
				line(c, [[-6, 2], [0, -8], [6, 2]], 2.4, 0.95)
				line(c, [[-6, 9], [0, -1], [6, 9]], 2.4, 0.95)
			}
			c.restore()
		}
	},

	// A clock that is also a cow.
	timemoo(c, t) {
		const ear = Math.sin(t * 2.2) * 2
		for (const s of [-1, 1]) {
			c.save()
			c.translate(50, 48)
			c.scale(s, 1)
			line(c, [[20, -27], [29, -34], [28, -43]], 6, 0.9)
			c.fillStyle = grey(0.7)
			c.beginPath()
			c.ellipse(41, -13 + ear, 11, 6, 0.35, 0, TAU)
			c.fill()
			c.restore()
		}
		disc(c, 50, 50, 34, 1)
		disc(c, 50, 50, 29, 0.06)
		disc(c, 37, 36, 8, 0.4)
		disc(c, 66, 59, 9, 0.4)
		for (let i = 0; i < 12; i++) {
			const a = (i / 12) * TAU
			disc(c, 50 + Math.cos(a) * 24.5, 50 + Math.sin(a) * 24.5, i % 3 ? 1.2 : 2.4, 1)
		}
		const m = t * 1.3
		line(c, [[50, 50], [50 + Math.sin(m) * 21, 50 - Math.cos(m) * 21]], 3.4, 1)
		line(c, [[50, 50], [50 + Math.sin(m / 12 + 1) * 13, 50 - Math.cos(m / 12 + 1) * 13]], 4.6, 1)
		c.fillStyle = grey(1)
		c.beginPath()
		c.ellipse(50, 85, 17, 9, 0, 0, TAU)
		c.fill()
		disc(c, 44, 85, 2.4, 0)
		disc(c, 56, 85, 2.4, 0)
	},

	// People matched to places in a schedule.
	relatus(c, t) {
		for (let r = 0; r < 4; r++) {
			const y = 16 + r * 19
			disc(c, 14, y + 3, 3.6, 1)
			c.fillStyle = grey(1)
			c.beginPath()
			c.arc(14, y + 14, 6.4, Math.PI, 0)
			c.fill()
			for (let k = 0; k < 6; k++) box(c, 27 + k * 11, y, 9.4, 14, 1.5, 0.1)
			const at = [0, 2, 1, 3][r]! + ease(breathe(t + r * 0.9, 6)) * [2, -1, 3, -2][r]!
			box(c, 27 + at * 11, y, [31, 20, 20, 31][r]!, 14, 2, 0.95)
		}
	},

	// The lights come on by themselves, room by room.
	alastair(c, t) {
		c.fillStyle = grey(0.85)
		c.beginPath()
		c.moveTo(50, 8); c.lineTo(94, 44); c.lineTo(84, 44); c.lineTo(84, 90)
		c.lineTo(16, 90); c.lineTo(16, 44); c.lineTo(6, 44)
		c.fill()
		const rooms = [[24, 48, 22, 16], [54, 48, 22, 16], [24, 70, 22, 14], [54, 70, 22, 14], [42, 26, 16, 14]]
		rooms.forEach(([x, y, w, h], i) => {
			const on = ease(Math.sin(t * 0.9 - i * 1.25) * 2 + 0.6)
			box(c, x!, y!, w!, h!, 1, 0.03 + on * 0.97)
			box(c, x! + 1.6, y! + 1.6, w! - 3.2, h! - 3.2, 1, 0.02 + on * 0.98)
			c.strokeStyle = grey(0)
			c.lineWidth = 1.6
			c.strokeRect(x!, y!, w!, h!)
		})
	},

	// Rain, or no rain. Nothing to read.
	nearly(c, t) {
		disc(c, 68, 30, 13, 0.55)
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * TAU + t * 0.25
			line(c, [[68 + Math.cos(a) * 17, 30 + Math.sin(a) * 17], [68 + Math.cos(a) * 22, 30 + Math.sin(a) * 22]], 2.6, 0.55)
		}
		const x = Math.sin(t * 0.5) * 2
		for (const [cx, cy, r] of [[30, 48, 14], [48, 40, 19], [67, 49, 13]]) disc(c, cx! + x, cy!, r! + 2.5, 0)
		for (const [cx, cy, r] of [[30, 48, 14], [48, 40, 19], [67, 49, 13]]) disc(c, cx! + x, cy!, r!, 1)
		box(c, 28 + x, 46, 41, 16, 7, 1)
		for (let i = 0; i < 7; i++) {
			const f = (t * 0.75 + ((i * 0.618) % 1)) % 1
			const px = 26 + i * 8 - f * 5
			line(c, [[px, 67 + f * 25], [px - 1.6, 74 + f * 25]], 3, 1 - f * 0.75)
		}
	},

	// The mirror tells the real time.
	'smart-mirror'(c, t) {
		box(c, 20, 5, 60, 90, 5, 0.9)
		box(c, 24, 9, 52, 82, 3, 0.03)
		const now = new Date()
		const two = (n: number) => String(n).padStart(2, '0')
		c.fillStyle = grey(1)
		c.textAlign = 'center'
		c.font = '700 19px "Bricolage Grotesque", sans-serif'
		c.fillText(`${two(now.getHours())}:${two(now.getMinutes())}`, 50, 31)
		c.textAlign = 'left'
		const pts = Array.from({ length: 12 }, (_, i) => [30 + i * 3.6, 53 + Math.sin(i * 1.3 + t * 0.8) * 4 - i * 0.6])
		line(c, pts, 2, 0.95)
		for (let i = 0; i < 3; i++) box(c, 30, 67 + i * 7, [38, 30, 35][i]!, 2.8, 1.4, 0.6)
		const s = ((t * 0.22) % 1.6) * 130 - 40
		c.save()
		c.beginPath()
		c.rect(24, 9, 52, 82)
		c.clip()
		line(c, [[s, 100], [s + 40, 0]], 7, 0.16)
		c.restore()
	},

	// Prices on top of the chatter underneath.
	coingossip(c, t) {
		for (let i = 0; i < 9; i++) {
			const x = 11 + i * 9.7
			const mid = 44 - i * 2 + Math.sin(i * 1.7 + t * 1.1) * 11
			const h = 8 + Math.abs(Math.sin(i * 2.3 + t * 0.7)) * 13
			line(c, [[x, mid - h], [x, mid + h]], 1.5, 0.75)
			box(c, x - 3.2, mid - h * 0.6, 6.4, h * 1.2, 1, i % 3 === 1 ? 0.42 : 1)
			const talk = 5 + breathe(t * 1.4 + i * 1.1, 3) * 17
			box(c, x - 3.2, 93 - talk, 6.4, talk, 1, 0.5)
		}
	},

	// A pop-up book: every turn of the page opens another lesson.
	'student-learning-space'(c, t) {
		const PAGE = 3.8
		const n = Math.floor(t / PAGE)
		const at = t - n * PAGE
		LESSONS[n % LESSONS.length]!.forEach((piece, i) => {
			// Up one after another, then back in before the page turns. The first set is already on its way.
			const up = ease((at + (n ? 0 : 0.45) - i * 0.22) * 2) * (1 - ease((at - 2.65 - i * 0.08) * 2.8))
			if (up <= 0) return
			c.save()
			c.beginPath()
			c.rect(0, 0, 100, 63)
			c.clip()
			c.translate([18, 50, 82][i]!, 82 - up * [54, 60, 54][i]! + Math.sin(t * 1.7 + i * 2) * 1.2)
			c.rotate([-0.12, 0, 0.1][i]! + Math.sin(t * 1.3 + i) * 0.04)
			piece(c)
			c.restore()
		})

		/** One page. `d` runs from 1 on the right to -1 on the left; `lift` raises its outer edge. */
		const page = (d: number, lift: number, grow: number, v: number) => {
			const side = d < 0 ? -1 : 1
			const inner = 50 + (2 - grow) * side
			const outer = 52 * side + 47 * d - 50 * side + 50 + grow * side
			const mid = inner + (outer - inner) * 0.4
			c.fillStyle = grey(v)
			c.beginPath()
			c.moveTo(inner, 61 - grow)
			c.quadraticCurveTo(mid, 49 - lift * 0.6 - grow, outer, 55 - lift - grow)
			c.lineTo(outer, 88 - lift + grow)
			c.quadraticCurveTo(mid, 82 - lift * 0.6 + grow, inner, 94 + grow)
			c.fill()
		}
		for (const side of [-1, 1]) page(side, 0, 3, 0)
		for (const side of [-1, 1]) page(side, 0, 0, 1)
		const turn = ease((at - 2.95) / 0.85)
		if (turn > 0 && turn < 1) {
			const d = Math.cos(turn * Math.PI)
			const lift = Math.sin(turn * Math.PI) * 24
			page(d, lift, 3, 0)
			page(d, lift, 0, 1)
		}
	},

	// Hands on the wheel.
	'bmw-vantage'(c, t) {
		c.save()
		c.translate(50, 50)
		c.rotate(Math.sin(t * 0.9) * 0.55)
		ring(c, 0, 0, 36, 9, 1)
		c.fillStyle = grey(0.7)
		c.beginPath()
		c.moveTo(-34, -5); c.lineTo(34, -5); c.lineTo(34, 5); c.lineTo(9, 14); c.lineTo(6, 34)
		c.lineTo(-6, 34); c.lineTo(-9, 14); c.lineTo(-34, 5)
		c.fill()
		disc(c, 0, 2, 13, 1)
		disc(c, 0, 2, 9, 0.12)
		line(c, [[0, -39.5], [0, -32.5]], 5, 0)
		c.restore()
	},

	// A hot bowl, close by.
	faveats(c, t) {
		for (let i = 0; i < 3; i++) {
			const pts = Array.from({ length: 12 }, (_, k) => [
				36 + i * 14 + Math.sin(k * 0.62 - t * 2.4 + i) * 3.2,
				43 - k * 2.9,
			])
			line(c, pts, 3.4, 0.45 + 0.25 * Math.sin(t + i))
		}
		line(c, [[60, 46], [94, 21]], 2.8, 0.9)
		line(c, [[66, 48], [97, 29]], 2.8, 0.9)
		c.fillStyle = grey(1)
		c.beginPath()
		c.moveTo(10, 50); c.lineTo(90, 50)
		c.bezierCurveTo(88, 72, 73, 85, 50, 85)
		c.bezierCurveTo(27, 85, 12, 72, 10, 50)
		c.fill()
		box(c, 36, 84, 28, 6, 1.5, 1)
		line(c, [[20, 59], [80, 59]], 2.2, 0.05)
	},

	// A chat that locks: a speech bubble for the padlock's body.
	promptpal(c, t) {
		// Now and then the loop lifts out on one side, then clicks shut.
		const at = t % 7
		const lift = 9 * (at < 5.6 ? ease((at - 4.2) * 2.2) : 1 - clamp((at - 5.6) * 9))
		c.strokeStyle = grey(0.8)
		c.lineWidth = 8.5
		c.lineCap = 'butt'
		c.beginPath()
		c.moveTo(33, 60)
		c.lineTo(33, 33 - lift)
		c.arc(50, 33 - lift, 17, Math.PI, 0)
		c.lineTo(67, 47 - lift)
		c.stroke()
		box(c, 11, 42, 78, 39, 10, 1)
		c.fillStyle = grey(1)
		c.beginPath()
		c.moveTo(22, 77)
		c.lineTo(44, 77)
		c.lineTo(20, 97)
		c.fill()
		// Someone is typing.
		for (let i = 0; i < 3; i++) {
			const up = Math.max(0, Math.sin(t * 4.2 - i * 0.9))
			disc(c, 32 + i * 18, 62.5 - up * 3, 5 + up * 1.2, 0)
		}
	},

	// One requirement fans out into scenarios. Each one runs, and one breaks.
	testforge(c, t, coarse) {
		const ends = coarse ? [16, 50, 84] : [14, 38, 62, 86]
		const [edge, x, r, weight] = coarse ? [36, 84, 13, 6.5] : [32, 87, 10, 4.4]
		const broken = coarse ? 1 : 2
		const at = (t * 1.15) % (ends.length + 2.2)
		ends.forEach((y, i) => {
			const route = Array.from({ length: 25 }, (_, j) => {
				const k = j / 24
				return [edge + (x - r - edge) * k, 50 + (y - 50) * ease(k)]
			})
			line(c, route, coarse ? 4 : 2.4, 0.22)
			pen(c, route, ease(at - i), weight, 0.95)
			disc(c, x, y, r, 0.3)
			disc(c, x, y, r - 2.2, 0)

			const k = ease((at - i - 0.9) * 5)
			if (!k) return
			const z = r * k * (1 + 0.25 * Math.sin(k * Math.PI))
			if (i === broken) {
				const d = z * 0.62
				disc(c, x, y, z, 0)
				line(c, [[x - d, y - d], [x + d, y + d]], coarse ? 6 : 4.4, 1)
				line(c, [[x + d, y - d], [x - d, y + d]], coarse ? 6 : 4.4, 1)
			} else {
				const d = z * 0.5
				disc(c, x, y, z, 1)
				line(c, [[x - d, y + d * 0.1], [x - d * 0.25, y + d * 0.8], [x + d, y - d * 0.75]], coarse ? 4.6 : 3.4, 0)
			}
		})
		box(c, 3, coarse ? 26 : 28, edge - 1, coarse ? 48 : 44, 3, 1)
		for (let i = 0; i < (coarse ? 3 : 4); i++) {
			const y = 37 + i * (coarse ? 13 : 8.7)
			line(c, [[9, y], [[27, 22, 26, 18][i]!, y]], coarse ? 5 : 3, 0)
		}
	},

	// Looking through every document at once.
	pete(c, t) {
		const mx = 54 + Math.cos(t * 0.9) * 17
		const my = 46 + Math.sin(t * 1.35) * 15
		const pages = (v: number) => {
			for (let i = 0; i < 11; i++) {
				for (let k = 0; k < 3; k++) {
					const w = 10 + ((i * 7 + k * 11) % 16)
					box(c, 8 + k * 30, 9 + i * 8, w, 3.6, 1.8, v)
				}
			}
		}
		pages(0.3)
		line(c, [[mx + 14, my + 14], [mx + 29, my + 29]], 8, 1)
		disc(c, mx, my, 21, 1)
		disc(c, mx, my, 16.5, 0)
		c.save()
		c.beginPath()
		c.arc(mx, my, 16.5, 0, TAU)
		c.clip()
		c.translate(mx, my)
		c.scale(1.7, 1.7)
		c.translate(-mx, -my)
		pages(1)
		c.restore()
	},

	// A second climb, mid-career.
	'training-allowance-system'(c, t) {
		const step = (i: number) => 84 - i * 10
		for (let i = 0; i < 5; i++) box(c, 8 + i * 17, step(i), 16, 94 - step(i), 1, 0.38 + i * 0.14)
		const f = (t * 0.7) % 5
		const i = Math.floor(f)
		const k = ease((f - i) * 1.5)
		const at = i + (Math.min(4, i + 1) - i) * k
		const x = 16 + at * 17
		const y = step(at) - Math.sin(k * Math.PI) * 7
		disc(c, x, y - 25, 5.4, 1)
		box(c, x - 5, y - 18, 10, 11, 3, 1)
		box(c, x - 4.4, y - 9, 3.6, 8, 1, 1)
		box(c, x + 0.8, y - 9, 3.6, 8, 1, 1)
	},

	// The Singapore Flyer, always turning.
	'now-in-singapore'(c, t) {
		line(c, [[50, 46], [30, 94]], 4, 0.65)
		line(c, [[50, 46], [70, 94]], 4, 0.65)
		line(c, [[20, 94], [80, 94]], 4, 0.65)
		ring(c, 50, 46, 34, 3, 1)
		ring(c, 50, 46, 27, 1.2, 0.6)
		for (let i = 0; i < 12; i++) {
			const a = t * 0.32 + (i / 12) * TAU
			const [x, y] = [50 + Math.cos(a) * 34, 46 + Math.sin(a) * 34]
			line(c, [[50, 46], [x, y]], 1, 0.5)
			box(c, x - 5, y - 1.5, 10, 9, 3, 0)
			box(c, x - 4, y - 0.5, 8, 7, 2.5, 0.55 + 0.45 * Math.sin(t * 2 + i * 2.1) ** 2)
		}
		disc(c, 50, 46, 5, 1)
	},

	// The line fills in as you sing it.
	'pinyin-k'(c, t) {
		c.textAlign = 'center'
		const k = ease(((t * 0.36) % 1.3) - 0.05)
		const glyphs = (v: number) => {
			c.fillStyle = grey(v)
			c.font = `600 17px "Hanken Grotesk", sans-serif`
			c.fillText('chàng', 50, 20)
			c.font = `700 68px ${CJK}`
			c.fillText('唱', 50, 84)
		}
		glyphs(0.24)
		c.save()
		c.beginPath()
		c.rect(0, 0, 14 + k * 74, 100)
		c.clip()
		glyphs(1)
		c.restore()
		c.textAlign = 'left'
	},

	// The press comes down; the page gets smaller.
	pixelpress(c, t) {
		const k = ease(breathe(t, 3.6) * 1.5 - 0.25)
		const top = 22 + k * 26
		const h = 78 - top
		box(c, 24, top, 52, h, 2, 0.5)
		for (let i = 0; i < 5; i++) box(c, 31, top + h * (0.13 + i * 0.165), [38, 30, 36, 24, 33][i]!, h * 0.07, 1, 0)
		box(c, 45, 0, 10, top - 8, 0, 0.7)
		box(c, 12, top - 11, 76, 10, 2, 1)
		box(c, 12, 79, 76, 10, 2, 1)
	},

	// Said quietly.
	shhsaid(c, t) {
		c.fillStyle = grey(0.95)
		c.beginPath()
		c.roundRect(7, 15, 86, 58, 15)
		// Wound the same way as the bubble, so the overlap stays filled.
		c.moveTo(24, 70); c.lineTo(45, 71); c.lineTo(20, 91)
		c.fill()
		const loud = 0.06 + 0.94 * speechLevel(t)
		for (let i = 0; i < 11; i++) {
			const env = Math.sin(((i + 0.8) / 11.6) * Math.PI)
			const h = 3 + env * 45 * loud * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.9 + t * 5)))
			box(c, 17.5 + i * 6.1, 44 - h / 2, 3.6, h, 1.8, 0)
		}
	},

	// 写, stroke by stroke, in the practice grid.
	xiexie(c, t) {
		c.strokeStyle = grey(0.36)
		c.lineWidth = 1.4
		c.strokeRect(3, 3, 94, 94)
		c.setLineDash([3.5, 3.5])
		line(c, [[50, 3], [50, 97]], 0.9, 0.24)
		line(c, [[3, 50], [97, 50]], 0.9, 0.24)
		line(c, [[3, 3], [97, 97]], 0.9, 0.18)
		line(c, [[97, 3], [3, 97]], 0.9, 0.18)
		c.setLineDash([])
		// Set so the last stroke has just landed at STILL_TIME.
		const at = (t * 1.35 + 1.8) % 8.5
		XIE.forEach((stroke, i) => pen(c, stroke, ease(at - i), 7.6, 1))
	},

	// Two jobs, and the skills they share.
	'skills-framework-explorer'(c, t) {
		const [ax, bx] = [28, 72]
		for (let i = 0; i < 12; i++) {
			const shared = i % 4 === 0
			const left = i % 2 === 1
			const a = (i / 12) * TAU + Math.sin(t * 0.4 + i) * 0.14
			const x = shared ? 50 : (left ? ax : bx) + Math.cos(a) * 22
			const y = shared ? 24 + (i / 4) * 26 + Math.sin(t + i) * 2 : 50 + Math.sin(a) * 34
			if (shared || left) line(c, [[ax, 50], [x, y]], 1.4, shared ? 0.8 : 0.4)
			if (shared || !left) line(c, [[bx, 50], [x, y]], 1.4, shared ? 0.8 : 0.4)
			disc(c, x, y, shared ? 6.5 : 4, shared ? 1 : 0.65)
		}
		disc(c, ax, 50, 11, 1)
		disc(c, bx, 50, 11, 1)
		ring(c, ax, 50, 14 + breathe(t, 3) * 2, 1.4, 0.5)
		ring(c, bx, 50, 14 + breathe(t + 1.5, 3) * 2, 1.4, 0.5)
	},

	// Three good things, one flower.
	gladden(c, t) {
		const sway = Math.sin(t * 1.1) * 3
		const [hx, hy] = [50 + sway, 32]
		c.strokeStyle = grey(0.85)
		c.lineWidth = 3.4
		c.lineCap = 'round'
		c.beginPath()
		c.moveTo(50, 96)
		c.quadraticCurveTo(48, 66, hx, hy)
		c.stroke()
		for (const [y, s] of [[80, -1], [70, 1], [58, -1]] as const) {
			c.save()
			c.translate(49.5, y)
			c.rotate(s * (0.95 + Math.sin(t * 1.1 + y) * 0.07))
			c.fillStyle = grey(0.72)
			c.beginPath()
			c.ellipse(0, -11, 5, 11, 0, 0, TAU)
			c.fill()
			c.restore()
		}
		for (let i = 0; i < 8; i++) {
			c.save()
			c.translate(hx, hy)
			c.rotate((i / 8) * TAU + sway * 0.03)
			c.fillStyle = grey(i % 2 ? 0.82 : 1)
			c.beginPath()
			c.ellipse(0, -16, 6, 11.5 + Math.sin(t * 1.4 + i) * 0.8, 0, 0, TAU)
			c.fill()
			c.restore()
		}
		disc(c, hx, hy, 8.6, 0)
		disc(c, hx, hy, 6.2, 0.9)
	},

	// A call going out.
	contact(c, t) {
		for (let i = 0; i < 5; i++) {
			const f = ((t * 0.22 + i / 5) % 1)
			ring(c, 50, 50, 6 + f * 44, 4.5 * (1 - f) + 0.6, (1 - f) ** 1.3)
		}
		disc(c, 50, 50, 6.5, 1)
	},

	static() {},
}

export const artIds = Object.keys(arts)

/** Paints one picture into a square canvas. `dots` is how many will cross it. */
export function paintArt(id: string, canvas: HTMLCanvasElement, time: number, dots = Infinity) {
	const c = canvas.getContext('2d')!
	const s = canvas.width / 100
	c.setTransform(1, 0, 0, 1, 0, 0)
	c.fillStyle = '#000'
	c.fillRect(0, 0, canvas.width, canvas.height)
	c.setTransform(s, 0, 0, s, 0, 0)
	arts[id]?.(c, time, dots < COARSE_DOTS)
}
