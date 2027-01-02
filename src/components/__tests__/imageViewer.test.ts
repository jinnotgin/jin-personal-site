import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import ImageViewer from '@/components/ImageViewer.vue'

const captioned = `<figure class="content-figure"><picture class="content-picture"><source type="image/webp" srcset="/chat-640.webp 640w, /chat-2240.webp 2240w" /><img class="content-image" src="/chat-2240.webp" alt="Chat view" width="2240" height="1680" /></picture><figcaption><strong>Chat.</strong> Work it through.</figcaption></figure>`
const linked = `<a href="https://example.com"><img class="content-image" src="/post.webp" alt="A post" /></a>`

let router: Router
let wrapper: VueWrapper
const html = ref('')
const dialog = () => wrapper.get('dialog').element as HTMLDialogElement
const image = () => wrapper.get('.prose img')

beforeEach(async () => {
	HTMLDialogElement.prototype.showModal = function () {
		this.open = true
	}
	HTMLDialogElement.prototype.close = function () {
		if (!this.open) return
		this.open = false
		this.dispatchEvent(new Event('close'))
	}
	html.value = captioned + linked
	const page = { template: '<div />' }
	router = createRouter({
		history: createMemoryHistory(),
		routes: ['/a', '/b'].map((path) => ({ path, component: page })),
	})
	await router.push('/a')
	const Host = defineComponent({
		components: { ImageViewer },
		setup: () => ({ html }),
		template: '<ImageViewer><div class="prose" v-html="html" /></ImageViewer>',
	})
	wrapper = mount(Host, { global: { plugins: [router] }, attachTo: document.body })
	await nextTick()
})

afterEach(() => {
	wrapper.unmount()
	vi.restoreAllMocks()
})

describe('image viewer', () => {
	it('opens the clicked image with its sources, alt text and caption', async () => {
		await image().trigger('click')
		expect(dialog().open).toBe(true)
		const large = wrapper.get('dialog img')
		expect(large.attributes('src')).toBe('/chat-2240.webp')
		expect(large.attributes('alt')).toBe('Chat view')
		expect(wrapper.get('dialog source').attributes('srcset')).toContain('2240w')
		expect(wrapper.get('dialog .caption').html()).toContain('<strong>Chat.</strong>')
	})

	it('works from the keyboard', async () => {
		expect(image().attributes()).toMatchObject({
			role: 'button',
			tabindex: '0',
			'aria-label': 'View larger image: Chat view',
		})
		for (const key of ['Enter', ' ']) {
			await image().trigger('keydown', { key })
			expect(dialog().open).toBe(true)
			await wrapper.get('dialog button.close').trigger('click')
			expect(dialog().open).toBe(false)
		}
	})

	it('closes on a click outside the image but not on the image or caption', async () => {
		await image().trigger('click')
		await wrapper.get('dialog img').trigger('click')
		await wrapper.get('dialog .caption').trigger('click')
		expect(dialog().open).toBe(true)
		await wrapper.get('dialog').trigger('click')
		expect(dialog().open).toBe(false)
	})

	it('leaves linked images as links', async () => {
		const link = wrapper.get('.prose a img')
		expect(link.attributes('role')).toBeUndefined()
		await link.trigger('click')
		expect(dialog().open).toBe(false)
	})

	it('picks up images when the content changes', async () => {
		html.value = '<img class="content-image" src="/new.webp" alt="New view" />'
		await nextTick()
		expect(image().attributes('aria-label')).toBe('View larger image: New view')
		await image().trigger('click')
		expect(wrapper.get('dialog img').attributes('src')).toBe('/new.webp')
		expect(wrapper.get('dialog .caption').text()).toBe('New view')
	})

	it('leaves footnote marks out of the larger caption', async () => {
		html.value = captioned.replace(
			'</figcaption>',
			'<sup class="footnote-ref"><a href="#fn-1" id="fnref-1">1</a></sup></figcaption>',
		)
		await nextTick()
		await image().trigger('click')
		expect(wrapper.get('dialog .caption').text()).toBe('Chat. Work it through.')
		expect(document.querySelectorAll('#fnref-1')).toHaveLength(1)
	})

	it('closes when the page changes', async () => {
		await image().trigger('click')
		await router.push('/b')
		expect(dialog().open).toBe(false)
	})

	it('fits the image’s shape without going smaller than on the page', async () => {
		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
			new DOMRect(0, 0, 640, 480),
		)
		await image().trigger('click')
		const { style } = wrapper.get('dialog .viewer').element as HTMLElement
		expect(style.getPropertyValue('--on-page')).toBe('640px')
		expect(style.getPropertyValue('--own')).toBe('2240px')
		expect(Number(style.getPropertyValue('--ratio'))).toBeCloseTo(4 / 3)
	})
})
