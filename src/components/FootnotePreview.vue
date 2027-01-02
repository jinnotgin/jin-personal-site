<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { placeFootnote } from '@/lib/footnotePlacement'

/**
 * Shows a footnote beside its number while reading: on hover, on keyboard focus,
 * or on tap. Clicking with a mouse, or Enter, still goes down to the note itself.
 */

/** Long enough that a pointer crossing the text does not set notes off. */
const OPEN_DELAY = 80
/** Long enough to move from the number into the card. */
const CLOSE_DELAY = 220

interface Preview {
	number: string
	/** Address of the full note at the foot of the page */
	hash: string
	html: string
	openedBy: 'hover' | 'focus' | 'tap'
}

const CARD_ID = 'footnote-preview'

const route = useRoute()
const router = useRouter()
const card = useTemplateRef<HTMLElement>('card')
const mounted = ref(false)
const preview = ref<Preview | null>(null)
const place = ref<Record<string, string>>({})

let trigger: HTMLAnchorElement | null = null
let timer: ReturnType<typeof setTimeout> | undefined
/** What is pressing down right now, as a click does not say in every browser. */
let pressedWith = ''
/** True while focus is being put back by us, which should not open anything. */
let movingFocus = false
let pageSize: ResizeObserver | undefined

const closestLink = (event: Event, selector: string) =>
	(event.target as Element).closest<HTMLAnchorElement>(selector)
const referenceAt = (event: Event) => closestLink(event, '.footnote-ref a')
const elementAt = (hash: string) => document.getElementById(hash.slice(1))

/** A copy of the note without its ids, which have to stay unique on the page. */
function noteHtml(hash: string) {
	const body = elementAt(hash)?.querySelector('.footnote-body')?.cloneNode(true) as
		| HTMLElement
		| undefined
	body?.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
	return body?.innerHTML.trim() ?? ''
}

/** Says whether there was a note to show. */
function open(link: HTMLAnchorElement, openedBy: Preview['openedBy']) {
	const hash = link.getAttribute('href') ?? ''
	const html = noteHtml(hash)
	if (!html) return false
	clearTimeout(timer)
	trigger?.removeAttribute('aria-describedby')
	trigger = link
	trigger.setAttribute('aria-describedby', CARD_ID)
	preview.value = { number: link.textContent ?? '', hash, html, openedBy }
	void position()
	return true
}

function close() {
	clearTimeout(timer)
	trigger?.removeAttribute('aria-describedby')
	trigger = null
	preview.value = null
}

/** A tapped note waits to be dismissed; there is no pointer to leave it. */
function closeSoon() {
	clearTimeout(timer)
	if (preview.value && preview.value.openedBy !== 'tap') timer = setTimeout(close, CLOSE_DELAY)
}

const keepOpen = () => clearTimeout(timer)

/** Placed on the page rather than the window, so it scrolls along with its number. */
async function position() {
	place.value = {}
	await nextTick()
	if (!card.value || !trigger) return
	const spot = placeFootnote(
		trigger.getBoundingClientRect(),
		{ width: card.value.offsetWidth, height: card.value.offsetHeight },
		{ width: document.documentElement.clientWidth, height: window.innerHeight },
	)
	place.value = {
		left: `${spot.left + window.scrollX}px`,
		top: `${spot.top + window.scrollY}px`,
		'--room': `${spot.maxHeight}px`,
		'--from': spot.side === 'above' ? '4px' : '-4px',
	}
}

function focusQuietly(el: HTMLElement | null) {
	movingFocus = true
	el?.focus({ preventScroll: true })
	movingFocus = false
}

/** Goes through the router, so Back returns to the line being read. */
async function jump(hash: string) {
	close()
	await router.push({ query: route.query, hash })
	const target = elementAt(hash)
	if (!target) return
	if (target.tagName !== 'A') target.tabIndex = -1
	focusQuietly(target)
	target.animate?.([{ backgroundColor: 'var(--color-sage-deep)' }, { backgroundColor: 'transparent' }], {
		duration: 1800,
		easing: 'ease-in',
	})
}

function onPointerover(event: PointerEvent) {
	if (event.pointerType === 'touch') return
	const link = referenceAt(event)
	if (!link) return
	clearTimeout(timer)
	if (link === trigger) return
	if (preview.value) open(link, 'hover')
	else timer = setTimeout(() => open(link, 'hover'), OPEN_DELAY)
}

