<script setup lang="ts">
import { ref } from 'vue'
import { useHead } from '@unhead/vue'
import { apps } from '@/data/apps'
import { toneFor } from '@/data/tones'
import { toolsSeo } from '@/lib/seo'
import { trackAppOpened } from '@/lib/trackApp'

useHead(toolsSeo())

const active = ref(apps[0]!.slug)
</script>

<template>
	<div class="tools">
		<header class="page-head">
			<h1>I want to…</h1>
		</header>

		<ul class="wants">
			<li
				v-for="app in apps"
				:key="app.slug"
				class="want"
				:class="{ active: active === app.slug }"
				:style="{ '--app-bg': toneFor(app.slug).bg }"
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
			These are the public tools I built and keep running. For more of my work, including projects
			that aren’t open to the public,
			<RouterLink to="/projects" class="link">browse the Projects page</RouterLink>.
		</p>
	</div>
</template>

<style scoped>
.tools {
	padding: clamp(2rem, 4vw, 3.5rem) clamp(1.25rem, 4vw, 3.5rem) clamp(3rem, 6vw, 5rem);
}
.page-head {
	margin-bottom: clamp(0.75rem, 1.5vw, 1.25rem);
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
	color: var(--color-ink-soft);
	font-weight: 600;
}
.more {
	display: flex;
	flex-wrap: wrap;
	gap: 0 1rem;
	margin: 0.4rem 0 0 5.3rem;
	font-size: var(--text-sm);
	color: var(--color-ink-soft);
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
	background: var(--app-bg);
}
.shot {
	position: absolute;
	top: 11%;
	left: 11%;
	width: calc(89% + 1px);
	height: 89%;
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
	.words {
		transition: opacity 0.2s var(--ease-out-quint);
	}
	.wants:has(.want:hover, .want:focus-within) .want:not(.active) .words {
		opacity: 0.6;
	}
	.open:is(:hover, :focus-visible) .line {
		text-decoration: underline;
		text-decoration-thickness: 0.07em;
		text-underline-offset: 0.09em;
	}
}

/* Without room for a stage, each app brings its own. */
@media (max-width: 860px) {
	.wants {
		padding: 0;
	}
	.want {
		padding: 1rem 0 2.25rem;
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
}
@media (prefers-reduced-motion: reduce) {
	.active .panel,
	.words {
		transition: none;
	}
}
.rest {
	margin-top: clamp(2.5rem, 5vw, 4rem);
	max-width: 62ch;
	color: var(--color-ink-soft);
}
</style>
