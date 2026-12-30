<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import SignalStamp from '@/components/SignalStamp.vue'
import { clampPosition, HOME_STATION, stations } from '@/lib/tuner'

const props = defineProps<{
	station: number
	/** How far past the end it is pulled: at 1, letting go starts again. */
	tug: number
	/** A finger is pulling past the end now. */
	tugging: boolean
	/** It is on its way back to now. */
	running: boolean
	/** Whether a finger that goes down now may pull past the end. */
	canTug: () => boolean
}>()
const emit = defineEmits<{
	/** A picture was tapped. */
	pick: [station: number]
	/** The strip is being pulled, or is still gliding: where it is, in stations. */
	pull: [position: number]
	/** The strip has come to rest after a pull. */
	settle: []
	/** The way back from the oldest picture was tapped. */
	restart: []
	/** Pulled past the end by this many pixels. */
	tug: [by: number]
	/** The pull past the end is over: let go, or taken away by the browser. */
	untug: [letGo: boolean]
	keydown: [event: KeyboardEvent]
}>()

/** Newest first, so pulling to the left goes back in time. */
const tiles = stations.map((s, index) => ({ ...s, index })).reverse()

const el = ref<HTMLElement | null>(null)
const holder = ref<HTMLElement | null>(null)
/** The visitor is moving the strip, so it is not to be moved for them. */
let theirs = false
let touching = false
let pulled = false
let width = 0
let shown = HOME_STATION
let rest: ReturnType<typeof setTimeout> | undefined

const tileWidth = () => (width ||= el.value?.querySelector<HTMLElement>('.tile')?.offsetWidth ?? 0)

/**
 * Scrolls to a position on the dial, unless the visitor has hold of the strip. Past an end there
 * is nothing to scroll, so the strip and its line move by `slide`, as far as the words above, or
 * without it by the position itself, so that a run starting there is one smooth movement.
 */
function follow(position: number, slide?: number) {
	if (theirs || position === shown || !el.value || !tileWidth()) return
	shown = position
	const within = clampPosition(position)
	el.value.scrollLeft = (HOME_STATION - within) * tileWidth()
	shift(position === within ? 0 : (slide ?? (position - within) * tileWidth()))
}

const shift = (by: number) => {
	if (!holder.value) return
	holder.value.style.transform = by ? `translateX(${by.toFixed(1)}px)` : ''
	holder.value.style.setProperty('--shift', `${by.toFixed(1)}px`)
}

/** Pixels along the strip, in stations. */
const inStations = (px: number) => px / (tileWidth() || 1)

defineExpose({ follow, inStations })

function take() {
	theirs = true
	shift(0)
	clearTimeout(rest)
}

/** A finger that went down at rest on the oldest picture, and so may pull past the end. */
let grab: { x: number; y: number } | null = null
let tugged = false

function onTouchStart(e: TouchEvent) {
	if (tugged) return
	const finger = e.touches?.length === 1 ? e.touches[0]! : null
	grab = finger && props.canTug() ? { x: finger.clientX, y: finger.clientY } : null
	touching = true
	take()
}

/** There is nothing left to scroll, so a pull past the end is followed here instead. */
function onTouchMove(e: TouchEvent) {
	const finger = e.touches?.[0]
	if (!grab || !finger) return
	const by = grab.x - finger.clientX
	if (!tugged) {
		const down = Math.abs(finger.clientY - grab.y)
		if (Math.max(Math.abs(by), down) < 6) return
		if (by <= down) {
			grab = null
			return
		}
		tugged = true
		theirs = false
	}
	if (e.cancelable) e.preventDefault()
	emit('tug', by)
}

function onTouchEnd(e: TouchEvent) {
	touching = false
	grab = null
	if (tugged) {
		tugged = false
		emit('untug', e.type === 'touchend')
		return
	}
	waitForRest()
}

function onWheel(e: WheelEvent) {
	if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
	take()
	waitForRest()
}

/** Scrolling carries on after the finger lifts, and not every browser says when it ends. */
function waitForRest() {
	clearTimeout(rest)
	if (touching) return
	rest = setTimeout(() => {
		theirs = false
		if (!pulled) return
		pulled = false
		emit('settle')
	}, 120)
}

function onScroll() {
	if (!theirs || !el.value || !tileWidth()) return
	pulled = true
	shown = HOME_STATION - el.value.scrollLeft / tileWidth()
	emit('pull', shown)
	waitForRest()
}

function letGo() {
	clearTimeout(rest)
	theirs = touching = pulled = false
}

function pick(station: number) {
	letGo()
	emit('pick', station)
}

function restart() {
	letGo()
	emit('restart')
}

/** The arrow keys go the way they point, which here is the other way through time. */
const flipped: Record<string, string> = {
	ArrowLeft: 'ArrowRight',
	ArrowRight: 'ArrowLeft',
	Home: 'End',
	End: 'Home',
}
function onKey(e: KeyboardEvent) {
	const key = flipped[e.key]
	if (!key) return
	e.preventDefault()
	emit('keydown', new KeyboardEvent('keydown', { key }))
}

