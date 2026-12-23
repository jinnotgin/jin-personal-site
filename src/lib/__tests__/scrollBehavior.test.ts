import { afterEach, describe, expect, it } from 'vitest'
import type { RouteLocationNormalized, RouteLocationNormalizedLoaded } from 'vue-router'

import { pageReady } from '@/lib/pageSwap'
import { scrollBehavior } from '@/router/routes'

const at = (path: string, hash = '') =>
	({ name: path, path, hash, fullPath: path + hash }) as unknown as RouteLocationNormalized &
		RouteLocationNormalizedLoaded

describe('scrolling to a hash', () => {
	afterEach(() => (document.body.innerHTML = ''))

	it('leaves the room the target asks for, so pinned bars do not cover it', async () => {
		document.body.innerHTML = '<ol><li id="a-role" style="scroll-margin-top: 132px"></li></ol>'
		pageReady()
		expect(await scrollBehavior(at('/journey', '#a-role'), at('/'), null)).toMatchObject({
			el: '#a-role',
			top: 132,
		})
	})

	it('copes with a target that is not there', async () => {
		pageReady()
		expect(await scrollBehavior(at('/journey', '#gone'), at('/'), null)).toMatchObject({ top: 0 })
	})
})
