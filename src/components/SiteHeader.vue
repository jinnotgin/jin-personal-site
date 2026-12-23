<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import { nav } from '@/data/site'
import { HOME_TONE } from '@/data/tones'
import { chromeOverride, headerTone } from '@/lib/chrome'
import { callHome } from '@/lib/lastTuned'
import { whenPageShown } from '@/lib/pageSwap'
import { isUnder, quickNav } from '@/lib/siteNav'

const route = useRoute()
const router = useRouter()
const prefetchedRoutes = new Set<string>()
type RouteComponentLoader = () => Promise<unknown>

const isActive = (to: string) => isUnder(route.path, to)
const quick = computed(() => quickNav(route.path))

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

/* ---- The full menu, on phones ---- */

const menu = ref<HTMLDialogElement | null>(null)
const menuOpen = ref(false)

function openMenu() {
	menu.value?.showModal()
	menuOpen.value = true
}
const closeMenu = () => menu.value?.close()

/** Choosing the page already on screen changes no route, so close at once. */
function onMenuLink(to: string) {
	if (route.path === to) closeMenu()
}

// Stay up until the new page is in place, so the old one never flashes past.
watch(
	() => route.path,
	async () => {
		if (!menuOpen.value) return
		await whenPageShown(false)
		closeMenu()
	},
)

let wide: MediaQueryList | undefined
onMounted(() => {
	wide = window.matchMedia('(min-width: 721px)')
	wide.addEventListener('change', closeMenu)
})
onBeforeUnmount(() => wide?.removeEventListener('change', closeMenu))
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
					:class="{ 'nav-link--active': isActive(item.to) }"
					:aria-current="isActive(item.to) ? 'page' : undefined"
					@pointerenter="prefetchRoute(item.to)"
					@focus="prefetchRoute(item.to)"
				>
					{{ item.label }}
				</RouterLink>
			</nav>

			<!-- Phones: three links, and a menu with all of them. -->
			<nav class="quick" aria-label="Primary">
				<RouterLink
					v-for="item in quick"
					:key="item.to"
					:to="item.to"
					class="quick-link"
					:aria-current="isActive(item.to) ? 'page' : undefined"
				>
					<span>{{ item.label }}</span>
				</RouterLink>
				<button
					type="button"
					class="quick-link more"
					aria-haspopup="dialog"
					:aria-expanded="menuOpen"
					@click="openMenu"
				>
					More
					<svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true">
						<path d="M1.5 1.5 6 6l4.5-4.5" />
					</svg>
				</button>
			</nav>
		</div>

		<dialog
			ref="menu"
			class="menu"
			aria-label="Menu"
			:style="{ '--menu-bg': HOME_TONE.bg, '--menu-ink': HOME_TONE.ink }"
			@close="menuOpen = false"
		>
			<div class="menu-bar">
				<RouterLink
					to="/"
					class="wordmark"
					aria-label="Jin, home"
					@click="onMenuLink('/')"
					@click.exact="callHome"
				>
					Jin
				</RouterLink>
				<button type="button" class="quick-link" autofocus @click="closeMenu">
					Close
					<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
						<path d="m2 2 12 12M14 2 2 14" />
					</svg>
				</button>
			</div>
			<nav aria-label="All pages">
				<RouterLink
					v-for="item in nav"
					:key="item.to"
					:to="item.to"
					class="menu-link"
					:aria-current="isActive(item.to) ? 'page' : undefined"
					@click="onMenuLink(item.to)"
				>
					{{ item.label }}
				</RouterLink>
			</nav>
		</dialog>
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

/* Phones have no ticks, so a page's own dial or timeline is the only ruler on screen. */
.quick {
	display: none;
}
.quick-link {
	display: flex;
	align-items: center;
	gap: 0.45rem;
	min-width: 44px;
	min-height: 44px;
	justify-content: center;
	font-size: var(--text-base);
	font-weight: 600;
	text-decoration: none;
	cursor: pointer;
}
.quick-link span {
	/* Even above and below, so the words line up with “More”. */
	padding: calc(0.2rem + 3px) 0 0.2rem;
	border-bottom: 3px solid transparent;
}
.quick-link[aria-current] span {
	border-color: currentColor;
}
.quick-link svg {
	fill: none;
	stroke: currentColor;
	stroke-width: 2.5;
}

.menu {
	width: 100%;
	max-width: none;
	height: 100dvh;
	max-height: none;
	margin: 0;
	padding: 0 1.25rem 1.5rem;
	border: 0;
	background: var(--menu-bg);
	color: var(--menu-ink);
	overflow-y: auto;
	overscroll-behavior: contain;
}
.menu :focus-visible {
	outline-color: var(--menu-ink);
}
.menu-bar {
	display: flex;
	align-items: stretch;
	justify-content: space-between;
	height: var(--header-height);
	margin-bottom: 0.9rem;
}
.menu-link {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0.8rem 0;
	border-bottom: 2px solid currentColor;
	font-family: var(--font-display);
	font-size: 2.9rem;
	font-weight: 800;
	font-stretch: 75%;
	line-height: 1;
	letter-spacing: -0.02em;
	text-decoration: none;
}
.menu-link[aria-current]::after {
	content: '';
	width: 0.9rem;
	height: 0.9rem;
	border-radius: 50%;
	background: currentColor;
}

@media (max-width: 720px) {
	.bar {
		gap: 0.75rem;
		padding: 0 1.25rem;
	}
	.wordmark {
		font-size: 1.85rem;
	}
	.nav {
		display: none;
	}
	.quick {
		display: flex;
		gap: clamp(0.5rem, 24vw - 4.5rem, 1.4rem);
	}
}
@media (max-width: 359px) {
	.quick-link {
		min-width: 0;
		gap: 0.3rem;
		font-size: 0.9rem;
	}
}
</style>

<style>
/* The page behind the menu keeps its place. */
html:has(dialog.menu[open]) {
	overflow: hidden;
}
</style>
