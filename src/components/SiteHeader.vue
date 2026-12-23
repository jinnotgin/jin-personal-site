<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import { nav } from '@/data/site'
import { chromeOverride, headerTone } from '@/lib/chrome'
import { callHome } from '@/lib/lastTuned'

const route = useRoute()
const router = useRouter()
const prefetchedRoutes = new Set<string>()
type RouteComponentLoader = () => Promise<unknown>

const activePath = computed(() => route.path.replace(/\/$/, '') || '/')

const isActiveNavItem = (to: string) => {
	const target = to.replace(/\/$/, '') || '/'
	if (target === '/') return activePath.value === '/'
	return activePath.value === target || activePath.value.startsWith(`${target}/`)
}

const prefetchRoute = (to: RouteLocationRaw) => {
	const resolved = router.resolve(to)
	if (prefetchedRoutes.has(resolved.fullPath)) return

	prefetchedRoutes.add(resolved.fullPath)

	for (const record of resolved.matched) {
		const components = record.components ?? {}

		for (const component of Object.values(components)) {
			if (typeof component === 'function') {
				void (component as RouteComponentLoader)()
			}
		}
	}
}

const tone = computed(() => headerTone(route))
</script>

<template>
	<header
		class="site-header"
		:class="{ 'is-toned': tone, 'is-easing': chromeOverride?.ease }"
		:style="tone ? { '--chrome-bg': tone.bg, '--chrome-ink': tone.ink } : undefined"
	>
		<div class="bar">
			<RouterLink
				to="/"
				class="wordmark"
				aria-label="Jin, home"
				@pointerenter="prefetchRoute('/')"
				@focus="prefetchRoute('/')"
				@click.exact="callHome"
			>
				Jin
			</RouterLink>

			<nav class="nav" aria-label="Primary">
				<RouterLink
					v-for="item in nav"
					:key="item.to"
					:to="item.to"
					class="nav-link"
					:class="{ 'nav-link--active': isActiveNavItem(item.to) }"
					:aria-current="isActiveNavItem(item.to) ? 'page' : undefined"
					@pointerenter="prefetchRoute(item.to)"
					@focus="prefetchRoute(item.to)"
				>
					{{ item.label }}
				</RouterLink>
			</nav>
		</div>
	</header>
</template>

<style scoped>
.site-header {
	--chrome-bg: var(--color-paper);
	--chrome-ink: var(--color-ink);
	position: sticky;
	top: 0;
	z-index: 40;
	background: var(--chrome-bg);
	color: var(--chrome-ink);
}
/* Keeps step with a page that eases between its own colours. */
.is-easing {
	transition:
		background-color 0.45s var(--ease-out-quint),
		color 0.45s var(--ease-out-quint);
}
.site-header :focus-visible {
	outline-color: var(--chrome-ink);
}
.bar {
	display: flex;
	align-items: stretch;
	justify-content: space-between;
	gap: 1.5rem;
	height: var(--header-height);
	padding: 0 clamp(1.25rem, 4vw, 3.5rem);
}
.wordmark {
	display: inline-flex;
	align-items: center;
	font-family: var(--font-display);
	font-size: 2.1rem;
	font-weight: 800;
	font-stretch: 75%;
	letter-spacing: -0.02em;
	text-decoration: none;
}
/* The nav is a short dial: fine ticks along its foot, and a needle on this page. */
.nav {
	display: flex;
	background: repeating-linear-gradient(to right, currentColor 0 1px, transparent 1px 9px) left
		bottom / 100% 0.38rem no-repeat;
}
.nav-link {
	position: relative;
	display: flex;
	align-items: center;
	padding: 0 clamp(0.7rem, 1.35vw, 1.25rem);
	font-size: var(--text-base);
	font-weight: 600;
	text-decoration: none;
}
.nav-link::after {
	content: '';
	position: absolute;
	bottom: 0;
	left: 50%;
	width: 4px;
	height: 1.1rem;
	margin-left: -2px;
	background: currentColor;
	transform: scaleY(0);
	transform-origin: bottom;
	transition: transform 0.32s var(--ease-out-quint);
}
.nav-link:hover::after {
	transform: scaleY(0.62);
}
.nav-link--active::after {
	transform: scaleY(1);
}

@media (max-width: 720px) {
	.bar {
		flex-direction: column;
		gap: 0;
		padding: 0 1.25rem;
	}
	.wordmark {
		flex: 0 0 2.9rem;
		align-self: flex-start;
		font-size: 1.85rem;
	}
	.nav {
		flex: 1;
		justify-content: space-between;
		overflow-x: auto;
		scrollbar-width: none;
	}
	.nav::-webkit-scrollbar {
		display: none;
	}
	.nav-link {
		min-height: 44px;
		padding: 0 0.3rem 0.35rem;
		font-size: 0.95rem;
	}
	.nav-link:first-child {
		padding-left: 0;
	}
	.nav-link:last-child {
		padding-right: 0;
	}
	.nav-link::after {
		height: 0.8rem;
	}
}
</style>
