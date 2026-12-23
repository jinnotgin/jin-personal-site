<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { toneFor, type Tone } from '@/data/tones'
import { STILL_TIME, whenPortraitReady } from '@/lib/signalArt'
import { drawStamp } from '@/lib/stampRenderer'

const props = withDefaults(
	defineProps<{
		art: string
		tone?: Tone
		/** Move while on screen. Otherwise a still. */
		live?: boolean
		signal?: number
		dots?: number
		scale?: number
	}>(),
	{ live: false, signal: 1, dots: 46, scale: 0.9, tone: undefined },
)

const canvas = ref<HTMLCanvasElement | null>(null)
let time = STILL_TIME
let last = 0
let raf = 0
let onScreen = false
let still = false
let resize: ResizeObserver | undefined
let seen: IntersectionObserver | undefined
let stopWaiting: (() => void) | undefined

function draw() {
	if (!canvas.value || !onScreen) return
	drawStamp(canvas.value, {
		art: props.art,
		tone: props.tone ?? toneFor(props.art),
		time,
		signal: props.signal,
		dots: props.dots,
		scale: props.scale,
	})
}

function tick(now: number) {
	raf = 0
	if (!props.live || !onScreen) return
	time += Math.min(0.05, (now - last) / 1000)
	last = now
	draw()
	raf = requestAnimationFrame(tick)
}

function wake() {
	if (raf || still || !props.live || !onScreen) return
	last = performance.now()
	raf = requestAnimationFrame(tick)
}

onMounted(() => {
	still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	seen = new IntersectionObserver(
		([entry]) => {
			onScreen = entry!.isIntersecting
			draw()
			wake()
		},
		{ rootMargin: '120px' },
	)
	seen.observe(canvas.value!)
	resize = new ResizeObserver(draw)
	resize.observe(canvas.value!)
	if (props.art === 'jin') stopWaiting = whenPortraitReady(draw)
})

watch(() => props.live, wake)
watch(() => [props.art, props.signal, props.tone], draw)

onBeforeUnmount(() => {
	cancelAnimationFrame(raf)
	seen?.disconnect()
	resize?.disconnect()
	stopWaiting?.()
})
</script>

<template>
	<canvas
		ref="canvas"
		class="stamp"
		aria-hidden="true"
		:style="{ backgroundColor: (tone ?? toneFor(art)).bg }"
	></canvas>
</template>

<style scoped>
.stamp {
	display: block;
	width: 100%;
	height: 100%;
}
</style>
