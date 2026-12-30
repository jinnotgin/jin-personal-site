<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import posthog from 'posthog-js'
import ProjectStrip from '@/components/ProjectStrip.vue'
import { useHeaderOver } from '@/composables/useHeaderOver'
import { HOME_TONE, PAPER_TONE } from '@/data/tones'
import { chromeOverride } from '@/lib/chrome'
import { Halftone } from '@/lib/halftone'
import { paintHome, PHONE } from '@/lib/homeArt'
import { paintArt, STILL_TIME } from '@/lib/signalArt'
import { trackAppOpened } from '@/lib/trackApp'
import { homeCalls, lastTuned } from '@/lib/lastTuned'
import {
	clampPosition,
	HOME_STATION,
	nearestStation,
	signalAt,
	stations,
	toCss,
	toRgb,
	type Rgb,
} from '@/lib/tuner'
import type { TunerSound } from '@/lib/tunerSound'

defineProps<{ focus?: string }>()

const station = ref(lastTuned.index ?? HOME_STATION)
const current = computed(() => stations[station.value]!)
const isHome = computed(() => station.value === HOME_STATION)
const scanning = ref(false)
const sounding = ref(false)
const peek = ref<number | null>(null)
/** The pointer or keyboard is on the project being shown, so a scan waits. */
const pointed = ref(false)
const focused = ref(false)
const held = computed(() => pointed.value || focused.value)
/** How far through its stay on this station a scan is, 0 to 1. */
const progress = ref(0)
/** Whether the dial has been used since arriving here. Opening on a project counts. */
const used = ref(!isHome.value)
const nudging = ref(false)
/** The year the strip is passing on its run back to now, or null when it is not on one. */
const passing = ref<string | null>(null)

const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const readout = ref<HTMLElement | null>(null)
const scale = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const strip = ref<InstanceType<typeof ProjectStrip> | null>(null)

const place = (i: number) => `${(i / HOME_STATION) * 100}%`
/** The first station of each year carries the label; a few are kept on small screens. */
const marks = stations.map((s, i) => ({
	...s,
	label: s.slug === 'jin' ? 'Now' : stations[i - 1]?.year === s.year ? '' : String(s.year),
	major:
		s.slug === 'jin' ||
		([2012, 2016, 2020, 2024].includes(s.year) && stations[i - 1]?.year !== s.year),
}))

/* ---- The set itself. Per-frame state stays out of Vue. ---- */

const picture = typeof document === 'undefined' ? null : document.createElement('canvas')
/** The kite at "Now" covers the whole receiver, so it has a sheet of its own. */
const homePicture = typeof document === 'undefined' ? null : document.createElement('canvas')
let halftone: Halftone | null = null
let sound: TunerSound | null = null
let position = station.value
let target = station.value
let needle = station.value
let warm = 0
let time = 0
/** The picture's own clock. It starts again at each station, once the static has cleared. */
let played = 0
let cleared = false
let last = 0
let raf = 0
let onScreen = true
let reduced = false
/** On phones a strip of pictures, newest first, takes the place of the dial. */
let phone: MediaQueryList | undefined
let bg: Rgb = toRgb(current.value.tone.bg)
let ink: Rgb = toRgb(current.value.tone.ink)
let quiet: [number, number, number, number] = [0, 0, 0, 0]
/** The top of the knob when it rests at "Now". */
let now = { x: 0, y: 0 }
const pointer = { x: 0, y: 0, strength: 0, wanted: 0 }
let textSignal = 0
let steady = false
/** How much the picture and the words slide: not at all in the nudge, which gives nothing away. */
let grip = 1
let scanTimer: ReturnType<typeof setInterval> | undefined
let nudgeTimer: ReturnType<typeof setTimeout> | undefined
const cleanups: (() => void)[] = []

/** How far the knob stands above the dial's line. */
const KNOB_ABOVE = 30

function measure() {
	const box = readout.value?.getBoundingClientRect()
	const origin = root.value?.getBoundingClientRect()
	const dial = scale.value?.getBoundingClientRect()
	if (!box || !origin || !dial) return
	now = { x: dial.right - origin.left, y: dial.top - origin.top - KNOB_ABOVE }
	// On phones the picture sits above the words, so everything from them down stays clear.
	if (origin.width < PHONE) {
		quiet = [0, box.top - origin.top, origin.width, origin.height]
		return
	}
	quiet = [
		box.left - origin.left - 24,
		box.top - origin.top,
		box.right - origin.left,
		box.bottom - origin.top,
	]
}

function pictureRect(w: number, stageHeight: number): [number, number, number, number] {
	if (w < PHONE) {
		const room = quiet[1]
		const side = Math.min(w * 0.82, room * 0.9)
		return [(w - side) / 2, (room - side) / 2, side, side]
	}
	const side = Math.min(w * 0.5, stageHeight * 0.82)
	return [w * 0.735 - side / 2, (stageHeight - side) / 2, side, side]
}

