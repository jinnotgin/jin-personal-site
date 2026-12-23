<script setup lang="ts">
import { ref } from 'vue'
import posthog from 'posthog-js'
import { shelf } from '@/data/shelf'
import type { ShelfItem } from '@/data/types'

function trackShelfClick(title: string, kind: ShelfItem['kind']) {
	posthog.capture('shelf_item_clicked', { item_title: title, item_kind: kind })
}

const labels: Record<ShelfItem['kind'], string> = {
	book: 'Book',
	idea: 'Idea I keep using',
	person: 'Person I learn from',
	place: 'Place',
}

/** Spine colours and heights, set by hand so neighbours differ. */
const spines = [
	{ bg: '#1d3a2c', ink: '#e8f0d6', tall: 100 },
	{ bg: '#ffcf3f', ink: '#33203f', tall: 88 },
	{ bg: '#c62f2a', ink: '#fff3e6', tall: 94 },
	{ bg: '#b5dcef', ink: '#143a56', tall: 84 },
	{ bg: '#4a4cd8', ink: '#f1f1ff', tall: 97 },
	{ bg: '#f7a8c4', ink: '#4a0f2b', tall: 90 },
	{ bg: '#17110f', ink: '#ff6f52', tall: 100 },
	{ bg: '#c3d63f', ink: '#2c3305', tall: 86 },
	{ bg: '#0a4a57', ink: '#d0f4f6', tall: 95 },
	{ bg: '#f2a541', ink: '#3b1d05', tall: 89 },
	{ bg: '#2a1a45', ink: '#c5fb6b', tall: 98 },
]

const open = ref(0)
</script>

<template>
	<div class="shelf-page">
		<header class="page-head">
			<h1>Things that shaped how I think</h1>
			<p class="lede">Books, people, and ideas I keep coming back to. Pull one out.</p>
		</header>

		<ul class="shelf">
			<li
				v-for="(item, i) in shelf"
				:key="item.title"
				class="item"
				:class="{ 'is-open': open === i }"
				:style="{
					'--bg': spines[i % spines.length]!.bg,
					'--ink': spines[i % spines.length]!.ink,
					'--tall': `${spines[i % spines.length]!.tall}%`,
				}"
			>
				<button
					type="button"
					class="spine"
					:aria-expanded="open === i"
					:aria-controls="`shelf-${i}`"
					@click="open = i"
				>
					<span class="spine-title display">{{ item.title }}</span>
				</button>
				<div :id="`shelf-${i}`" class="inside" :inert="open !== i">
					<div class="inside-page">
						<p class="kind">{{ labels[item.kind] }}</p>
						<p class="note">{{ item.note }}</p>
						<p v-if="item.by" class="by">{{ item.by }}</p>
						<a
							:href="item.href"
							target="_blank"
							rel="noreferrer"
							class="visit"
							@click="trackShelfClick(item.title, item.kind)"
							>Look it up ↗<span class="sr"> {{ item.title }}</span></a
						>
					</div>
				</div>
			</li>
		</ul>
	</div>
</template>

<style scoped>
.shelf-page {
	padding-top: clamp(2rem, 4vw, 3.5rem);
}
.page-head {
	margin-inline: clamp(1.25rem, 4vw, 3.5rem);
}
.page-head h1 {
	max-width: 14ch;
}
.shelf {
	display: flex;
	align-items: flex-end;
	height: clamp(27rem, 68svh, 42rem);
	padding: 0 clamp(1.25rem, 4vw, 3.5rem);
	border-bottom: 1.1rem solid var(--color-ink);
}
.item {
	display: flex;
	flex: 0 1 5.4rem;
	min-width: 0;
	height: var(--tall);
	background: var(--bg);
	color: var(--ink);
	overflow: hidden;
	transition:
		flex-grow 0.55s var(--ease-out-quint),
		height 0.55s var(--ease-out-quint);
}
.item.is-open {
	flex-grow: 1;
	flex-shrink: 0;
	flex-basis: 25rem;
	height: 100%;
}
.item:not(.is-open):hover {
	height: calc(var(--tall) + 3%);
}
.spine {
	flex: 0 0 min(100%, 5.4rem);
	display: flex;
	align-items: center;
	justify-content: flex-start;
	padding: 1.2rem 0;
	writing-mode: vertical-rl;
	text-orientation: sideways;
	text-align: left;
	cursor: pointer;
}
.is-open .spine {
	flex-basis: 5.4rem;
	cursor: default;
}
.spine:focus-visible,
.visit:focus-visible {
	outline-color: var(--ink);
	outline-offset: -6px;
}
.spine-title {
	font-size: clamp(1.6rem, 1rem + 1.3vw, 2.5rem);
	line-height: 0.95;
}
.inside {
	flex: 1;
	min-width: 0;
	overflow: hidden;
	opacity: 0;
	transition: opacity 0.3s ease;
}
.is-open .inside {
	opacity: 1;
	transition-delay: 0.15s;
}
.inside-page {
	display: flex;
	flex-direction: column;
	min-width: 19rem;
	height: 100%;
	padding: 1.4rem 2rem 1.6rem 1rem;
}
.kind,
.by {
	font-weight: 600;
}
.note {
	margin: auto 0;
	max-width: 24ch;
	font-family: var(--font-serif);
	font-size: clamp(1.4rem, 1rem + 1.3vw, 2.3rem);
	font-style: italic;
	line-height: 1.25;
}
.visit {
	align-self: flex-start;
	display: inline-flex;
	align-items: center;
	min-height: 44px;
	font-weight: 700;
	text-decoration: underline;
	text-decoration-thickness: 2px;
	text-underline-offset: 0.25em;
}
.sr {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
}

/* On narrow screens the books lie in a stack and open downwards. */
@media (max-width: 900px) {
	.shelf {
		flex-direction: column;
		align-items: stretch;
		height: auto;
	}
	.item,
	.item.is-open,
	.item:not(.is-open):hover {
		display: block;
		flex: none;
		width: var(--tall);
		height: auto;
	}
	.item.is-open {
		width: 100%;
	}
	.spine {
		width: 100%;
		min-height: 3.6rem;
		padding: 0.8rem 1rem;
		writing-mode: horizontal-tb;
	}
	.inside {
		display: grid;
		grid-template-rows: 0fr;
		transition:
			grid-template-rows 0.45s var(--ease-out-quint),
			opacity 0.3s ease;
	}
	.is-open .inside {
		grid-template-rows: 1fr;
	}
	.inside-page {
		min-width: 0;
		min-height: 0;
		height: auto;
		padding: 0 1rem;
		overflow: hidden;
	}
	.note {
		max-width: none;
		margin: 1rem 0 1.2rem;
	}
	.visit {
		margin-bottom: 0.8rem;
	}
}
</style>
