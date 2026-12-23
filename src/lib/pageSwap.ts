import type { Router } from 'vue-router'
import { chromeHeld, headerTone } from '@/lib/chrome'

/**
 * Swaps the header, the page and the scroll position in one frame. The route
 * changes before the new page can be drawn, so the header keeps its old
 * colours, and scrolling waits, until App.vue reports the page is in place.
 */
let shown = Promise.resolve()
let ready = Promise.resolve()
let markShown = () => {}
let markReady = () => {}

export function installPageSwap(router: Router) {
	router.afterEach((to, from, failure) => {
		if (failure || to.path === from.path || !from.matched.length) return
		// Already waiting means the header still wears the page on screen.
		if (chromeHeld.value === undefined) chromeHeld.value = headerTone(from)
		// Let go of anything still waiting on a page that will now never show.
		markShown()
		markReady()
		shown = new Promise((resolve) => (markShown = resolve))
		ready = new Promise((resolve) => (markReady = resolve))
	})
}

/** The new page is slow, so a placeholder is on screen. */
export function pageLoading() {
	chromeHeld.value = null
	markShown()
}

/** The new page is on screen. */
export function pageReady() {
	chromeHeld.value = undefined
	markShown()
	markReady()
}

/** With `complete`, waits past the placeholder for the page itself. */
export const whenPageShown = (complete: boolean) => (complete ? ready : shown)
