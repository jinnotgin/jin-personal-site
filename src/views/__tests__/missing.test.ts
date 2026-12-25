import { createHead } from '@unhead/vue/client'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LoadFailed from '@/components/LoadFailed.vue'
import { HOME_TONE } from '@/data/tones'
import { headerTone } from '@/lib/chrome'
import { routes } from '@/router/routes'
import ProjectDetailView from '@/views/ProjectDetailView.vue'
import WritingDetailView from '@/views/WritingDetailView.vue'

const getProject = vi.hoisted(() => vi.fn())
vi.mock('@/lib/projects', async (original) => ({
	...(await original<typeof import('@/lib/projects')>()),
	getProject,
}))

vi.stubGlobal(
	'IntersectionObserver',
	class {
		observe() {}
		disconnect() {}
	},
)

async function mountAt(component: object, path: string) {
	const router = createRouter({ history: createMemoryHistory(), routes })
	await router.push(path)
	const wrapper = mount(component, {
		global: { plugins: [router, createHead()], stubs: { SignalStamp: true, LostKite: true } },
	})
	return { wrapper, tone: () => headerTone(router.currentRoute.value) }
}

describe('an address with nothing at it', () => {
	it.each([
		[WritingDetailView, '/writing/no-such-post'],
		[ProjectDetailView, '/projects/no-such-project'],
	])('shows the same page as any other, at once', async (view, path) => {
		const { wrapper, tone } = await mountAt(view, path)
		expect(wrapper.get('h1').text()).toBe('This page got away.')
		expect(wrapper.get('.home').attributes('href')).toBe('/')
		expect(tone()).toMatchObject(HOME_TONE)
		wrapper.unmount()
	})
})

describe('a project that did not load', () => {
	it('keeps its name and retries in place', async () => {
		getProject.mockRejectedValue(new Error('offline'))
		const { wrapper } = await mountAt(ProjectDetailView, '/projects/pixelpress')
		await flushPromises()
		expect(wrapper.get('h1').text()).toBe('PixelPress')
		await wrapper.get('button').trigger('click')
		expect(wrapper.get('h1').text()).toBe('PixelPress')
		expect(getProject).toHaveBeenCalledTimes(2)
	})
})

describe('trying again', () => {
	beforeEach(() => void vi.useFakeTimers())
	afterEach(() => {
		vi.useRealTimers()
		vi.restoreAllMocks()
	})
	const open = () => mount(LoadFailed, { props: { busy: false } })

	it('stays visibly busy for a moment, then says it failed again', async () => {
		const wrapper = open()
		await wrapper.get('button').trigger('click')
		expect(wrapper.get('button').text()).toBe('Trying…')
		await wrapper.get('button').trigger('click')
		expect(wrapper.emitted('retry')).toHaveLength(1)
		await vi.advanceTimersByTimeAsync(1000)
		expect(wrapper.get('button').text()).toBe('Try again')
		expect(wrapper.get('[role="status"]').text()).toContain('Still')
	})

	it('tries by itself when the connection returns', () => {
		vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
		const wrapper = open()
		expect(wrapper.text()).toContain('offline')
		window.dispatchEvent(new Event('online'))
		expect(wrapper.emitted('retry')).toHaveLength(1)
		wrapper.unmount()
	})
})
