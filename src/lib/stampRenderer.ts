import { Halftone } from '@/lib/halftone'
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
}

export function drawStamp(target: HTMLCanvasElement, o: StampOptions) {
	const s = getShared()
	const dpr = Math.min(window.devicePixelRatio || 1, 2)
	const width = Math.round(target.clientWidth * dpr)
	const height = Math.round(target.clientHeight * dpr)
	if (!s || !width || !height) return
	if (target.width !== width || target.height !== height) {
		target.width = width
		target.height = height
	}
	const side = Math.min(width, height) * o.scale
	paintArt(o.art, s.picture, o.time, o.dots)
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
	})
	target.getContext('2d')?.drawImage(s.halftone.canvas, 0, 0)
}