/** How far a finger moves to go one project along. */
const swipeLength = (width: number) => Math.min(width * 0.6, 420)

/**
 * On phones the picture and the words move with the finger while the signal breaks up. Halfway,
 * in the static, the next project takes over and comes in from the other side.
 */
const slideAt = (width: number) =>
	phone?.matches ? (position - Math.round(position)) * swipeLength(width) * grip : 0

/** Half the page's resolution: still finer than the dots. */
const HOME_DETAIL = 0.5

function paintKite(w: number, h: number) {
	if (!homePicture) return
	const [width, height] = [Math.round(w * HOME_DETAIL), Math.round(h * HOME_DETAIL)]
	// Setting a size clears the canvas and makes a new one, so only do it when it changes.
	if (homePicture.width !== width) homePicture.width = width
	if (homePicture.height !== height) homePicture.height = height
	paintHome(homePicture, {
		width: w,
		height: h,
		words: quiet[1],
		now,
		pull: needle - HOME_STATION,
	})
}

/** The header follows the dial frame by frame, and eases only as it leaves or returns. */
let headerOver = true
let easeUntil = 0
function wearDial() {
	chromeOverride.value = { bg: toCss(bg), ink: toCss(ink), ease: performance.now() < easeUntil }
}
useHeaderOver(root, (over, first) => {
	headerOver = over
	if (!over) chromeOverride.value = { ...PAPER_TONE, ease: !first }
	else if (!first) {
		easeUntil = performance.now() + 450
		wearDial()
	}
})

function render() {
	const el = root.value
	if (!el || !picture) return
	const w = el.clientWidth
	const h = el.clientHeight
	const signal = Math.min(signalAt(position), warm)
	const slide = slideAt(w)
	// The words follow the signal, except during the nudge, when they stay put.
	textSignal = steady ? 1 : Math.max(signal, reduced ? 0 : textSignal - 0.12)
	el.style.setProperty('--text-signal', textSignal.toFixed(3))
	el.style.setProperty('--slide', `${slide.toFixed(1)}px`)
	el.style.setProperty('--needle', `${((needle / HOME_STATION) * 100).toFixed(3)}%`)
	if (phone?.matches) strip.value?.follow(needle, run ? undefined : slide)
	el.style.setProperty('--bg', toCss(bg))
	el.style.setProperty('--ink', toCss(ink))
	if (headerOver && chromeOverride.value?.bg !== toCss(bg)) wearDial()
	sound?.update(station.value, signal)

	if (!halftone) return
	const dpr = Math.min(window.devicePixelRatio || 1, 2)
	const px = <T extends number[]>(v: T) => v.map((n) => n * dpr) as T
	const home = isHome.value
	const rect = home ? ([0, 0, w, h] as const) : pictureRect(w, stage.value?.clientHeight ?? h)
	if (home) paintKite(w, h)
	else paintArt(current.value.slug, picture, played)
	halftone.draw(home ? homePicture! : picture, {
		width: Math.round(w * dpr),
		height: Math.round(h * dpr),
		cell: (w < PHONE ? 3.6 : Math.max(4.8, Math.min(7.2, w / 300))) * dpr,
		rect: px([rect[0] + slide, rect[1], rect[2], rect[3]]),
		over: home,
		bg,
		ink,
		signal,
		time,
		base: 0.022,
		quiet: px(quiet),
		floor: (stage.value?.clientHeight ?? h) * dpr,
		pointer: { x: pointer.x * dpr, y: pointer.y * dpr, strength: pointer.strength },
	})
}

const approach = (from: number, to: number, rate: number, dt: number) =>
	from + (to - from) * (1 - Math.exp(-rate * dt))

function frame(now: number) {
	raf = 0
	const dt = Math.min(0.05, (now - last) / 1000)
	last = now
	time += dt
	if (!cleared) cleared = Math.min(signalAt(position), warm) > 0.6
	if (cleared) played += dt
	warm = Math.min(1, warm + dt / 1.3)
	// On phones the strip and the picture move as one, close behind the finger.
	const small = phone?.matches
	const together = pulling || swipe?.moved || tugging.value ? 24 : 6.5
	position = approach(position, target, small ? together : dragging ? 16 : 6.5, dt)
	if (Math.abs(position - target) < 0.004) position = target
	if (
		steady &&
		!nudging.value &&
		(position === HOME_STATION || nearestStation(position) !== HOME_STATION)
	)
		steady = false
	if (run) keepRunning(run, dt)
	grip = approach(grip, steady || run ? 0 : 1, 14, dt)
	// In the nudge the knob travels further than the picture, which only starts to break up.
	const slip = small ? SLIP_BACK : 0.85
	const needleTo = nudging.value ? HOME_STATION - slip : target + stretch
	if (!pulling && !run)
		needle = approach(needle, needleTo, small ? together : dragging ? 24 : 9, dt)
	if (Math.abs(needle - needleTo) < 0.001) needle = needleTo
	if (pulling || run || swipe?.moved || !atOldest()) movedAt = now
	pointer.strength = approach(pointer.strength, pointer.wanted, 6, dt)
	settle()
	// Colour follows slowly, so sweeping the dial never strobes the page.
	const tone = current.value.tone
	const [toBg, toInk] = [toRgb(tone.bg), toRgb(tone.ink)]
	bg = bg.map((v, i) => approach(v, toBg[i]!, 7, dt)) as Rgb
	ink = ink.map((v, i) => approach(v, toInk[i]!, 7, dt)) as Rgb
	render()
	wake()
}