function onPointerout(event: PointerEvent) {
	if (event.pointerType === 'touch') return
	const link = referenceAt(event)
	if (link && !link.contains(event.relatedTarget as Node | null)) closeSoon()
}

function onFocusin(event: FocusEvent) {
	const link = referenceAt(event)
	// Pressing a link focuses it too, and a press is handled as a click.
	if (!link || movingFocus || !link.matches(':focus-visible')) return
	open(link, 'focus')
}

function onFocusout(event: FocusEvent) {
	if (referenceAt(event) && preview.value?.openedBy === 'focus') closeSoon()
}

function onClick(event: MouseEvent) {
	const tapped = event.detail > 0 && (pressedWith === 'touch' || pressedWith === 'pen')
	pressedWith = ''
	if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
	const link = closestLink(event, '.footnote-ref a, a.footnote-backref, .footnote-actions a')
	if (!link) return
	event.preventDefault()
	if (tapped && link.closest('.footnote-ref') && !card.value?.contains(link)) {
		if (link === trigger && preview.value?.openedBy === 'tap') return close()
		if (open(link, 'tap')) return
	}
	void jump(link.getAttribute('href') ?? '')
}

function dismiss() {
	const from = trigger
	const hadFocus = card.value?.contains(document.activeElement)
	close()
	if (hadFocus) focusQuietly(from)
}

function onKeydown(event: KeyboardEvent) {
	if (event.key === 'Escape') dismiss()
}

/** Not on pointerdown, so that starting to scroll does not dismiss the note. */
function onPointerup(event: PointerEvent) {
	const at = event.target as Node
	if (preview.value && !card.value?.contains(at) && !trigger?.contains(at)) close()
}

onMounted(() => {
	mounted.value = true
	document.addEventListener('keydown', onKeydown)
	document.addEventListener('pointerup', onPointerup)
	// The text moves when the window narrows, and when a late font or image arrives.
	if (!('ResizeObserver' in window)) return
	pageSize = new ResizeObserver(() => {
		if (preview.value) void position()
	})
	pageSize.observe(document.body)
})
onBeforeUnmount(() => {
	close()
	document.removeEventListener('keydown', onKeydown)
	document.removeEventListener('pointerup', onPointerup)
	pageSize?.disconnect()
})

watch(() => route.fullPath, close)
</script>

<template>
	<div
		class="footnote-reader"
		@pointerover="onPointerover"
		@pointerout="onPointerout"
		@pointerdown="pressedWith = $event.pointerType"
		@focusin="onFocusin"
		@focusout="onFocusout"
		@click="onClick"
	>
		<slot />
	</div>

	<Teleport v-if="mounted" to="body">
		<Transition name="footnote">
			<div
				v-if="preview"
				:id="CARD_ID"
				ref="card"
				class="footnote-card"
				role="note"
				:aria-label="`Footnote ${preview.number}`"
				:style="place"
				@pointerenter="keepOpen"
				@pointerleave="closeSoon"
				@focusin="keepOpen"
				@click="onClick"
			>
				<div class="footnote-note">
					<span class="footnote-number" aria-hidden="true">{{ preview.number }}</span>
					<!-- Copied from the note already on the page -->
					<div class="footnote-text" v-html="preview.html"></div>
				</div>
				<div v-if="preview.openedBy === 'tap'" class="footnote-actions">
					<a :href="preview.hash">Jump to footnotes</a>
					<button type="button" @click="dismiss">Close</button>
				</div>
			</div>
		</Transition>
	</Teleport>
</template>

<style scoped>
.footnote-reader {
	display: contents;
}

/* The numbers in the text */
.footnote-reader :deep(.footnote-ref) {
	font-size: 0.72em;
	line-height: 0;
}
.footnote-reader :deep(.footnote-ref a) {
	position: relative;
	padding: 0.1em 0.2em;
	border-radius: var(--radius-sm);
	color: var(--color-river-deep);
	font-weight: 600;
	text-decoration: none;
	/* Coming back up, the line lands with its paragraph in view. */
	scroll-margin-top: 30vh;
}
/* A number is a small thing to point at. */
.footnote-reader :deep(.footnote-ref a::after) {
	content: '';
	position: absolute;
	inset: -0.7em -0.3em;
}
.footnote-reader :deep(.footnote-ref a:hover),
.footnote-reader :deep(.footnote-ref a[aria-describedby]) {
	background: var(--color-sage-deep);
}

