<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SignalStamp from '@/components/SignalStamp.vue'
import { journey } from '@/data/journey'
import { threadById } from '@/data/threads'
import { toneFor } from '@/data/tones'
import { projectBySlug } from '@/lib/projectsIndex'
import { roleAt } from '@/lib/timeline'

const FIRST = 2011
const LAST = Number(journey[0]!.period.includes('now') ? new Date().getFullYear() : 2026)

const entries = journey.map((j) => {
	const [from, to] = j.period.split('–').map((s) => s.trim())
	const at = (s: string, fallback: number) => {
		const year = Number(s.match(/\d{4}/)?.[0] ?? fallback)
		const month = 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(s.slice(0, 3)) / 3
		return year + Math.max(0, month) / 12
	}
	return {
		...j,
		paragraphs: Array.isArray(j.summary) ? j.summary : [j.summary],
		built: (j.projects ?? []).map((slug) => projectBySlug(slug)).filter((p) => p !== undefined),
		start: at(from!, FIRST),
		end: to === 'now' ? LAST + 1 : at(to!, LAST) + 1 / 12,
	}
})

const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i)
const place = (year: number) => `${((year - FIRST) / (LAST + 1 - FIRST)) * 100}%`

const current = ref(0)
const items = ref<HTMLElement[]>([])
let raf = 0

function follow() {
	raf = 0
	const line = window.innerHeight * 0.42
	let index = 0
	items.value.forEach((el, i) => {
		if (el.getBoundingClientRect().top <= line) index = i
	})
	current.value = index
}
const onScroll = () => {
	raf ||= requestAnimationFrame(follow)
}

/* ---- Moving through the page from the scale ---- */

const track = ref<HTMLElement | null>(null)
/** The role under the pointer, named before you go there. */
const peek = ref<number | null>(null)
let dragging = false
let heading: number | null = null

function goTo(index: number) {
	const to = Math.max(0, Math.min(entries.length - 1, index))
	if (to === heading) return
	heading = to
	const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	items.value[to]?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
}

function roleUnder(e: PointerEvent) {
	const box = track.value!.getBoundingClientRect()
	return roleAt(entries, FIRST + ((e.clientX - box.left) / box.width) * (LAST + 1 - FIRST))
}

function onDown(e: PointerEvent) {
	if (e.button) return
	dragging = true
	heading = null
	;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
	onMove(e)
}
function onMove(e: PointerEvent) {
	if (e.pointerType !== 'mouse' && !dragging) return
	peek.value = roleUnder(e)
	if (dragging) goTo(peek.value)
}
function onUp(e: PointerEvent) {
	dragging = false
	if (e.pointerType !== 'mouse') peek.value = null
}

/** Right moves towards now. The page lists the newest role first. */
function onKey(e: KeyboardEvent) {
	const from = heading ?? current.value
	const to = {
		ArrowRight: from - 1,
		ArrowUp: from - 1,
		ArrowLeft: from + 1,
		ArrowDown: from + 1,
		Home: entries.length - 1,
		End: 0,
	}[e.key]
	if (to === undefined) return
	e.preventDefault()
	goTo(to)
}
const onSettled = () => {
	heading = null
}

onMounted(() => {
	follow()
	window.addEventListener('scrollend', onSettled)
	window.addEventListener('scroll', onScroll, { passive: true })
	window.addEventListener('resize', onScroll, { passive: true })
})
onBeforeUnmount(() => {
	cancelAnimationFrame(raf)
	window.removeEventListener('scroll', onScroll)
	window.removeEventListener('scrollend', onSettled)
	window.removeEventListener('resize', onScroll)
})
</script>

<template>
	<div class="journey">
		<header class="page-head">
			<h1>My journey so far.</h1>
			<p class="lede">
				I started by building small tools around problems I could see in front of me. Over time, the
				work grew into larger products, public platforms, AI adoption, and the human side of getting
				change to actually stick.
			</p>
		</header>

		<!-- A scale of the years. The bar covers the role being read; press or drag to move. -->
		<div
			class="scale"
			role="slider"
			tabindex="0"
			aria-label="Career timeline"
			aria-valuemin="0"
			:aria-valuemax="entries.length - 1"
			:aria-valuenow="entries.length - 1 - current"
			:aria-valuetext="`${entries[current]!.role}, ${entries[current]!.period}`"
			@pointerdown="onDown"
			@pointermove="onMove"
			@pointerup="onUp"
			@pointercancel="onUp"
			@pointerleave="peek = null"
			@keydown="onKey"
		>
			<div ref="track" class="track">
				<span
					v-for="y in years"
					:key="y"
					class="tick"
					:class="{ 'is-major': (y - FIRST) % 3 === 0, 'is-last': y === LAST }"
					:style="{ left: place(y) }"
					><span>{{ y }}</span></span
				>
				<span
					class="span"
					:style="{
						left: place(entries[current]!.start),
						right: `calc(100% - ${place(entries[current]!.end)})`,
					}"
				></span>
				<template v-if="peek !== null">
					<span
						class="span span--peek"
						:style="{
							left: place(entries[peek]!.start),
							right: `calc(100% - ${place(entries[peek]!.end)})`,
						}"
					></span>
					<span
						class="peek"
						:style="
							entries[peek]!.start > (FIRST + LAST) / 2
								? { right: `calc(100% - ${place(entries[peek]!.end)})` }
								: { left: place(entries[peek]!.start) }
						"
						>{{ entries[peek]!.role }}</span
					>
				</template>
			</div>
		</div>

		<ol class="roles">
			<li
				v-for="(j, i) in entries"
				:id="j.id"
				:key="j.id"
				ref="items"
				class="role"
				:class="{ 'is-current': current === i }"
			>
				<p class="year display">{{ Math.floor(j.start) }}</p>
				<div class="what">
					<h2>{{ j.role }}</h2>
					<p class="org">
						{{ j.org }}<br />
						{{ j.period }}
					</p>
					<p v-for="paragraph in j.paragraphs" :key="paragraph" class="summary">
						{{ paragraph }}
					</p>
					<ul v-if="j.built.length" class="built">
						<li v-for="p in j.built" :key="p.slug">
							<RouterLink
								:to="`/projects/${p.slug}`"
								class="made"
								:style="{ '--bg': toneFor(p.slug).bg, '--ink': toneFor(p.slug).ink }"
							>
								<span class="made-picture"
									><SignalStamp :art="p.slug" :dots="38" :live="current === i"
								/></span>
								<span class="made-name">{{ p.name }}</span>
							</RouterLink>
						</li>
					</ul>
					<p class="threads">{{ j.threads.map((id) => threadById(id)?.label).join(', ') }}</p>
				</div>
			</li>
		</ol>
	</div>