function settle() {
	const now = nearestStation(position)
	if (now === station.value) return
	station.value = now
	played = 0
	cleared = false
	lastTuned.index = now
	void nextTick(measure)
}

function wake() {
	if (raf || reduced || !onScreen) return
	raf = requestAnimationFrame(frame)
}

/** Without motion: change station outright and draw one still. */
async function showStill() {
	position = needle = target
	movedAt = performance.now()
	warm = 1
	time = STILL_TIME
	settle()
	played = STILL_TIME
	bg = toRgb(current.value.tone.bg)
	ink = toRgb(current.value.tone.ink)
	await nextTick()
	measure()
	render()
}

type How = 'drag' | 'keys' | 'buttons' | 'swipe' | 'strip' | 'scan' | 'site_name' | 'restart'

/** One station along. The ends join up, so every step does something. */
function step(by: 1 | -1, how: How) {
	const to = nearestStation(target) + by
	tuneTo(to < 0 ? HOME_STATION : to > HOME_STATION ? 0 : to, how)
}

function tuneTo(index: number, how: How) {
	const to = nearestStation(index)
	endRun()
	used.value = true
	// From far away, arrive from the next station over instead of flashing through all of them.
	if (Math.abs(to - position) > 1.3) position = to - Math.sign(to - position) * 1.3
	target = to
	if (how !== 'scan') {
		stopScan()
		posthog.capture('project_browsed', {
			project_slug: stations[to]!.slug,
			project_name: stations[to]!.name,
			method: how,
		})
	}
	if (reduced) void showStill()
}

watch(homeCalls, () => {
	if (scanning.value || nearestStation(target) !== HOME_STATION) tuneTo(HOME_STATION, 'site_name')
})

/* ---- Dragging the dial ---- */

let dragging = false
/** A finger is down but may be about to scroll the page, so nothing has moved yet. */
let pressed: { x: number; from: number } | null = null

/** How much further than its station the knob is drawn, in stations, while pulled past an end. */
let stretch = 0

/** How hard the knob is being pulled past an end: -1 to 1, and 0 anywhere on the scale. */
function pullAt(clientX: number) {
	const box = scale.value!.getBoundingClientRect()
	const past = clientX - Math.max(box.left, Math.min(box.left + box.width, clientX))
	// Half the knob is already past the end, so taking hold of it is not a pull.
	return Math.sign(past) * (1 - Math.exp(-Math.max(0, Math.abs(past) - 14) / 40))
}

function stationAt(clientX: number) {
	const box = scale.value!.getBoundingClientRect()
	return clampPosition(((clientX - box.left) / box.width) * HOME_STATION)
}

function onDialDown(e: PointerEvent) {
	if (e.button) return
	pressed = { x: e.clientX, from: nearestStation(target) }
	if (e.pointerType !== 'mouse') return
	startDrag(e)
	onDialMove(e)
}

