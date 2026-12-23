<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useHead } from '@unhead/vue'
import { apps } from '@/data/apps'
import { toneFor } from '@/data/tones'
import { chromeOverride } from '@/lib/chrome'
import { toolsSeo } from '@/lib/seo'
import { trackAppOpened } from '@/lib/trackApp'

useHead(toolsSeo())

const active = ref(apps[0]!.slug)
const tone = computed(() => toneFor(active.value))

/** The page and the header take the colours of the app being considered. */
watch(active, () => {
	chromeOverride.value = { ...tone.value, ease: true }
})
onBeforeUnmount(() => {
	chromeOverride.value = null
})
</script>

<template>
	<div class="tools" :style="{ '--bg': tone.bg, '--ink': tone.ink }">
		<header class="page-head">
			<h1>I want to…</h1>
		</header>

		<ul class="wants">
			<li
				v-for="app in apps"
				:key="app.slug"
				class="want"
				:class="{ active: active === app.slug }"
				:style="{ '--app-bg': toneFor(app.slug).bg, '--app-ink': toneFor(app.slug).ink }"
				@pointerenter="active = app.slug"
				@focusin="active = app.slug"
			>
				<a
					:href="app.url"
					target="_blank"
					rel="noopener"
					class="open"
					@click="trackAppOpened(app, 'tools')"
				>
					<img :src="app.icon" alt="" width="56" height="56" class="app-icon" />
					<span class="words">
						<span class="line">{{ app.want }}</span>
						<span class="name">with {{ app.name }}&nbsp;↗</span>
					</span>
					<span class="stage" aria-hidden="true">
						<span class="panel">
							<img :src="app.shot" alt="" width="1100" height="1300" class="shot" />
						</span>
					</span>
				</a>
				<p class="more">
					<RouterLink
						:to="`/projects/${app.slug}`"
						class="making"
						:aria-label="`How I built ${app.name}`"
						>How I built it</RouterLink
					>
					<span v-if="app.note">{{ app.note }}</span>
				</p>
			</li>
		</ul>

		<p class="rest">
			These are the public tools I built and keep running. For more of my work, including projects
			that aren’t open to the public,
			<RouterLink to="/projects" class="making">browse the Projects page</RouterLink>.
		</p>
	</div>
</template>

<style scoped>
.tools {
	padding: clamp(2rem, 4vw, 3.5rem) clamp(1.25rem, 4vw, 3.5rem) clamp(3rem, 6vw, 5rem);
	margin-bottom: calc(-1 * clamp(4rem, 9vw, 8rem));
	background: var(--bg);
	color: var(--ink);
	transition:
		background-color 0.45s var(--ease-out-quint),
		color 0.45s var(--ease-out-quint);
}
.tools :focus-visible {
	outline-color: currentColor;
}
.page-head {
	margin-bottom: clamp(0.75rem, 1.5vw, 1.25rem);
}
.page-head h1 {
	color: inherit;
}
.wants {
	position: relative;
	padding-right: 46%;
}
.want {
	padding: clamp(1.2rem, 2vw, 1.75rem) 0;
}
.open {
	display: flex;
	align-items: center;
	gap: 1.3rem;
	text-decoration: none;
}
.app-icon {
	flex: none;
	width: 4rem;
	height: auto;
	aspect-ratio: 1;
}
.line {
	display: block;
	font-family: var(--font-display);
	font-size: clamp(2rem, 0.7rem + 2.7vw, 3.9rem);
	font-weight: 800;
	font-stretch: 75%;
	line-height: 0.95;
	letter-spacing: -0.02em;
	text-wrap: balance;
}
.name {
	display: block;
	margin-top: 0.6rem;
	font-weight: 600;
}
.more {
	display: flex;
	flex-wrap: wrap;
	gap: 0 1rem;
	margin: 0.4rem 0 0 5.3rem;
	font-size: var(--text-sm);
}
.making {
	text-decoration: underline;
	text-decoration-thickness: 2px;
	text-underline-offset: 0.25em;
}
.stage {
	position: absolute;
	inset: 0 0 0 58%;
}
.panel {
	position: sticky;
	top: calc(var(--header-height) + 1.5rem);
	display: block;
	height: min(42rem, 100svh - var(--header-height) - 3rem);
	min-height: 22rem;
	overflow: hidden;
	border: 3px solid var(--app-ink);
}
.shot {
	width: 100%;
	height: 100%;
	object-fit: cover;
	object-position: left top;
}

/* Beside the list there is one stage, showing the app being considered. */
@media (min-width: 861px) {
	.stage {
		visibility: hidden;
	}
	.panel {
		clip-path: inset(100% 0 0 0);
	}
	.active .stage {
		z-index: 1;
		visibility: visible;
	}
	.active .panel {
		clip-path: inset(0);
		transition: clip-path 0.45s var(--ease-out-quint);
	}
	.active .line {
		text-decoration: underline;
		text-decoration-thickness: 0.07em;
		text-underline-offset: 0.09em;
	}
}

/* Without room for a stage, each app fills the width in its own colours. */
@media (max-width: 860px) {
	.tools {
		padding: 0;
	}
	.page-head {
		margin: 0;
		padding: 2rem 1.25rem 0;
	}
	.wants {
		padding: 0;
	}
	.want {
		padding: 1.75rem 1.25rem 2.5rem;
		background: var(--app-bg);
		color: var(--app-ink);
	}
	.open {
		flex-wrap: wrap;
		gap: 1.1rem;
	}
	.words {
		flex: 1;
	}
	.stage {
		position: relative;
		inset: auto;
		order: -1;
		flex: 0 0 100%;
	}
	.panel {
		position: relative;
		top: auto;
		height: clamp(17rem, 78vw, 34rem);
		min-height: 0;
	}
	.more {
		margin-top: 0.8rem;
		margin-left: 5.1rem;
	}
	.rest {
		padding: 2.5rem 1.25rem 3rem;
		background: var(--color-paper);
		color: var(--color-ink);
	}
}
@media (prefers-reduced-motion: reduce) {
	.active .panel,
	.tools {
		transition: none;
	}
}
@media (min-width: 861px) {
	.rest {
		margin-top: clamp(2.5rem, 5vw, 4rem);
		max-width: 62ch;
	}
}
</style>