</template>

<style scoped>
.journey {
	--gutter: clamp(1.25rem, 4vw, 3.5rem);
	padding: clamp(2rem, 4vw, 3.5rem) 0 0;
}
.page-head {
	margin: 0 var(--gutter) 2.5rem;
}
.scale {
	position: sticky;
	top: var(--header-height);
	z-index: 2;
	padding: 0.9rem var(--gutter) 0;
	background: var(--color-paper);
	cursor: ew-resize;
	/* Sideways drags are ours; up and down still scroll the page. */
	touch-action: pan-y;
	user-select: none;
	-webkit-user-select: none;
}
.track {
	position: relative;
	height: 3.2rem;
	border-bottom: 2px solid var(--color-ink);
}
.tick {
	position: absolute;
	bottom: 0;
	width: 2px;
	height: 0.8rem;
	background: var(--color-ink);
}
.tick span {
	position: absolute;
	bottom: 1.1rem;
	left: 0;
	font-family: var(--font-display);
	font-weight: 700;
	font-stretch: 75%;
	line-height: 1;
}
@media (max-width: 900px) {
	.tick.is-last span {
		left: auto;
		right: -1rem;
	}
}
.span {
	position: absolute;
	bottom: -2px;
	height: 0.8rem;
	min-width: 0.5rem;
	background: var(--color-moss-deep);
	transition:
		left 0.6s var(--ease-out-quint),
		right 0.6s var(--ease-out-quint);
}
.span--peek {
	bottom: -0.55rem;
	height: 0.3rem;
	background: var(--color-ink);
	transition: none;
}
.peek {
	position: absolute;
	top: calc(100% + 0.6rem);
	max-width: min(26rem, 80vw);
	padding: 0.3rem 0.6rem;
	background: var(--color-ink);
	color: var(--color-paper);
	font-size: var(--text-sm);
	font-weight: 700;
	line-height: 1.25;
	pointer-events: none;
	width: max-content;
}
.role {
	display: grid;
	grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
	gap: 0 clamp(1.5rem, 5vw, 5rem);
	padding: clamp(2.5rem, 5vw, 4.5rem) var(--gutter);
	scroll-margin-top: calc(var(--header-height) + 4rem);
}
.role + .role {
	border-top: 2px solid var(--color-ink);
}
.year {
	position: sticky;
	top: calc(var(--header-height) + 6rem);
	align-self: start;
	font-size: clamp(5rem, 17vw, 17rem);
	line-height: 0.76;
	letter-spacing: -0.045em;
	color: var(--color-sage-deep);
	transition: color 0.4s var(--ease-out-quint);
}
.is-current .year {
	color: var(--color-moss-deep);
}
.what h2 {
	font-family: var(--font-display);
	font-size: clamp(2rem, 1.4rem + 2vw, 3.3rem);
	font-weight: 800;
	font-stretch: 75%;
	line-height: 0.98;
	letter-spacing: -0.02em;
}
.org {
	margin: 0.9rem 0 1.2rem;
	font-weight: 600;
}
.summary {
	max-width: 62ch;
	font-size: var(--text-lg);
	line-height: 1.6;
}
.summary + .summary {
	margin-top: 0.9rem;
}
.built {
	display: flex;
	flex-wrap: wrap;
	margin-top: 1.75rem;
}
.built li {
	width: min(33.33%, 14rem);
}
.made {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: var(--bg);
	color: var(--ink);
	text-decoration: none;
}
.made:focus-visible {
	outline-color: var(--ink);
	outline-offset: -5px;
}
.made-picture {
	aspect-ratio: 1;
}
.made-name {
	padding: 0 0.8rem 0.8rem;
	font-weight: 700;
	line-height: 1.2;
	hyphens: auto;
}
.made:hover .made-name {
	text-decoration: underline;
	text-decoration-thickness: 2px;
}
.threads {
	margin-top: 1.4rem;
	color: var(--color-ink-soft);
}
@media (max-width: 900px) {
	.tick:not(.is-major) span {
		display: none;
	}
}
@media (max-width: 760px) {
	.role {
		grid-template-columns: 1fr;
	}
	.year {
		position: static;
		margin-bottom: 1.2rem;
		font-size: 34vw;
	}
}
</style>