function startDrag(e: PointerEvent) {
	dragging = true
	stopScan()
	;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

/** Stations pull the needle in, so it is easy to stop on one. */
function pullTowards(at: number) {
	const near = Math.round(at)
	target = near + Math.sign(at - near) * Math.min(0.5, Math.abs(at - near) ** 1.6 * 1.52)
	if (Math.abs(target - position) > 3) position = target - Math.sign(target - position) * 1.3
}

function onDialMove(e: PointerEvent) {
	if (pressed && !dragging && Math.abs(e.clientX - pressed.x) > 6) startDrag(e)
	const at = stationAt(e.clientX)
	peek.value = e.pointerType === 'mouse' || dragging ? nearestStation(at) : null
	if (!dragging) return
	pullTowards(at)
	// Past an end the knob gives a little and the picture breaks up, then both spring back.
	const pull = reduced ? 0 : pullAt(e.clientX)
	const width = scale.value!.getBoundingClientRect().width
	target += pull * 0.38
	stretch = pull * ((Math.max(10, Math.min(24, width * 0.016)) / width) * HOME_STATION - 0.38)
	if (reduced && nearestStation(at) !== station.value) {
		target = nearestStation(at)
		void showStill()
	}
}

function onDialUp(e: PointerEvent) {
	if (!pressed) return
	const { from } = pressed
	letGo()
	if (e.pointerType !== 'mouse') peek.value = null
	const to = nearestStation(stationAt(e.clientX))
	// Let go where it was picked up: nothing was chosen, so the invitation stays.
	if (to === from) return backTo(from)
	tuneTo(to, 'drag')
}

/** The browser took the touch to scroll the page: go back to where the dial was. */
function onDialCancel() {
	if (dragging && pressed) backTo(pressed.from)
	letGo()
	peek.value = null
}

function letGo() {
	pressed = null
	dragging = false
	stretch = 0
}

function backTo(index: number) {
	target = index
	if (reduced) void showStill()
}

function onKey(e: KeyboardEvent) {
	const steps: Record<string, number> = {
		ArrowLeft: -1,
		ArrowDown: -1,
		ArrowRight: 1,
		ArrowUp: 1,
		PageDown: -5,
		PageUp: 5,
		Home: -999,
		End: 999,
	}
	const by = steps[e.key]
	if (!by) return
	e.preventDefault()
	tuneTo(nearestStation(target) + by, 'keys')
}

/* ---- The picture strip, on phones ---- */

/** Where the dial was when the strip was taken hold of, or null while it is left alone. */
let pulledFrom: number | null = null
let pulling = false

function onStripPull(at: number) {
	if (!pulling) {
		pulledFrom = nearestStation(target)
		pulling = true
		steady = false
		endNudge()
		stopScan()
	}
	needle = give(at)
	if (!reduced) {
		target = needle
		if (Math.abs(target - position) > 3) position = target - Math.sign(target - position) * 1.3
		return
	}
	if (nearestStation(at) === station.value) return
	target = nearestStation(at)
	void showStill()
}

function onStripSettle() {
	if (!pulling) return
	const to = nearestStation(needle)
	pulling = false
	movedAt = performance.now()
	if (to === pulledFrom) backTo(to)
	else tuneTo(to, 'strip')
}

function onStripPick(index: number) {
	pulling = false
	if (index !== nearestStation(target) || target !== nearestStation(target)) tuneTo(index, 'strip')
}

/* ---- Starting again: the strip runs back to now, with static above it and the years going by ---- */

const RUN = 1.7
/** After a pull it springs off at full speed instead of gathering it, so it takes less time. */
const SPRING = 1.4
/** How much of the way the strip has gone when "Now" starts to come in. */
const ARRIVE = 0.968
/** Far enough off a station for there to be only static. */
const OFF = 0.46

interface Run {
	from: number
	spent: number
	sprung: boolean
}
let run: Run | null = null

function onRestart() {
	pulling = false
	swipe = null
	const at = position
	const sprung = at < 0
	// Past the end the strip moves less than the needle, so start from where it is seen to be.
	const from = sprung
		? (strip.value?.inStations(slideAt(root.value!.clientWidth)) ?? needle)
		: needle
	tuneTo(HOME_STATION, 'restart')
	if (reduced) return
	// Stay on this project, lost in static, until the end of the run.
	position = at
	// Already pulled past the end, carry on that way, so the picture does not come back first.
	target = nearestStation(at) + (sprung ? -OFF : OFF)
	run = { from, spent: 0, sprung }
	passing.value = String(current.value.year)
}

function keepRunning(r: Run, dt: number) {
	r.spent += dt / (r.sprung ? SPRING : RUN)
	const t = Math.min(1, r.spent)
	const eased = r.sprung ? 1 - (1 - t) ** 3 : t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
	needle = r.from + (HOME_STATION - r.from) * eased
	const { slug, year } = stations[nearestStation(needle)]!
	passing.value = slug === 'jin' ? 'Now' : String(year)
	if (eased >= ARRIVE && target !== HOME_STATION) arrive()
	if (t === 1) endRun()
}

function arrive() {
	position = HOME_STATION - OFF
	target = HOME_STATION
}

/** Cut short, a run still ends at now. */
function endRun() {
	if (!run) return
	run = null
	passing.value = null
	if (target !== HOME_STATION) arrive()
}

/* ---- Pulling past the oldest project, which starts again ---- */

/** How far to pull, in pixels. */
const TUG = 90
/** How long the strip must have been still first, so that arriving at the end never counts. */
const STILL_FOR = 250

const tug = ref(0)
const tugging = ref(false)
/** When the strip was last on its way somewhere, or away from the oldest project. */
let movedAt = 0

const atOldest = () =>
	target === 0 && Math.abs(position) < 0.02 && Math.abs(needle) < 0.02 && station.value === 0

const canTug = () =>
	!!phone?.matches && !run && !pulling && atOldest() && performance.now() - movedAt >= STILL_FOR

function onTug(by: number) {
	if (!tugging.value) {
		tugging.value = true
		steady = false
		stopScan()
	}
	tug.value = Math.max(0, Math.min(1, by / TUG))
	target = give(-by / swipeLength(root.value!.clientWidth || TUG))
}

function onUntug(letGo: boolean) {
	const all = tug.value === 1
	tugging.value = false
	tug.value = 0
	movedAt = performance.now()
	if (letGo && all) onRestart()
	else backTo(0)
}

/* ---- Swiping the picture ---- */

/** The strip has two ends, so past them it gives a little, and springs back when let go. */
function give(at: number) {
	const past = at - clampPosition(at)
	return clampPosition(at) + Math.sign(past) * 0.28 * (1 - Math.exp(-Math.abs(past) * 2.5))
}

/** Which way through time a swipe to the right goes. The strip runs the other way to the dial. */
const swipeWay = () => (phone?.matches ? 1 : -1)

let swipe: { x: number; id: number; from: number; moved: boolean; tugs: boolean } | null = null

function onStageDown(e: PointerEvent) {
	if (e.button || (e.target as HTMLElement).closest('a, button')) return
	swipe = {
		x: e.clientX,
		id: e.pointerId,
		from: nearestStation(target),
		moved: false,
		tugs: canTug(),
	}
}

function onStageMove(e: PointerEvent) {
	const box = root.value!.getBoundingClientRect()
	pointer.x = e.clientX - box.left
	pointer.y = e.clientY - box.top
	pointer.wanted = e.pointerType === 'mouse' ? 1 : 0
	if (!swipe || swipe.id !== e.pointerId) return
	const dx = e.clientX - swipe.x
	if (!swipe.moved && Math.abs(dx) < 10) return
	if (!swipe.moved) {
		swipe.moved = true
		steady = false
		stopScan()
		;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
	}
	if (swipe.tugs && (dx < 0 || tugging.value)) return onTug(-dx)
	const travel = (swipeWay() * dx) / swipeLength(box.width)
	const to = swipe.from + Math.max(-1, Math.min(1, travel))
	// On the dial there is only static past an end, until letting go lands on the other end.
	target = phone?.matches ? give(to) : Math.max(-0.46, Math.min(HOME_STATION + 0.46, to))
}

function onStageUp(e: PointerEvent) {
	if (!swipe) return
	const { moved, from, x } = swipe
	swipe = null
	if (!moved) return
	if (tugging.value) return onUntug(true)
	const dx = e.clientX - x
	if (Math.abs(dx) <= 45) return backTo(from)
	const way = (Math.sign(dx) * swipeWay()) as 1 | -1
	if (phone?.matches && clampPosition(from + way) === from) return backTo(from)
	target = from
	step(way, 'swipe')
}

function onStageLeave() {
	pointer.wanted = 0
}

function onStageCancel() {
	if (tugging.value) onUntug(false)
	else if (swipe?.moved) target = swipe.from
	swipe = null
}

/* ---- Scan and sound ---- */

const STAY = 5000
const TICK = 100

function stopScan() {
	scanning.value = false
	progress.value = 0
	clearInterval(scanTimer)
}

function scanOn() {
	progress.value = 0
	step(-1, 'scan')
}

function toggleScan() {
	if (scanning.value) return stopScan()
	posthog.capture('project_autoplay_started')
	scanning.value = true
	scanOn()
	scanTimer = setInterval(() => {
		if (!onScreen || held.value) return
		progress.value += TICK / STAY
		if (progress.value >= 0.999) scanOn()
	}, TICK)
}

/* ---- The nudge: until the dial is used, it keeps slipping a little, like a set losing its hold ---- */

const FIRST_WAIT = 2500
const WAIT = 4000
const SLIP = 1500
/** How far the picture slips, in stations. */
const SLIP_BACK = 0.25

function planNudge(wait: number) {
	clearTimeout(nudgeTimer)
	if (reduced || used.value) return
	nudgeTimer = setTimeout(() => {
		if (used.value) return
		// Not while the tab is hidden, or while a hand is already on the receiver.
		if (document.hidden || pressed || swipe || pulling || peek.value !== null)
			return planNudge(WAIT)
		nudging.value = steady = true
		target = HOME_STATION - SLIP_BACK
		nudgeTimer = setTimeout(() => {
			endNudge()
			planNudge(WAIT)
		}, SLIP)
	}, wait)
}

function endNudge() {
	clearTimeout(nudgeTimer)
	if (!nudging.value) return
	nudging.value = false
	target = HOME_STATION
}

/** Any input puts the dial back first, so it acts on where the dial really is. */
function onInput() {
	endRun()
	endNudge()
	planNudge(WAIT)
}

async function toggleSound() {
	sounding.value = !sounding.value
	if (!sounding.value) {
		sound?.close()
		sound = null
		return
	}
	const { TunerSound } = await import('@/lib/tunerSound')
	if (!sounding.value || sound) return
	sound = new TunerSound()
	sound.update(station.value, signalAt(position))
}

onMounted(() => {
	reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	phone = window.matchMedia(`(max-width: ${PHONE - 1}px)`)
	picture!.width = picture!.height = 480
	halftone = Halftone.create(canvas.value!)
	measure()

	const resize = new ResizeObserver(() => {
		measure()
		if (reduced) render()
	})
	resize.observe(root.value!)
	resize.observe(readout.value!)

	let inView = false
	const seen = new IntersectionObserver(
		([entry]) => {
			onScreen = entry!.isIntersecting
			last = performance.now()
			const mostly = onScreen && entry!.intersectionRatio >= 0.5
			if (mostly !== inView) {
				inView = mostly
				if (inView) planNudge(FIRST_WAIT)
				else endNudge()
			}
			if (!onScreen && sounding.value) void toggleSound()
			wake()
		},
		{ threshold: [0, 0.5] },
	)
	seen.observe(root.value!)
	cleanups.push(
		() => resize.disconnect(),
		() => seen.disconnect(),
	)

	if (reduced) void showStill()
	last = performance.now()
	wake()
})

onBeforeUnmount(() => {
	cancelAnimationFrame(raf)
	onScreen = false
	stopScan()
	clearTimeout(nudgeTimer)
	sound?.close()
	cleanups.forEach((fn) => fn())
	chromeOverride.value = null
})
</script>

<template>
	<section
		ref="root"
		class="receiver"
		:style="{ '--bg': HOME_TONE.bg, '--ink': HOME_TONE.ink }"
		aria-label="Tune through Jin’s projects"
		@pointerdown.capture="onInput"
		@keydown.capture="onInput"
	>
		<canvas ref="canvas" class="field" aria-hidden="true"></canvas>

		<div
			ref="stage"
			class="stage"
			@pointerdown="onStageDown"
			@pointermove="onStageMove"
			@pointerup="onStageUp"
			@pointercancel="onStageCancel"
			@pointerleave="onStageLeave"
		>
			<div
				ref="readout"
				class="readout"
				:class="{ 'is-home': isHome }"
				@mouseenter="pointed = true"
				@mouseleave="pointed = false"
				@focusin="focused = true"
				@focusout="focused = false"
			>
				<template v-if="isHome">
					<p class="hello">Hi, I’m Jin.</p>
					<h1 class="statement">I track early signals, then build to understand them.</h1>
					<p v-if="focus" class="line">Current focus: {{ focus }}</p>
				</template>
				<template v-else>
					<p class="hello">{{ current.period }}</p>
					<h1 class="statement" :class="{ 'is-long': current.name.length > 18 }">
						{{ current.name }}
					</h1>
					<p class="line">{{ current.line }}</p>
					<p class="ways">
						<a
							v-if="current.app"
							:href="current.app.url"
							target="_blank"
							rel="noopener"
							class="way way--main"
							@click="trackAppOpened(current.app, 'home')"
							>Open the app ↗</a
						>
						<RouterLink
							:to="`/projects/${current.slug}`"
							class="way"
							:class="{ 'way--main': !current.app }"
							>Why I built it</RouterLink
						>
					</p>
				</template>
			</div>
			<p v-if="passing" class="passing" aria-hidden="true">{{ passing }}</p>
		</div>

		<div class="deck">
			<div class="controls">
				<button type="button" class="scan" :style="{ '--progress': progress }" @click="toggleScan">
					<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
						<path :d="scanning ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 3.5v17L20.5 12z'" />
					</svg>
					<span class="scan-word">{{ scanning ? 'Pause' : 'Scan' }}</span>
				</button>
				<button type="button" class="step" aria-label="Older project" @click="step(-1, 'buttons')">
					←
				</button>
				<button type="button" class="step" aria-label="Newer project" @click="step(1, 'buttons')">
					→
				</button>
				<button
					type="button"
					class="sound"
					aria-label="Sound"
					:title="sounding ? 'Turn sound off' : 'Turn sound on'"
					:aria-pressed="sounding"
					@click="toggleSound"
				>
					<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
						<path d="M3 9h4l5-4.5v15L7 15H3z" fill="currentColor" />
						<path
							:d="
								sounding
									? 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6a8.4 8.4 0 0 1 0 12'
									: 'M16 9.5l5 5M21 9.5l-5 5'
							"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="square"
						/>
					</svg>
				</button>
			</div>

			<div
				class="dial"
				role="slider"
				tabindex="0"
				aria-label="Project dial"
				aria-valuemin="0"
				:aria-valuemax="HOME_STATION"
				:aria-valuenow="station"
				:aria-valuetext="isHome ? 'Now: Jin' : `${current.name}, ${current.period}`"
				@pointerdown="onDialDown"
				@pointermove="onDialMove"
				@pointerup="onDialUp"
				@pointercancel="onDialCancel"
				@pointerleave="peek = null"
				@keydown="onKey"
			>
				<div ref="scale" class="scale">
					<span
						v-for="(m, i) in marks"
						:key="m.slug"
						class="mark"
						:class="{ 'has-app': m.app, 'is-major': m.major, 'is-last': i === HOME_STATION }"
						:style="{ left: place(i) }"
					>
						<span v-if="m.label" class="year">{{ m.label }}</span>
					</span>
					<span
						v-if="peek !== null && peek !== station"
						class="peek"
						:class="{
							'to-left': peek > HOME_STATION * 0.75,
							'to-right': peek < HOME_STATION * 0.25,
						}"
						:style="{ left: place(peek) }"
						>{{ stations[peek]!.name }}</span
					>
					<span
						v-if="!used && peek === null"
						class="invite"
						:class="{ 'is-name': nudging }"
						aria-hidden="true"
						>{{ nudging ? stations[HOME_STATION - 1]!.name : '← Drag back through time' }}</span
					>
					<span class="needle" aria-hidden="true"></span>
				</div>
			</div>

			<ProjectStrip
				ref="strip"
				class="project-strip"
				:station="station"
				:tug="tug"
				:tugging="tugging"
				:running="passing !== null"
				:can-tug="canTug"
				@pick="onStripPick"
				@pull="onStripPull"
				@settle="onStripSettle"
				@restart="onRestart"
				@tug="onTug"
				@untug="onUntug"
				@keydown="onKey"
			/>
		</div>
	</section>
