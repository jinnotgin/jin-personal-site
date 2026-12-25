/** A place on the picture, from 0,0 at its top left to 1,1 at its bottom right. */
export type Spot = readonly [x: number, y: number]

/** Seconds from one glimpse to the next. */
const LOOP = 5.2
/** How much of the photo a glimpse gives away. */
const GLIMPSE = 0.26
/** Seconds to spread over the whole picture when held, and to fade once let go. */
const SPREAD = 1.7
const FADE = 0.9
/** Seconds after letting go before the glimpses start again. */
const REST = 1.2

const ease = (from: number, to: number, v: number) => {
	const x = Math.max(0, Math.min(1, (v - from) / (to - from)))
	return x * x * (3 - 2 * x)
}

/** Anywhere but the very edge, and never close to the last one. */
function anotherSpot(last: Spot): Spot {
	for (;;) {
		const spot: Spot = [0.18 + Math.random() * 0.64, 0.18 + Math.random() * 0.64]
		if (Math.hypot(spot[0] - last[0], spot[1] - last[1]) > 0.28) return spot
	}
}

/**
 * When the photo shows through the signal portrait: in glimpses while it is left alone,
 * and in full while it is held.
 */
export class RevealLoop {
	/** 0 is all signal, 1 is all photo. */
	spread = 0
	/** Where the photo spreads from. */
	centre: Spot = anotherSpot([0.5, 0.5])
	private held = false
	private clock = 0
	private still: boolean

	/** `still` is for reduced motion: no glimpses, and no spreading. */
	constructor({ still = false } = {}) {
		this.still = still
	}

	press(at: Spot) {
		// Most of the photo is still there after a quick second press, so moving would jump.
		if (this.spread < 0.5) this.centre = at
		this.held = true
	}

	release() {
		if (!this.held) return
		this.held = false
		this.clock = -REST
	}

	step(dt: number) {
		if (this.still) {
			this.spread = this.held ? 1 : 0
			return
		}
		if (this.held) {
			this.spread = Math.min(1, this.spread + dt / SPREAD)
			return
		}
		const before = this.clock
		this.clock = before + dt > LOOP ? 0 : before + dt
		if (this.clock < 0) {
			this.spread = Math.max(0, this.spread - dt / FADE)
			return
		}
		if (before < 0 || this.clock < before) this.centre = anotherSpot(this.centre)
		this.spread = GLIMPSE * ease(0.6, 2.3, this.clock) * (1 - ease(2.7, 4.2, this.clock))
	}
}
