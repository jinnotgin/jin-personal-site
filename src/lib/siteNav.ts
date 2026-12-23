import { nav } from '@/data/site'

const trim = (path: string) => path.replace(/\/$/, '') || '/'

/** Whether a path is this page, or one inside it. */
export function isUnder(path: string, to: string): boolean {
	return trim(path) === to || path.startsWith(`${to}/`)
}

const ALWAYS = ['/writing', '/projects']
const USUALLY = '/tools'

/**
 * The three links phones have room for. Two never move; the third is the page
 * being read when it would otherwise be hidden in the menu.
 */
export function quickNav(path: string) {
	const third = nav.find((item) => isUnder(path, item.to) && !ALWAYS.includes(item.to))?.to
	return [...ALWAYS, third ?? USUALLY].map((to) => nav.find((item) => item.to === to)!)
}
