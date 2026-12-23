import { createHead } from '@unhead/vue/client'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { PAPER_TONE, toneFor } from '@/data/tones'
import { chromeOverride, headerTone } from '@/lib/chrome'
import { routes } from '@/router/routes'
import ProjectDetailView from '@/views/ProjectDetailView.vue'

let see: (isIntersecting: boolean) => void
const disconnect = vi.fn<() => void>()

async function mountProject() {
	const router = createRouter({ history: createMemoryHistory(), routes })
	await router.push('/projects/promptpal')
	const wrapper = mount(ProjectDetailView, {
		global: { plugins: [router, createHead()], stubs: { SignalStamp: true } },
	})
	await vi.waitFor(() => expect(wrapper.find('.head').exists()).toBe(true))
	await flushPromises()
	return { wrapper, worn: () => headerTone(router.currentRoute.value) }
}

describe('header on a project page', () => {
	beforeEach(() => {
		disconnect.mockClear()
		vi.stubGlobal(
			'IntersectionObserver',
			class {
				constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
					see = (isIntersecting) => callback([{ isIntersecting }])
				}
				observe() {}
				disconnect = disconnect
			},
		)
	})
	afterEach(() => {
		vi.unstubAllGlobals()
		chromeOverride.value = null
	})

	it('eases to paper past the title block, and back', async () => {
		const { wrapper, worn } = await mountProject()
		see(true)
		expect(worn()).toEqual(toneFor('promptpal'))
		see(false)
		expect(worn()).toEqual({ ...PAPER_TONE, ease: true })
		see(true)
		expect(worn()).toEqual({ ...toneFor('promptpal'), ease: true })
		wrapper.unmount()
	})

	it('wears paper at once when the page opens already scrolled', async () => {
		const { wrapper, worn } = await mountProject()
		see(false)
		expect(worn()).toEqual({ ...PAPER_TONE, ease: false })
		wrapper.unmount()
	})

	it('lets go of the header when the page is left', async () => {
		const { wrapper } = await mountProject()
		see(false)
		wrapper.unmount()
		expect(chromeOverride.value).toBeNull()
		expect(disconnect).toHaveBeenCalled()
	})
})