</template>

<style scoped>
.receiver {
	--text-signal: 1;
	--needle: 100%;
	--gutter: clamp(1.25rem, 4vw, 3.5rem);
	position: relative;
	display: flex;
	flex-direction: column;
	height: calc(100svh - var(--header-height));
	min-height: 35rem;
	max-height: 70rem;
	background: var(--bg);
	color: var(--ink);
	overflow: clip;
	user-select: none;
	-webkit-user-select: none;
}
.field {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}
.stage {
	position: relative;
	flex: 1;
	min-height: 0;
	display: flex;
	align-items: center;
	padding: 0 var(--gutter);
	touch-action: pan-y;
	cursor: grab;
}
.stage:active {
	cursor: grabbing;
}
.readout {
	width: min(47%, 44rem);
	opacity: calc(0.02 + var(--text-signal) * 0.98);
	transform: translateX(calc((1 - var(--text-signal)) * -1.2rem));
	cursor: auto;
}
.hello {
	font-size: var(--text-xl);
	font-weight: 600;
	line-height: 1.2;
}
.statement {
	margin: 0.6rem 0 0;
	font-size: clamp(3rem, 1rem + min(5.2vw, 9.2svh), 7.2rem);
	font-weight: 800;
	font-stretch: 75%;
	line-height: 0.9;
	letter-spacing: -0.025em;
	color: inherit;
	text-wrap: balance;
	overflow-wrap: break-word;
}
.statement.is-long {
	font-size: clamp(2.4rem, 1rem + min(4vw, 7svh), 5.4rem);
}
.line {
	margin-top: 1.4rem;
	max-width: 34ch;
	font-size: var(--text-xl);
	font-weight: 500;
	line-height: 1.35;
	text-wrap: pretty;
}
.ways {
	display: flex;
	flex-wrap: wrap;
	gap: 0.6rem;
	margin-top: 1.6rem;
}
.way {
	display: inline-flex;
	align-items: center;
	min-height: 48px;
	padding: 0 1.2rem;
	border: 2px solid var(--ink);
	font-weight: 700;
	text-decoration: none;
}
.way--main,
.way:hover {
	background: var(--ink);
	color: var(--bg);
}
.way--main:hover {
	background: var(--bg);
	color: var(--ink);
}
/* Stands where the words do, and gives way to them as they come in. */
.passing {
	position: absolute;
	left: var(--gutter);
	bottom: 2rem;
	font-family: var(--font-display);
	font-size: clamp(4rem, 22vw, 8rem);
	font-weight: 800;
	font-stretch: 75%;
	font-variant-numeric: tabular-nums;
	line-height: 0.9;
	opacity: calc(1 - 2 * var(--text-signal));
	pointer-events: none;
}

