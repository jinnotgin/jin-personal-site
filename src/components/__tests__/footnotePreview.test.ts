import { mount, type VueWrapper } from '@vue/test-utils'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import FootnotePreview from '@/components/FootnotePreview.vue'
import { renderMarkdown } from '@/lib/renderMarkdown'

const html = renderMarkdown(
	[
		'One[^1], two[^2], one again[^1]. <b class="word">word</b>',
		'',
		'[^1]: Uses [PyTorch](https://pytorch.org/).',
		'[^2]: See also[^1].',
	].join('\n'),
)

let router: Router
let wrapper: VueWrapper
const card = () => document.querySelector<HTMLElement>('.footnote-card')
const reference = (id = 'fnref-1') => document.getElementById(id) as HTMLAnchorElement

/** jsdom has no PointerEvent constructor that keeps every field we use. */
function pointer(el: Element, type: string, init: Record<string, unknown> = {}) {
	const event = new MouseEvent(type, {
		bubbles: !/enter|leave/.test(type),
		cancelable: true,
		relatedTarget: (init.relatedTarget as Element) ?? document.body,
		detail: type === 'click' ? 1 : 0,
		ctrlKey: Boolean(init.ctrlKey),
	})
	Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'mouse' })
	el.dispatchEvent(event)
	return event
}
async function wait(ms: number) {
	await vi.advanceTimersByTimeAsync(ms)
	await nextTick()
}
async function hover(id?: string) {
	pointer(reference(id), 'pointerover')
	await wait(150)
}
async function press(el: Element, pointerType: string) {
	pointer(el, 'pointerdown', { pointerType })
	pointer(el, 'pointerup', { pointerType })
	const click = pointer(el, 'click', { pointerType })
	await wait(0)
	return click
}
async function key(name: string) {
	document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
	await nextTick()
}

let pageResized = () => {}
const disconnect = vi.fn<() => void>()

const Host = defineComponent({
	components: { FootnotePreview },
	setup: () => ({ html }),
	template: '<FootnotePreview><div class="prose" v-html="html" /></FootnotePreview>',
})
const makeRouter = () =>
	createRouter({
		history: createMemoryHistory(),
		routes: ['/a', '/b'].map((path) => ({ path, component: { template: '<div />' } })),
	})

beforeEach(async () => {
	vi.useFakeTimers()
	vi.stubGlobal(
		'ResizeObserver',
		class {
			constructor(callback: () => void) {
				pageResized = callback
			}
			observe() {}
			disconnect = disconnect
		},
	)
	router = makeRouter()
	await router.push('/a?from=feed')
	wrapper = mount(Host, { global: { plugins: [router] }, attachTo: document.body })
	await nextTick()
})
afterEach(() => {
	wrapper.unmount()
	vi.useRealTimers()
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
	disconnect.mockClear()
})

describe('footnote preview with a mouse', () => {
	it('shows the note on hover, with working links and no backref or repeated ids', async () => {
		await hover()
		expect(card()?.getAttribute('aria-label')).toBe('Footnote 1')
		expect(card()?.textContent).toContain('Uses PyTorch.')
		const link = card()!.querySelector('a[href="https://pytorch.org/"]')
		expect(link?.getAttribute('target')).toBe('_blank')
		expect(card()!.querySelector('.footnote-backref')).toBeNull()
		expect(reference().getAttribute('aria-describedby')).toBe(card()!.id)

		await hover('fnref-2')
		expect(card()?.textContent).toContain('See also')
		expect(reference().hasAttribute('aria-describedby')).toBe(false)
		const ids = [...document.querySelectorAll('[id]')].map((el) => el.id)
		expect(new Set(ids).size).toBe(ids.length)
	})

	it('ignores a pointer that only passes over', async () => {
		pointer(reference(), 'pointerover')
		await wait(20)
		pointer(reference(), 'pointerout')
		await wait(1000)
		expect(card()).toBeNull()
	})

	it('stays open while the pointer moves into the card, and closes after leaving both', async () => {
		await hover()
		pointer(reference(), 'pointerout')
		await wait(100)
		pointer(card()!, 'pointerenter')
		await wait(2000)
		expect(card()).not.toBeNull()
		pointer(card()!, 'pointerleave')
		await wait(100)
		expect(card()).not.toBeNull()
		await wait(200)
		expect(card()).toBeNull()
	})

	it('shows the same note from a repeated reference', async () => {
		await hover('fnref-1-2')
		expect(card()?.textContent).toContain('Uses PyTorch.')
	})

	it('jumps to the note on click and back again, keeping the address and focus right', async () => {
		await hover()
		expect((await press(reference(), 'mouse')).defaultPrevented).toBe(true)
		await wait(10)
		expect(router.currentRoute.value.fullPath).toBe('/a?from=feed#fn-1')
		expect(document.activeElement?.id).toBe('fn-1')
		expect(card()).toBeNull()

		await press(document.querySelector('#fn-1 .footnote-backref')!, 'mouse')
		await wait(10)
		expect(router.currentRoute.value.hash).toBe('#fnref-1')
		expect(document.activeElement).toBe(reference())
		expect(card()).toBeNull()
	})

	it('leaves modified clicks to the browser', () => {
		expect(pointer(reference(), 'click', { ctrlKey: true }).defaultPrevented).toBe(false)
	})
})

