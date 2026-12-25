<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { HOME_TONE } from '@/data/tones'
import { paintLost } from '@/lib/lostKite'
import { drawScene } from '@/lib/stampRenderer'

const props = defineProps<{ words: HTMLElement | null }>()

/** By then the kite has reached the place where it stays. */
const STILL = 8

const canvas = ref<HTMLCanvasElement | null>(null)
const picture = typeof document === 'undefined' ? null : document.createElement('canvas')
let time = 0
let last = 0
let raf = 0
let still = false
let onScreen = false
let box = { top: 0, right: 0 }
let resize: ResizeObserver | undefined
let seen: IntersectionObserver | undefined

function measure() {
	const origin = canvas.value!.getBoundingClientRect()
	const words = props.words?.getBoundingClientRect()
	if (!words) return
	box = { top: words.top - origin.top, right: words.right - origin.left }
	draw()
}

function draw() {
	if (!canvas.value || !picture) return
	drawScene(canvas.value, {
		scene: (sheet, width, height, t) => paintLost(sheet, { width, height, words: box, time: t }),
		picture,
		tone: HOME_TONE,
		time,
	})
}

function tick(now: number) {
	time += Math.min(0.05, (now - last) / 1000)
	last = now
	draw()
	raf = onScreen ? requestAnimationFrame(tick) : 0
}

onMounted(() => {
	still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	if (still) time = STILL
	resize = new ResizeObserver(measure)
	resize.observe(canvas.value!)
	if (props.words) resize.observe(props.words)
	if (still) return
	seen = new IntersectionObserver(([entry]) => {
		onScreen = entry!.isIntersecting
		if (!onScreen || raf) return
		last = performance.now()
		raf = requestAnimationFrame(tick)
	})
	seen.observe(canvas.value!)
})
onBeforeUnmount(() => {
	cancelAnimationFrame(raf)
	resize?.disconnect()
	seen?.disconnect()
})
</script>

<template>
	<canvas ref="canvas" aria-hidden="true"></canvas>
</template>

<style scoped>
canvas {
	display: block;
	width: 100%;
	height: 100%;
}
</style>
