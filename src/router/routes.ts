import { whenPageShown } from '@/lib/pageSwap'
import type { RouteRecordRaw, Router, RouterScrollBehavior } from 'vue-router'

const scrollPositions = new Map<string, { left: number; top: number }>()
const installedScrollRouters = new WeakSet<Router>()

function isWritingIndexQueryNavigation(to: { name?: unknown; fullPath: string }, from: { name?: unknown; fullPath: string }) {
	return to.name === 'writing' && from.name === 'writing' && to.fullPath !== from.fullPath
}

export function installScrollPositionStore(router: Router) {
	if (typeof window === 'undefined') return
	if (installedScrollRouters.has(router)) return
	installedScrollRouters.add(router)

	if ('scrollRestoration' in window.history) {
		window.history.scrollRestoration = 'manual'
	}

	router.beforeEach((_to, from) => {
		scrollPositions.set(from.fullPath, {
			left: window.scrollX,
			top: window.scrollY,
		})
	})
}

export const routes: RouteRecordRaw[] = [
	{
		path: '/',
		name: 'home',
		component: () => import('@/views/HomeView.vue'),
		meta: { title: 'Jin - Applied innovation that shapes digital and human systems' },
	},
	{
		path: '/projects',
		name: 'projects',
		component: () => import('@/views/ProjectListView.vue'),
		meta: { title: 'Projects - Jin' },
	},
	{
		// Renamed in October 2026. public/_redirects covers direct visits.
		path: '/projects/promptpal-transcribe',
		redirect: '/projects/shhsaid',
	},
	{
		path: '/projects/:slug',
		name: 'project',
		component: () => import('@/views/ProjectDetailView.vue'),
		meta: { title: 'Projects - Jin' },
	},
	{
		path: '/tools',
		name: 'tools',
		component: () => import('@/views/ToolsView.vue'),
		meta: { title: 'Tools - Jin' },
	},
	{
		path: '/tools/:slug',
		redirect: (to) => `/projects/${to.params.slug}`,
	},
	{
		path: '/workbench',
		redirect: '/projects',
	},
	{
		path: '/workbench/:slug',
		redirect: (to) => `/projects/${to.params.slug}`,
	},
	{
		path: '/writing',
		name: 'writing',
		component: () => import('@/views/WritingListView.vue'),
		meta: { title: 'Writing - Jin' },
	},
	{
		path: '/writing/:slug',
		name: 'post',
		component: () => import('@/views/WritingDetailView.vue'),
		meta: { title: 'Writing - Jin' },
	},
	{
		path: '/journey',
		name: 'journey',
		component: () => import('@/views/JourneyView.vue'),
		meta: { title: 'Journey - Jin' },
	},
	{
		path: '/shelf',
		name: 'shelf',
		component: () => import('@/views/ShelfView.vue'),
		meta: { title: 'Shelf - Jin' },
	},
	{
		path: '/contact',
		name: 'contact',
		component: () => import('@/views/ContactView.vue'),
		meta: { title: 'Contact - Jin' },
	},
	{
		path: '/:pathMatch(.*)*',
		name: 'not-found',
		component: () => import('@/views/NotFoundView.vue'),
		meta: { title: 'Not found - Jin' },
	},
]

export const scrollBehavior: RouterScrollBehavior = async (to, from, savedPosition) => {
	if (isWritingIndexQueryNavigation(to, from)) {
		return { el: '.filters', top: 112, behavior: 'auto' }
	}

	await whenPageShown(Boolean(savedPosition || to.hash))

	if (savedPosition) {
		const rememberedPosition = scrollPositions.get(to.fullPath)
		return rememberedPosition ?? savedPosition
	}

	if (to.hash) {
		// The router ignores scroll-margin-top, which keeps targets clear of pinned bars.
		const target = document.getElementById(decodeURIComponent(to.hash.slice(1)))
		const top = target ? parseFloat(getComputedStyle(target).scrollMarginTop) || 0 : 0
		return { el: to.hash, top, behavior: 'auto' }
	}

	return { top: 0, left: 0, behavior: 'auto' }
}