describe('footnote preview from the keyboard', () => {
	it('opens on focus, closes on Escape and keeps focus where it was', async () => {
		await key('Tab')
		reference().focus()
		await nextTick()
		expect(card()).not.toBeNull()
		await key('Escape')
		expect(card()).toBeNull()
		expect(document.activeElement).toBe(reference())
	})

	it('closes when focus moves on', async () => {
		await key('Tab')
		reference().focus()
		await nextTick()
		reference().blur()
		await wait(300)
		expect(card()).toBeNull()
	})

	it('closes a hovered note on Escape', async () => {
		await hover()
		await key('Escape')
		expect(card()).toBeNull()
	})
})

describe('footnote preview on touch', () => {
	it('opens on tap without leaving the page, and a second tap closes it', async () => {
		pointer(reference(), 'pointerover', { pointerType: 'touch' })
		expect((await press(reference(), 'touch')).defaultPrevented).toBe(true)
		expect(card()).not.toBeNull()
		expect(router.currentRoute.value.hash).toBe('')
		pointer(reference(), 'pointerout', { pointerType: 'touch' })
		await wait(1000)
		expect(card()).not.toBeNull()
		await press(reference(), 'touch')
		expect(card()).toBeNull()
	})

	it('closes on a tap outside but not inside, and from its Close button', async () => {
		await press(reference(), 'touch')
		await press(card()!.querySelector('.footnote-text')!, 'touch')
		expect(card()).not.toBeNull()
		await press(document.querySelector('.word')!, 'touch')
		expect(card()).toBeNull()

		await press(reference(), 'touch')
		await press(card()!.querySelector('button')!, 'touch')
		expect(card()).toBeNull()
	})

	it('offers a way down to the note', async () => {
		await press(reference('fnref-2'), 'touch')
		await press(card()!.querySelector('.footnote-actions a')!, 'touch')
		await wait(10)
		expect(router.currentRoute.value.hash).toBe('#fn-2')
		expect(card()).toBeNull()
	})
})

describe('footnote preview lifecycle', () => {
	it('closes when the page changes', async () => {
		await hover()
		await router.push('/b')
		await nextTick()
		expect(card()).toBeNull()
	})

	it('follows its number when the page shifts, as when a font or image arrives', async () => {
		let top = 400
		vi.spyOn(reference(), 'getBoundingClientRect').mockImplementation(
			() => new DOMRect(300, top, 10, 10),
		)
		await hover()
		expect(card()!.style.top).toBe('392px')
		top = 432
		pageResized()
		await wait(0)
		expect(card()!.style.top).toBe('424px')
	})

	it('leaves no timers or card behind when unmounted', async () => {
		await hover()
		pointer(reference(), 'pointerout')
		wrapper.unmount()
		expect(vi.getTimerCount()).toBe(0)
		expect(disconnect).toHaveBeenCalledOnce()
		expect(card()).toBeNull()
	})

	it('renders only the content on the server', async () => {
		const ssrRouter = makeRouter()
		await ssrRouter.push('/a')
		const app = createSSRApp({
			render: () => h(FootnotePreview, null, { default: () => h('p', 'Post') }),
		})
		const out = await renderToString(app.use(ssrRouter))
		expect(out).toContain('<p>Post</p>')
		expect(out).not.toContain('footnote-card')
	})
})
