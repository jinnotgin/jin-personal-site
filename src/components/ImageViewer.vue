<script setup lang="ts">
import { onMounted, onUpdated, ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'

/** Opens any content image inside the slot larger, over the page. Linked images keep their link. */

interface LargeImage {
	src: string
	alt: string
	width?: string
	height?: string
	sources: { type: string; srcset: string }[]
	caption: string
	/** Sizes the viewer to the image, and never smaller than it was on the page. */
	size: Record<string, string>
}

const route = useRoute()
const content = useTemplateRef<HTMLElement>('content')
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const large = ref<LargeImage | null>(null)

/** Most images arrive as rendered markdown, so they are made clickable in place. */
function markImages() {
	for (const img of content.value?.querySelectorAll<HTMLImageElement>('img.content-image') ?? []) {
		if (img.closest('a')) continue
		img.dataset.zoom = ''
		img.tabIndex = 0
		img.setAttribute('role', 'button')
		img.setAttribute('aria-haspopup', 'dialog')
		img.setAttribute('aria-label', img.alt ? `View larger image: ${img.alt}` : 'View larger image')
	}
}
onMounted(markImages)
onUpdated(markImages)

/** Footnote marks stay behind, as they lead somewhere under the viewer. */
function captionOf(img: HTMLImageElement) {
	const caption = img.closest('figure')?.querySelector('figcaption')?.cloneNode(true) as
		| HTMLElement
		| undefined
	caption?.querySelectorAll('.footnote-ref').forEach((mark) => mark.remove())
	return caption?.innerHTML ?? ''
}

function open(event: Event) {
	const img = (event.target as Element).closest<HTMLImageElement>('img[data-zoom]')
	if (!img) return
	event.preventDefault()
	const width = Number(img.getAttribute('width')) || img.naturalWidth
	const height = Number(img.getAttribute('height')) || img.naturalHeight
	large.value = {
		src: img.getAttribute('src') ?? '',
		alt: img.alt,
		width: img.getAttribute('width') ?? undefined,
		height: img.getAttribute('height') ?? undefined,
		sources: [...(img.closest('picture')?.querySelectorAll('source') ?? [])].map((s) => ({
			type: s.type,
			srcset: s.srcset,
		})),
		caption: captionOf(img),
		size: {
			'--on-page': `${img.getBoundingClientRect().width}px`,
			...(width && height ? { '--own': `${width}px`, '--ratio': String(width / height) } : {}),
		},
	}
	dialog.value?.showModal()
}

const close = () => dialog.value?.close()

function onDialogClick(event: MouseEvent) {
	if (!(event.target as Element).closest('.frame, .caption')) close()
}

watch(() => route.path, close)
</script>

<template>
	<div
		ref="content"
		class="viewer-content"
		@click="open"
		@keydown.enter="open"
		@keydown.space="open"
	>
		<slot />
	</div>

	<dialog
		ref="dialog"
		class="image-viewer"
		aria-label="Larger image"
		@click="onDialogClick"
		@close="large = null"
	>
		<div v-if="large" class="viewer" :style="large.size">
			<div class="bar">
				<!-- Copied from the caption already on the page -->
				<p v-if="large.caption" class="caption" v-html="large.caption"></p>
				<!-- The image already says this to screen readers -->
				<p v-else class="caption" aria-hidden="true">{{ large.alt }}</p>
				<button type="button" class="close" aria-label="Close" title="Close" autofocus>
					<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
						<path d="m2 2 12 12M14 2 2 14" />
					</svg>
				</button>
			</div>
			<div class="frame">
				<picture>
					<source
						v-for="source in large.sources"
						:key="source.type"
						:type="source.type"
						:srcset="source.srcset"
						sizes="100vw"
					/>
					<img :src="large.src" :alt="large.alt" :width="large.width" :height="large.height" />
				</picture>
			</div>
		</div>
	</dialog>
</template>

<style scoped>
.viewer-content {
	display: contents;
}
.viewer-content :deep(img[data-zoom]) {
	cursor: zoom-in;
}

.image-viewer {
	--side: clamp(0.75rem, 4vw, 3.5rem);
	/* Height kept for the caption, Close and the space around them */
	--around: 7.5rem;
	width: 100%;
	max-width: none;
	height: 100dvh;
	max-height: none;
	margin: 0;
	padding: 1rem var(--side) 2rem;
	border: 0;
	background: transparent;
	color: white;
	overflow: hidden;
}
.image-viewer[open] {
	display: grid;
	place-items: center;
}
.image-viewer::backdrop {
	background: rgb(0 0 0 / 0.8);
	backdrop-filter: blur(6px);
}
/* As wide as the image, so the caption and Close line up with its edges. */
.viewer {
	display: flex;
	flex-direction: column;
	width: min(
		100%,
		max(var(--on-page), min(var(--own, 100vw), (100dvh - var(--around)) * var(--ratio, 1.5)))
	);
	min-height: 0;
	max-height: calc(100dvh - 3rem);
}
.bar {
	display: flex;
	flex: none;
	align-items: flex-end;
	justify-content: space-between;
	gap: 1rem;
}
.caption {
	margin: 0;
	padding-block: 0.7rem;
	font-size: var(--text-sm);
	line-height: 1.5;
}
.caption :deep(a) {
	text-decoration: underline;
}
.close {
	display: grid;
	flex: none;
	place-items: center;
	width: 44px;
	height: 44px;
	margin-right: -0.5rem;
	cursor: pointer;
}
.close:focus-visible {
	outline-color: currentColor;
}
.close svg {
	fill: none;
	stroke: currentColor;
	stroke-width: 2;
}
/* A very tall image scrolls in here rather than shrinking to fit. */
.frame {
	min-height: 0;
	border-radius: var(--radius-md);
	background: var(--color-paper);
	overflow: auto;
	overscroll-behavior: contain;
}
.frame img {
	display: block;
	width: 100%;
	height: auto;
}

/* On a phone: Close above the image, caption centred below it. */
@media (max-width: 640px) {
	.image-viewer {
		--around: 11rem;
	}
	.bar {
		display: contents;
	}
	.close {
		order: -1;
		align-self: flex-end;
	}
	.caption {
		flex: none;
		order: 1;
		text-align: center;
		text-wrap: balance;
	}
}
</style>

<style>
/* The page behind the viewer holds still. */
html:has(dialog.image-viewer[open]) {
	overflow: hidden;
}
</style>