.project-strip {
	display: none;
}
.controls {
	position: relative;
	/* Stay on the text side, clear of the pictures. */
	width: 52%;
	display: flex;
	align-items: center;
	gap: 0.5rem;
	padding: 0 var(--gutter);
	font-size: var(--text-sm);
	font-weight: 600;
}
.controls button {
	min-width: 44px;
	min-height: 44px;
	border: 2px solid var(--ink);
	background: var(--bg);
	cursor: pointer;
}
.controls button:not(.scan) svg {
	margin: 0 auto;
}
.controls button:hover {
	background: var(--ink);
	color: var(--bg);
}
/* The one filled button: the easiest way in. */
.controls .scan {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	min-width: 8rem;
	background: var(--ink);
	color: var(--bg);
	font-size: var(--text-base);
	font-weight: 700;
}
/* Fills while a scan stays on a project; when it is full, the next one comes. */
.controls .scan::after {
	content: '';
	position: absolute;
	inset: auto 0 0;
	height: 4px;
	background: currentColor;
	transform: scaleX(var(--progress));
	transform-origin: left;
}
.controls .scan:hover {
	background: var(--bg);
	color: var(--ink);
}

.dial {
	position: relative;
	padding: 3rem calc(var(--gutter) + 0.4rem) 0.9rem;
	touch-action: pan-y;
	cursor: ew-resize;
}
.receiver :focus-visible {
	outline-color: var(--ink);
}
.dial:focus-visible {
	outline-offset: -5px;
}
.scale {
	position: relative;
	height: 3.6rem;
	border-top: 2px solid var(--ink);
	/* Four fine ticks between each pair of stations (22 gaps). */
	background: repeating-linear-gradient(
			to right,
			var(--ink) 0 1px,
			transparent 1px calc(100% / 110)
		)
		0 0 / 100% 0.6rem no-repeat;
}
.mark {
	position: absolute;
	top: 0;
	width: 2px;
	height: 1.5rem;
	margin-left: -1px;
	background: var(--ink);
}
.mark.has-app {
	width: 6px;
	margin-left: -3px;
}
.year {
	position: absolute;
	top: 1.9rem;
	left: 50%;
	transform: translateX(-50%);
	font-family: var(--font-display);
	font-size: 1.15rem;
	font-weight: 700;
	font-stretch: 75%;
	line-height: 1;
	white-space: nowrap;
}
.needle {
	position: absolute;
	top: -1.2rem;
	height: 2.9rem;
	left: var(--needle);
	width: 4px;
	margin-left: -2px;
	background: var(--ink);
	box-shadow: 0 0 0 3px var(--bg);
	pointer-events: none;
}
.needle::after {
	content: '';
	position: absolute;
	top: -0.7rem;
	left: 50%;
	width: 1.7rem;
	height: 1.7rem;
	border-radius: 50%;
	/* Grip lines, so it reads as something to take hold of. */
	background:
		repeating-linear-gradient(to right, var(--bg) 0 2px, transparent 2px 5px) center / 12px 10px
			no-repeat,
		var(--ink);
	box-shadow: 0 0 0 3px var(--bg);
	transform: translateX(-50%);
	transition: transform 0.2s var(--ease-out-quint);
}
.dial:hover .needle::after {
	transform: translateX(-50%) scale(1.18);
}
.invite {
	position: absolute;
	/* A thin plate, so it floats clear of the scale. */
	bottom: calc(100% + 0.5rem);
	left: var(--needle);
	padding: 0.05rem 0.6rem;
	background: var(--bg);
	font-size: 1.05rem;
	font-weight: 700;
	line-height: 1.2;
	white-space: nowrap;
	transform: translateX(calc(-100% - 1.2rem));
	pointer-events: none;
}
.peek {
	position: absolute;
	bottom: calc(100% + 0.9rem);
	z-index: 1;
	padding: 0.3rem 0.6rem;
	background: var(--ink);
	color: var(--bg);
	font-size: var(--text-sm);
	font-weight: 700;
	line-height: 1.2;
	white-space: nowrap;
	transform: translateX(-50%);
	pointer-events: none;
}
.peek.to-left {
	transform: translateX(-100%);
}
.peek.to-right {
	transform: none;
}

@media (max-width: 1000px) {
	.mark:not(.is-major) .year {
		display: none;
	}
}

@media (max-width: 759px) {
	.receiver {
		min-height: 32rem;
	}
	.stage {
		align-items: flex-end;
		padding-bottom: 2rem;
	}
	.readout {
		width: 100%;
		transform: translateX(var(--slide, 0));
	}
	.hello,
	.line {
		font-size: 1.1rem;
	}
	.line {
		margin-top: 0.9rem;
		max-width: 40ch;
	}
	.statement {
		margin-top: 0.3rem;
		font-size: clamp(2.5rem, 12vw, 4rem);
	}
	.statement.is-long {
		font-size: clamp(2rem, 9vw, 3rem);
	}
	.ways {
		margin-top: 1.3rem;
	}
	/* The pictures replace both the dial and its buttons. */
	.controls,
	.dial {
		display: none;
	}
	.project-strip {
		display: block;
	}
}
</style>
