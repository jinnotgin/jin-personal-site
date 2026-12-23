import { appBySlug, type App } from '@/data/apps'
import { HOME_TONE, toneFor, type Tone } from '@/data/tones'
import type { ProjectStatus } from '@/data/types'
import { listProjects } from '@/lib/projectsIndex'

export interface Station {
	slug: string
	name: string
	/** First year, which places the station on the dial. */
	year: number
	/** The year as written, e.g. "2024–now". */
	period: string
	line: string
	tone: Tone
	status?: ProjectStatus
	app?: App
}

const firstYear = (year: string) => Number(year.match(/\d{4}/)?.[0] ?? 0)

/** Every project from oldest to newest, then Jin, at "now". */
export const stations: Station[] = [
	...listProjects()
		.map((p) => ({
			slug: p.slug,
			name: p.name,
			year: firstYear(p.year),
			period: p.year,
			line: p.intent,
			tone: toneFor(p.slug),
			status: p.status,
			app: appBySlug(p.slug),
		}))
		.sort((a, b) => a.year - b.year || Number(!!a.app) - Number(!!b.app)),
	{ slug: 'jin', name: 'Jin', year: 9999, period: 'Now', line: '', tone: HOME_TONE },
]

export const HOME_STATION = stations.length - 1

export const clampPosition = (pos: number) => Math.max(0, Math.min(HOME_STATION, pos))

export const nearestStation = (pos: number) => Math.round(clampPosition(pos))

const LOCKED = 0.1
const LOST = 0.46

/** 1 when a station is clear, 0 when there is only static. */
export function signalAt(pos: number): number {
	const off = Math.abs(pos - Math.round(pos))
	if (off <= LOCKED) return 1
	if (off >= LOST) return 0
	const x = (LOST - off) / (LOST - LOCKED)
	return x * x * (3 - 2 * x)
}

export type Rgb = [number, number, number]

export function toRgb(hex: string): Rgb {
	const n = parseInt(hex.slice(1), 16)
	return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export const toCss = (c: Rgb) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`

function luminance(hex: string): number {
	const [r, g, b] = toRgb(hex).map((v) =>
		v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
	) as Rgb
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
	const [x, y] = [luminance(a), luminance(b)]
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