watch(
	() => props.station,
	async () => {
		if (!el.value?.contains(document.activeElement)) return
		await nextTick()
		el.value?.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true })
	},
)

onBeforeUnmount(() => clearTimeout(rest))
</script>

<template>
	<div
		ref="holder"
		class="holder"
		:class="{ 'is-tugged': tugging, 'is-ready': tug === 1 || running, 'is-running': running }"
		:style="{ '--tug': tug }"
	>
		<div
			ref="el"
			class="strip"
			role="group"
			aria-label="Projects, newest first"
			@touchstart.passive="onTouchStart"
			@touchmove="onTouchMove"
			@touchend.passive="onTouchEnd"
			@touchcancel.passive="onTouchEnd"
			@wheel.passive="onWheel"
			@scroll.passive="onScroll"
			@keydown="onKey"
		>
			<button
				v-for="t in tiles"
				:key="t.slug"
				type="button"
				class="tile"
				:aria-label="t.index === HOME_STATION ? 'Now: Jin' : `${t.name}, ${t.period}`"
				:aria-current="t.index === station ? 'true' : undefined"
				:tabindex="t.index === station ? 0 : -1"
				@click="pick(t.index)"
			>
				<SignalStamp :art="t.slug" :tone="t.tone" :dots="30" :scale="0.86" />
			</button>
			<div class="end">
				<button
					type="button"
					class="again"
					:class="{ 'is-here': station === 0 }"
					aria-label="Start again"
					:tabindex="station === 0 ? 0 : -1"
					@click="restart"
				>
					<svg viewBox="-10 -10 46 46" width="46" height="46" aria-hidden="true">
						<circle class="disc" cx="13" cy="13" r="22.5" />
						<g class="spin">
							<g class="arrow" fill="none" stroke-width="3">
								<path d="M6.2 7.2A9.5 9.5 0 1 1 3.6 15" />
								<path d="M5.5 1v7.5H13" />
							</g>
						</g>
					</svg>
					{{ tug === 1 ? 'Let go' : 'Start again' }}
				</button>
			</div>
		</div>
		<span class="line" aria-hidden="true"></span>
	</div>
</template>

<style scoped>
.holder {
	--tile: 66px;
	position: relative;
	/* The line takes up the first 12px of this. */
	padding-bottom: 2rem;
}
.strip {
	display: flex;
	padding-left: var(--gutter);
	overflow-x: auto;
	overscroll-behavior-x: contain;
	scrollbar-width: none;
}
.strip::-webkit-scrollbar {
	display: none;
}
/* Room for the last picture to reach the line, and the way back to the first. */
.end {
	flex: none;
	width: calc(100% - var(--tile));
}
.again {
	display: flex;
	align-items: center;
	gap: 0.3rem;
	height: var(--tile);
	padding: 0 1.1rem 0 0.6rem;
	border: 0;
	background: none;
	color: var(--ink);
	font-size: 1.1rem;
	font-weight: 600;
	white-space: nowrap;
	cursor: pointer;
	-webkit-tap-highlight-color: transparent;
}
/* As the line stretches the arrow turns with it, once round, and then the icon fills in. */
.disc,
.arrow,
.spin {
	transform-origin: 13px 13px;
}
.disc {
	fill: var(--ink);
	transform: scale(0);
	transition: transform 0.2s var(--ease-out-quint);
}
.arrow {
	stroke: var(--ink);
	transform: rotate(calc(var(--tug) * -360deg));
	transition: transform 0.3s var(--ease-out-quint);
}
.is-tugged .arrow {
	transition: none;
}
.is-ready .disc {
	transform: none;
}
.is-ready .arrow {
	stroke: var(--bg);
}
/* One turn on arriving, to show that it does something. */
.is-here .spin {
	animation: turn 0.8s 0.3s var(--ease-out-quint);
}
.is-running .spin {
	animation: turn 0.6s linear infinite;
}
@keyframes turn {
	to {
		transform: rotate(-360deg);
	}
}
.again:focus-visible {
	outline: 3px solid var(--ink);
	outline-offset: -3px;
}
.tile {
	position: relative;
	flex: none;
	width: var(--tile);
	height: var(--tile);
	padding: 0;
	border: 0;
	background: none;
	cursor: pointer;
	-webkit-tap-highlight-color: transparent;
}
.tile[aria-current]::after,
.tile:focus-visible::after {
	content: '';
	position: absolute;
	inset: 0;
	border: 3px solid var(--ink);
}
.tile:focus-visible {
	outline: none;
}
.tile:focus-visible::after {
	border-width: 5px;
}
/* The needle stays put here, and the pictures slide over it. */
.line {
	position: absolute;
	top: calc(var(--tile) + 6px);
	left: var(--gutter);
	/* Pulled past the end, it reaches for the far side, making up for the strip giving a little. */
	width: calc(
		var(--tile) + var(--tug) * (100% - 2 * var(--gutter) - var(--tile) - var(--shift, 0px))
	);
	height: 6px;
	background: var(--ink);
	pointer-events: none;
	transition: width 0.35s var(--ease-out-quint);
}
.is-tugged .line {
	transition: none;
}
</style>
