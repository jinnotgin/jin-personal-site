import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import { nav } from '@/data/site'

let router: Router
let wrapper: VueWrapper
const dialog = () => wrapper.get('dialog').element as HTMLDialogElement
const more = () => wrapper.get('button.more')

beforeEach(async () => {
	vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }))
	HTMLDialogElement.prototype.showModal = function () {
		this.open = true
	}
	HTMLDialogElement.prototype.close = function () {
		if (!this.open) return
		this.open = false
		this.dispatchEvent(new Event('close'))
	}
	const page = { template: '<div />' }
	router = createRouter({
		history: createMemoryHistory(),
		routes: ['/', ...nav.map((n) => n.to)].map((path) => ({ path, component: page })),
	})
	await router.push('/journey')
	wrapper = mount(SiteHeader, { global: { plugins: [router] }, attachTo: document.body })
})

afterEach(() => {
	wrapper.unmount()
	vi.unstubAllGlobals()
})

describe('menu', () => {
	it('lists every page and marks the current one', async () => {
		expect(more().attributes('aria-expanded')).toBe('false')
		await more().trigger('click')
		expect(dialog().open).toBe(true)
		expect(more().attributes('aria-expanded')).toBe('true')
		const links = wrapper.findAll('dialog nav a')
		expect(links.map((a) => a.text())).toEqual(nav.map((n) => n.label))
		expect(wrapper.get('dialog nav [aria-current="page"]').text()).toBe('Journey')
	})

	it('closes from its button', async () => {
		await more().trigger('click')
		await wrapper.get('dialog button').trigger('click')
		expect(dialog().open).toBe(false)
		expect(more().attributes('aria-expanded')).toBe('false')
	})

	it('closes once another page is chosen', async () => {
		await more().trigger('click')
		await wrapper.get('dialog a[href="/shelf"]').trigger('click')
		await flushPromises()
		expect(router.currentRoute.value.path).toBe('/shelf')
		expect(dialog().open).toBe(false)
	})

	it('closes when the current page is chosen again', async () => {
		await more().trigger('click')
		await wrapper.get('dialog a[href="/journey"]').trigger('click')
		await flushPromises()
		expect(dialog().open).toBe(false)
	})
})
