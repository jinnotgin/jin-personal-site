import { Halftone } from '@/lib/halftone'
import { paintKiteOnly, PHONE } from '@/lib/homeArt'
import { paintArt } from '@/lib/signalArt'
import { toRgb } from '@/lib/tuner'
import type { Tone } from '@/data/tones'

/** One WebGL context serves every small picture; browsers cap how many can exist. */
let shared: { halftone: Halftone; picture: HTMLCanvasElement } | null | undefined

function getShared() {
	if (shared === undefined) {
		const halftone = Halftone.create(document.createElement('canvas'))
		const picture = document.createElement('canvas')
		picture.width = picture.height = 220
		shared = halftone && { halftone, picture }
	}
	return shared
}

export interface StampOptions {
	art: string
	tone: Tone
	time: number
	signal: number
	/** Dots across the picture. */
	dots: number
	/** Share of the shorter side the picture fills. */
	scale: number
	/** Static thins out towards the words beside the picture, or below it on phones. */
	fade?: boolean
}

/** Makes the target match its size on the page. Null when there is nothing to draw on. */
function prepare(target: HTMLCanvasElement) {
	const s = getShared()
	const dpr = Math.min(window.devicePixelRatio || 1, 2)
	const width = Math.round(target.clientWidth * dpr)
	const height = Math.round(target.clientHeight * dpr)
	if (!s || !width || !height) return null
	if (target.width !== width || target.height !== height) {
		target.width = width
		target.height = height
	}
	return { ...s, dpr, width, height }
}

/** The quiet box starts at the picture's edge, and static fades on its way there. */
const besideWords = (height: number): [number, number, number, number] =>
	window.innerWidth <= PHONE ? [-9e3, height, 9e3, 9e3] : [-9e3, -9e3, 0, 9e3]

export function drawStamp(target: HTMLCanvasElement, o: StampOptions) {
	const s = prepare(target)
	if (!s) return
	const { dpr, width, height } = s
	const side = Math.min(width, height) * o.scale
	if (o.art === 'jin') paintKiteOnly(s.picture)
	else paintArt(o.art, s.picture, o.time, o.dots)
	s.halftone.draw(s.picture, {
		width,
		height,
		cell: Math.max(side / o.dots, 2.6 * dpr),
		rect: [(width - side) / 2, (height - side) / 2, side, side],
		bg: toRgb(o.tone.bg),
		ink: toRgb(o.tone.ink),
		signal: o.signal,
		time: o.time,
		field: 0.9,
		over: o.fade,
		quiet: o.fade ? besideWords(height) : undefined,
	})
	target.getContext('2d')?.drawImage(s.halftone.canvas, 0, 0)
}

/** Paints a picture laid out in page pixels, instead of one that sits in a square. */
export type Scene = (
	picture: HTMLCanvasElement,
	width: number,
	height: number,
	time: number,
) => void

export interface SceneOptions {
	scene: Scene
	/** The scene's own sheet, reused between frames. */
	picture: HTMLCanvasElement
	tone: Tone
	time: number
}

/** Half the page's resolution: still finer than the dots. */
const SCENE_DETAIL = 0.5

export function drawScene(target: HTMLCanvasElement, o: SceneOptions) {
	const s = prepare(target)
	if (!s) return
	const { dpr, width, height } = s
	const [w, h] = [target.clientWidth, target.clientHeight]
	const [sheetW, sheetH] = [Math.round(w * SCENE_DETAIL), Math.round(h * SCENE_DETAIL)]
	if (o.picture.width !== sheetW) o.picture.width = sheetW
	if (o.picture.height !== sheetH) o.picture.height = sheetH
	o.scene(o.picture, w, h, o.time)
	s.halftone.draw(o.picture, {
		width,
		height,
		cell: (w < PHONE ? 3.6 : Math.max(4.8, Math.min(7.2, w / 300))) * dpr,
		rect: [0, 0, width, height],
		bg: toRgb(o.tone.bg),
		ink: toRgb(o.tone.ink),
		signal: 1,
		time: o.time,
	})
	target.getContext('2d')?.drawImage(s.halftone.canvas, 0, 0)
}
