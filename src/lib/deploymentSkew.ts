import type { Router } from 'vue-router'

/**
 * A tab opened before a deployment asks for files that no longer exist. Loading
 * the wanted page from the server again brings the new version.
 */
const RELOADED_AT_KEY = 'jin:skew-reloaded-at'
/** One reload per minute, so a file that stays missing cannot cause a loop. */
const RELOAD_GAP = 60_000

interface SkewRecoveryOptions {
	load: (path: string) => void
	sessionStorage: Pick<Storage, 'getItem' | 'setItem'>
	onReload?: () => void
	now?: () => number
	isOnline?: () => boolean
}

export function createSkewRecovery({
	load,
	sessionStorage,
	onReload,
	now = Date.now,
	isOnline = () => navigator.onLine,
}: SkewRecoveryOptions) {
	const failures = new WeakSet<object>()
	let sawFailure = false

	function reload(path: string) {
		const last = Number(sessionStorage.getItem(RELOADED_AT_KEY) ?? 0)
		if (!isOnline() || now() - last < RELOAD_GAP) return false

		sessionStorage.setItem(RELOADED_AT_KEY, String(now()))
		onReload?.()
		load(path)
		return true
	}

	return {
		/** Only remembers the error: it may come from an early load nobody asked for. */
		noteFailure(error: unknown) {
			sawFailure = true
			if (error instanceof Error) failures.add(error)
		},
		/** Returns whether the page is about to reload. */
		recover(error: unknown, path: string) {
			return error instanceof Error && failures.has(error) && reload(path)
		},
		/**
		 * Vite asks for each stylesheet once, so after a failed early load the page
		 * could open unstyled. Load it from the server instead.
		 */
		beforeNavigate(path: string) {
			return sawFailure && reload(path)
		},
	}
}

type SkewRecovery = ReturnType<typeof createSkewRecovery>
let active: SkewRecovery | undefined

export function installSkewRecovery(router: Router, recovery: SkewRecovery) {
	active = recovery

	// Vite reports every file it fails to load here, in builds only.
	window.addEventListener('vite:preloadError', (event) => recovery.noteFailure(event.payload))

	router.beforeEach((to, from) => {
		if (!from.matched.length || to.path === from.path) return
		// Never settles, which holds the current page until the new one replaces it.
		if (recovery.beforeNavigate(to.fullPath)) return new Promise<void>(() => {})
	})
	router.onError((error, to) => {
		recovery.recover(error, to.fullPath)
	})
}

/** For content that loads after its route has opened. */
export function recoverFromSkew(error: unknown) {
	const { pathname, search, hash } = window.location
	return active?.recover(error, pathname + search + hash) ?? false
}
