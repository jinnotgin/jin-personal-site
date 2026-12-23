import { createHead } from '@unhead/vue/client'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { apps } from '@/data/apps'
import { headerTone } from '@/lib/chrome'
import { routes } from '@/router/routes'
import ProjectDetailView from '@/views/ProjectDetailView.vue'
import ToolsView from '@/views/ToolsView.vue'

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
		// Canvas pictures need a real browser.
		global: { plugins: [router, createHead()], stubs: { SignalStamp: true } },
	})
	await flushPromises()
	return wrapper
}

describe('ToolsView', () => {
	it('links each app to the app itself and to its write-up', async () => {
		const wrapper = await mountAt(ToolsView, '/tools')
		const hrefs = wrapper.findAll('a').map((a) => a.attributes('href'))

		for (const app of apps) {
			expect(hrefs).toContain(app.url)
			expect(hrefs).toContain(`/projects/${app.slug}`)
		}
	})

	it('changes the picture, not the page or header colours, when an app is pointed at', async () => {
		const wrapper = await mountAt(ToolsView, '/tools')
		const before = wrapper.attributes('style')
		const wants = wrapper.findAll('.want')
		await wants[1]!.trigger('pointerenter')

		expect(wants[1]!.classes()).toContain('active')
		expect(wants[0]!.classes()).not.toContain('active')
		expect(wrapper.attributes('style')).toBe(before)
		expect(headerTone(wrapper.vm.$router.currentRoute.value)).toBeNull()
	})
})

describe('ProjectDetailView', () => {
	it('puts an open button in the header of a project with an app', async () => {
		const wrapper = await mountAt(ProjectDetailView, '/projects/pixelpress')
		await expect.poll(() => wrapper.find('.open-app').exists()).toBe(true)

		expect(wrapper.get('.head .open-app').attributes('href')).toBe(
			'https://pixelpress.jinnotgin.com/',
		)
		expect(wrapper.get('.open-app').text()).toContain('Open PixelPress')
	})

	it('shows no open button for internal work', async () => {
		const wrapper = await mountAt(ProjectDetailView, '/projects/promptpal')
		await expect.poll(() => wrapper.find('.head').exists()).toBe(true)

		expect(wrapper.find('.open-app').exists()).toBe(false)
	})
})
