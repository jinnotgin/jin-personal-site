import { flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createSkewRecovery, installSkewRecovery } from '@/lib/deploymentSkew'

const missing = new Error('any wording at all')
let now: number
let online: boolean
let load: ReturnType<typeof vi.fn<(path: string) => void>>
let onReload: ReturnType<typeof vi.fn<() => void>>

function setup() {
	const stored = new Map<string, string>()
	return createSkewRecovery({
		load,
		onReload,
		now: () => now,
		isOnline: () => online,
		sessionStorage: {
			getItem: (key) => stored.get(key) ?? null,
			setItem: (key, value) => stored.set(key, value),
		},
	})
}

beforeEach(() => {
	now = 1_000_000
	online = true
	load = vi.fn()
	onReload = vi.fn()
})

describe('deployment skew recovery', () => {
	it('reloads the wanted page when one of its files is missing', () => {
		const recovery = setup()
		recovery.noteFailure(missing)
		expect(load).not.toHaveBeenCalled()

		expect(recovery.recover(missing, '/writing/a-post')).toBe(true)
		expect(onReload).toHaveBeenCalledOnce()
		expect(load).toHaveBeenCalledExactlyOnceWith('/writing/a-post')
	})

	it('ignores errors that are not failed loads', () => {
		expect(setup().recover(new Error('a bug'), '/')).toBe(false)
		expect(load).not.toHaveBeenCalled()
	})

	it('does not reload in a loop, but can recover from a later deployment', () => {
		const recovery = setup()
		recovery.noteFailure(missing)
		recovery.recover(missing, '/')
		now += 5_000
		expect(recovery.recover(missing, '/')).toBe(false)
		now += 60_000
		expect(recovery.recover(missing, '/')).toBe(true)
	})

	it('keeps the page when the visitor is offline', () => {
		online = false
		const recovery = setup()
		recovery.noteFailure(missing)
		expect(recovery.recover(missing, '/')).toBe(false)
	})

	it('turns the next click into a full load after a failed early load', async () => {
		const page = { template: '<div />' }
		const router = createRouter({
			history: createMemoryHistory(),
			routes: [
				{ path: '/', component: page },
				{ path: '/shelf', component: page },
			],
		})
		const recovery = setup()
		installSkewRecovery(router, recovery)
		await router.push('/')

		const event = Object.assign(new Event('vite:preloadError'), { payload: missing })
		window.dispatchEvent(event)
		expect(load).not.toHaveBeenCalled()

		void router.push('/shelf?a=1')
		await flushPromises()
		expect(load).toHaveBeenCalledExactlyOnceWith('/shelf?a=1')
		expect(router.currentRoute.value.path).toBe('/')
	})

	it('reloads the clicked page when its code is missing', async () => {
		const router = createRouter({
			history: createMemoryHistory(),
			routes: [
				{ path: '/', component: { template: '<div />' } },
				{
					path: '/shelf',
					component: () => {
						const event = Object.assign(new Event('vite:preloadError'), { payload: missing })
						window.dispatchEvent(event)
						return Promise.reject(missing)
					},
				},
			],
		})
		installSkewRecovery(router, setup())
		await router.push('/')
		await router.push('/shelf').catch(() => {})
		expect(load).toHaveBeenCalledExactlyOnceWith('/shelf')
	})
})
