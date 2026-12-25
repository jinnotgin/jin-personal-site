import type { Router } from 'vue-router'

type ContentLoaders = Record<string, (slug: string) => Promise<unknown>>

/**
 * Starts loading a page when one of its links is hovered, touched or focused.
 * `content` loads what a page shows, keyed by route name.
 */
export function installLinkPrefetch(router: Router, content: ContentLoaders) {
	const started = new Set<string>()

	const prefetch = (event: Event) => {
		const link = event.target instanceof Element ? event.target.closest('a[href]') : null
		if (!(link instanceof HTMLAnchorElement)) return
		if (link.origin !== window.location.origin || link.target || link.hasAttribute('download')) return

		const path = link.pathname
		if (started.has(path) || path === router.currentRoute.value.path) return
		const route = router.resolve(path)
		if (route.name === 'not-found') return
		started.add(path)

		const loads = route.matched
			.flatMap((record) => Object.values(record.components ?? {}))
			// Views are lazy functions until the router has loaded them.
			.filter((component) => typeof component === 'function')
			.map((load) => (load as () => Promise<unknown>)())
		const loadContent = content[String(route.name)]
		if (loadContent) loads.push(loadContent(String(route.params.slug)))

		// A failed guess stays silent; the click itself reports real errors.
		Promise.all(loads).catch(() => started.delete(path))
	}

	document.addEventListener('pointerover', prefetch, { passive: true })
	document.addEventListener('focusin', prefetch)

	return () => {
		document.removeEventListener('pointerover', prefetch)
		document.removeEventListener('focusin', prefetch)
	}
}
