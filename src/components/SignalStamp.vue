<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { toneFor, type Tone } from '@/data/tones'
import { STILL_TIME } from '@/lib/signalArt'
import { drawStamp } from '@/lib/stampRenderer'

const props = withDefaults(
	defineProps<{
		art: string
		tone?: Tone
		/** Move while on screen. Otherwise a still. */
		live?: boolean
		/** How clear the picture is, 0 to 1. A live picture eases to a new value. */
		signal?: number
		/** Static thins out towards the words beside the picture. */
		fade?: boolean
		dots?: number
		scale?: number
	}>(),
	{ live: false, signal: 1, fade: false, dots: 46, scale: 0.9, tone: undefined },
)

const canvas = ref<HTMLCanvasElement | null>(null)
let time = STILL_TIME
let clarity = props.signal
let last = 0
let raf = 0
let onScreen = false
let still = false
let resize: ResizeObserver | undefined
let seen: IntersectionObserver | undefined

function draw() {
	if (!canvas.value || !onScreen) return
	drawStamp(canvas.value, {
		art: props.art,
		tone: props.tone ?? toneFor(props.art),
		time,
		signal: clarity,
		dots: props.dots,
		scale: props.scale,
		fade: props.fade,
	})
}

function tick(now: number) {
	raf = 0
	if (!props.live || !onScreen) return
	const dt = Math.min(0.05, (now - last) / 1000)
	time += dt
	clarity += (props.signal - clarity) * (1 - Math.exp(-3 * dt))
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
	if (still) clarity = props.signal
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
})

watch(() => props.live, wake)
watch(() => [props.art, props.signal, props.tone], () => {
	if (still || !props.live) clarity = props.signal
	draw()
})

onBeforeUnmount(() => {
	cancelAnimationFrame(raf)
	seen?.disconnect()
	resize?.disconnect()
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
