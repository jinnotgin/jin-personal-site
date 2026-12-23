import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { HOME_TONE, toneFor } from '@/data/tones'
import { headerTone } from '@/lib/chrome'
import { installPageSwap, pageLoading, pageReady, whenPageShown } from '@/lib/pageSwap'

const page = { template: '<div />' }
const make = async () => {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [
			{ path: '/', name: 'home', component: page },
			{ path: '/projects/:slug', name: 'project', component: page },
			{ path: '/writing', name: 'writing', component: page },
		],
	})
	installPageSwap(router)
	await router.push('/')
	return router
}

describe('page swap', () => {
	beforeEach(() => pageReady())

	it('keeps the header in the old colours until the new page is ready', async () => {
		const router = await make()
		await router.push('/projects/pixelpress')
		expect(headerTone(router.currentRoute.value)).toEqual(HOME_TONE)
		pageReady()
		expect(headerTone(router.currentRoute.value)).toEqual(toneFor('pixelpress'))
	})

	it('wears paper while a placeholder is showing', async () => {
		const router = await make()
		await router.push('/projects/pixelpress')
		pageLoading()
		expect(headerTone(router.currentRoute.value)).toBeNull()
	})

	it('does not wait when only the query changes', async () => {
		const router = await make()
		await router.push('/writing')
		pageReady()
		await router.push('/writing?page=2')
		expect(headerTone(router.currentRoute.value)).toBeNull()
		await whenPageShown(true)
	})

	it('holds scrolling until the page has been swapped in', async () => {
		const router = await make()
		await router.push('/projects/pixelpress')
		let shown = false
		const waiting = whenPageShown(true).then(() => (shown = true))
		await Promise.resolve()
		expect(shown).toBe(false)
		pageReady()
		await waiting
		expect(shown).toBe(true)
	})
})
