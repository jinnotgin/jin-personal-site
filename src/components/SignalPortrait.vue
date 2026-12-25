<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { HOME_TONE } from '@/data/tones'
import { RevealLoop, type Spot } from '@/lib/revealLoop'
import { SignalPortrait } from '@/lib/signalPortrait'
import { toRgb } from '@/lib/tuner'

const PHOTO = '/img/jin-portrait-square-512.webp'
/** The same photo as the drawing the dots are made from: bright where they are big. */
const SIGNAL = '/img/jin-portrait-signal-480.webp'

const root = ref<HTMLButtonElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
/** Without WebGL or the pictures for it, the photo stands by itself. */
const plain = ref(false)

const bg = toRgb(HOME_TONE.bg)
const ink = toRgb(HOME_TONE.ink)
let loop = new RevealLoop()
let portrait: SignalPortrait | null = null
let still = false
let onScreen = false
let gone = false
let raf = 0
let last = 0
const cleanups: (() => void)[] = []

function draw() {
	if (!portrait || !root.value) return
	const dpr = Math.min(window.devicePixelRatio || 1, 3)
	const size = Math.round(root.value.clientWidth * dpr)
	if (size) portrait.draw(size, loop.spread, loop.centre, bg, ink)
}

function tick(now: number) {
	raf = 0
	loop.step(Math.min(0.05, (now - last) / 1000))
	last = now
	draw()
	wake()
}

/** Runs only on screen. With reduced motion, one frame shows each change. */
function wake() {
	if (raf || !portrait || !onScreen || still) return
	last ||= performance.now()
	raf = requestAnimationFrame(tick)
}
function rest() {
	cancelAnimationFrame(raf)
	raf = last = 0
}

function change() {
	if (!still) return wake()
	loop.step(0)
	draw()
}
function press(at: Spot) {
	loop.press(at)
	change()
}
function release() {
	loop.release()
	change()
}

function onDown(e: PointerEvent) {
	if (e.button) return
	const box = root.value!.getBoundingClientRect()
	root.value!.setPointerCapture(e.pointerId)
	press([(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height])
}
function onKeyDown(e: KeyboardEvent) {
	if (e.key !== ' ' && e.key !== 'Enter') return
	e.preventDefault()
	// From the middle of the face.
	if (!e.repeat) press([0.45, 0.4])
}

async function load(src: string) {
	const img = new Image()
	img.src = src
	await img.decode()
	return img
}

onMounted(async () => {
	still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	loop = new RevealLoop({ still })
	try {
		const [signal, photo] = await Promise.all([load(SIGNAL), load(PHOTO)])
		if (gone) return
		portrait = SignalPortrait.create(canvas.value!, { signal, photo })
	} catch {
		portrait = null
	}
	if (!portrait) {
		plain.value = true
		return
	}
	const seen = new IntersectionObserver(([entry]) => {
		onScreen = entry!.isIntersecting
		if (onScreen) wake()
		else rest()
	})
	const resize = new ResizeObserver(draw)
	seen.observe(root.value!)
	resize.observe(root.value!)
	cleanups.push(
		() => seen.disconnect(),
		() => resize.disconnect(),
	)
	draw()
})

onBeforeUnmount(() => {
	gone = true
	rest()
	cleanups.forEach((fn) => fn())
	portrait?.dispose()
	portrait = null
})

function onRestored() {
	portrait?.setup()
	draw()
}
</script>

<template>
	<button
		ref="root"
		type="button"
		class="portrait"
		:class="{ 'is-plain': plain }"
		:style="{ backgroundColor: HOME_TONE.bg }"
		aria-label="Portrait of Jin, smiling. Press and hold to see the photo."
		@pointerdown="onDown"
		@pointerup="release"
		@pointercancel="release"
		@keydown="onKeyDown"
		@keyup="release"
		@blur="release"
		@contextmenu.prevent
	>
		<img :src="PHOTO" alt="" width="512" height="512" draggable="false" />
		<canvas
			ref="canvas"
			aria-hidden="true"
			@webglcontextlost.prevent
			@webglcontextrestored="onRestored"
		></canvas>
	</button>
</template>

<style scoped>
.portrait {
	position: relative;
	display: block;
	width: 168px;
	aspect-ratio: 1;
	padding: 0;
	overflow: hidden;
	cursor: pointer;
	/* Holding must not select, open a menu, or stop the page from scrolling. */
	touch-action: pan-y;
	user-select: none;
	-webkit-user-select: none;
	-webkit-touch-callout: none;
	-webkit-tap-highlight-color: transparent;
}
.portrait img,
.portrait canvas {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
}
/* Hidden until it is known to be needed, so the photo never flashes before the signal. */
.portrait img {
	visibility: hidden;
}
.is-plain {
	cursor: default;
}
.is-plain img {
	visibility: visible;
}
.is-plain canvas {
	display: none;
}
@media (scripting: none) {
	.portrait img {
		visibility: visible;
	}
	.portrait canvas {
		display: none;
	}
}
@media (max-width: 760px) {
	.portrait {
		width: 128px;
	}
}
</style>
