import { shallowRef } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { apps } from '@/data/apps'
import { HOME_TONE, toneFor, type Tone } from '@/data/tones'

/** Colours a page is asking the header to wear right now. Client only. */
export const chromeOverride = shallowRef<Tone | null>(null)

/** What the header wears before the page says otherwise; also what SSR renders. */
export function chromeTone(route: RouteLocationNormalizedLoaded): Tone | null {
	switch (route.name) {
		case 'home':
		case 'contact':
		case 'not-found':
			return HOME_TONE
		case 'project':
			return toneFor(String(route.params.slug))
		case 'tools':
			return toneFor(apps[0]!.slug)
		default:
			return null
	}
}
