<script setup lang="ts">
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import { apps } from '@/data/apps'
import { toolsSeo } from '@/lib/seo'
import { trackAppOpened } from '@/lib/trackApp'

useHead(toolsSeo())

const active = ref(apps[0]?.slug)
</script>

<template>
	<div class="shell">
		<header class="page-head">
			<h1>I want to…</h1>
		</header>

		<ul class="wants">
			<li
				v-for="app in apps"
				:key="app.slug"
				class="want"
				:class="{ active: active === app.slug }"
				:style="{ '--app': app.color }"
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
						class="link"
						:aria-label="`How I built ${app.name}`"
						>How I built it</RouterLink
					>
					<span v-if="app.note">{{ app.note }}</span>
				</p>
			</li>
		</ul>

		<p class="rest">
			I built these and keep them running. They all open in your browser. PromptPal and my other
			workplace tools aren’t open to the public, but you can
			<RouterLink to="/projects" class="link">read about them in Projects</RouterLink>.
		</p>
	</div>
</template>

<style scoped>
.page-head {
	margin-bottom: clamp(1.75rem, 3.5vw, 2.75rem);
}
.wants {
	position: relative;
	margin: 0;
	padding: 0 52% 0 0;
	list-style: none;
}
.want {
	padding: 0.85rem 0;
}
.open {
	display: flex;
	align-items: center;
	gap: 1.1rem;
	color: var(--color-ink);
	text-decoration: none;
}
.app-icon {
	flex: none;
	width: 3.5rem;
	height: auto;
	aspect-ratio: 1;
}
.line {
	display: block;
	font-family: var(--font-display);
	font-size: clamp(1.6rem, 0.9rem + 1.55vw, 2.2rem);
	font-weight: 700;
	line-height: 1.1;
	letter-spacing: -0.02em;
	text-wrap: balance;
}
.name {
	display: block;
	margin-top: 0.3rem;
	color: var(--color-ink-soft);
}
.more {
	display: flex;
	flex-wrap: wrap;
	gap: 0 1rem;
	margin: 0.2rem 0 0 4.6rem;
	font-size: var(--text-sm);
	color: var(--color-ink-soft);
}

.stage {
	position: absolute;
	inset: 0 0 0 52%;
}
.panel {
	position: sticky;
	top: 5.5rem;
	display: block;
	height: min(36rem, 100svh - 7rem);
	min-height: 22rem;
	overflow: hidden;
	background: var(--app);
	border-radius: var(--radius-lg);
}
.shot {
	position: absolute;
	left: 11%;
	top: 11%;
	width: calc(89% + 1px);
	height: 89%;
	object-fit: cover;
	object-position: left top;
	border-top-left-radius: var(--radius-lg);
}

/* Beside the list there is one stage, showing the app being considered. */
@media (min-width: 861px) {
	.stage {
		visibility: hidden;
	}
	.panel {
		clip-path: inset(100% 0 0 0 round var(--radius-lg));
	}
	.active .stage {
		z-index: 1;
		visibility: visible;
	}
	.active .panel {
		clip-path: inset(0 round var(--radius-lg));
		transition: clip-path 0.45s var(--ease-out-quint);
	}
	.wants:has(.want:hover, .want:focus-within) .want:not(.active) .words {
		opacity: 0.6;
	}
	.words {
		transition: opacity 0.2s var(--ease-out-quint);
	}
}

/* Without room for a stage beside the list, each app brings its own. */
@media (max-width: 860px) {
	.wants {
		padding: 0;
	}
	.want {
		padding: 0 0 2.75rem;
	}
	.open {
		flex-wrap: wrap;
		gap: 1rem;
	}
	.words {
		flex: 1;
	}
	.line {
		font-size: 1.6rem;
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
		height: clamp(15rem, 52vw, 26rem);
		min-height: 0;
	}
	.more {
		margin-left: 4.5rem;
	}
}
@media (prefers-reduced-motion: reduce) {
	.active .panel,
	.words {
		transition: none;
	}
}

.rest {
	margin: clamp(2.5rem, 5vw, 4rem) 0 0;
	max-width: 62ch;
	color: var(--color-ink-soft);
}
</style>