/* The notes at the foot of the page */
.footnote-reader :deep(.footnotes) {
	margin-top: 3rem;
	padding-top: 1.25rem;
	border-top: 1px solid var(--color-hairline);
	color: var(--color-ink-soft);
	font-size: var(--text-sm);
	line-height: 1.6;
}
.footnote-reader :deep(.footnotes li) {
	border-radius: var(--radius-sm);
	scroll-margin-top: calc(var(--header-height) + 1.5rem);
}
.footnote-reader :deep(.footnotes li:focus:not(:focus-visible)) {
	outline: none;
}
.footnote-reader :deep(.footnotes li::marker) {
	font-weight: 600;
}
.footnote-reader :deep(.footnotes p) {
	font-size: inherit;
	line-height: inherit;
}
.footnote-reader :deep(.footnote-backref) {
	padding: 0 0.2em;
	border-radius: var(--radius-sm);
	color: var(--color-ink-faint);
	text-decoration: none;
}
.footnote-reader :deep(.footnote-backref:hover) {
	color: var(--color-river-deep);
}
.footnote-reader :deep(.footnote-backref sup) {
	font-size: 0.7em;
	line-height: 0;
}

/* The card. It sits under the site header, which is at 40. */
.footnote-card {
	position: absolute;
	top: 0;
	left: 0;
	z-index: 30;
	width: max-content;
	max-width: min(23rem, calc(100vw - 2rem));
	max-height: min(22rem, var(--room, 100vh));
	overflow-y: auto;
	overscroll-behavior: contain;
	border: 1px solid var(--color-hairline);
	border-radius: var(--radius-md);
	background: var(--color-paper);
	box-shadow:
		0 1px 2px oklch(0.302 0.038 158 / 0.08),
		0 10px 30px oklch(0.302 0.038 158 / 0.14);
	color: var(--color-ink);
	font-family: var(--font-reading);
	font-size: var(--text-sm);
	line-height: 1.55;
}
.footnote-note {
	display: grid;
	grid-template-columns: auto minmax(0, 1fr);
	gap: 0.7rem;
	padding: 0.8rem 1rem 0.85rem;
}
.footnote-number {
	color: var(--color-moss-deep);
	font-weight: 700;
}
.footnote-text {
	overflow-wrap: break-word;
}
.footnote-text :deep(a) {
	color: var(--color-river-deep);
	text-decoration: underline;
	text-decoration-color: oklch(0.52 0.078 222 / 0.4);
}
.footnote-text :deep(a:hover) {
	text-decoration-color: currentColor;
}
.footnote-text :deep(.footnote-ref) {
	font-size: 0.72em;
	line-height: 0;
}
.footnote-text :deep(* + :is(p, ul, ol, pre, blockquote)) {
	margin-top: 0.6em;
}
.footnote-text :deep(:is(ul, ol)) {
	padding-left: 1.3em;
	list-style: disc;
}
.footnote-text :deep(ol) {
	list-style: decimal;
}
.footnote-text :deep(code) {
	padding: 0.1em 0.35em;
	border-radius: var(--radius-sm);
	background: var(--color-sage);
	font-family: ui-monospace, 'SF Mono', Menlo, monospace;
	font-size: 0.86em;
}
.footnote-text :deep(pre) {
	padding: 0.6rem 0.75rem;
	border-radius: var(--radius-sm);
	background: var(--color-sage);
	overflow-x: auto;
}
.footnote-text :deep(pre code) {
	padding: 0;
	background: none;
}
.footnote-actions {
	position: sticky;
	bottom: 0;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0 0.25rem;
	border-top: 1px solid var(--color-hairline);
	background: var(--color-paper);
	color: var(--color-ink-soft);
	font-weight: 600;
}
.footnote-actions > * {
	padding: 0.7rem 0.75rem;
	line-height: 1.4;
	cursor: pointer;
}
.footnote-actions :focus-visible {
	outline-offset: -3px;
}

.footnote-enter-active {
	transition:
		opacity 0.16s var(--ease-out-quint),
		transform 0.16s var(--ease-out-quint);
}
.footnote-leave-active {
	transition: opacity 0.1s linear;
	pointer-events: none;
}
.footnote-enter-from {
	opacity: 0;
	transform: translateY(var(--from, 4px));
}
.footnote-leave-to {
	opacity: 0;
}
@media print {
	.footnote-card {
		display: none;
	}
}
</style>
