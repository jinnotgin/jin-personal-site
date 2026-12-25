import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { installLinkPrefetch } from '@/lib/prefetch'

const page = { template: '<div />' }
let uninstall: () => void
let view: ReturnType<typeof vi.fn<() => Promise<typeof page>>>
let content: ReturnType<typeof vi.fn<(slug: string) => Promise<unknown>>>

const hover = (selector: string) =>
	document.querySelector(selector)!.dispatchEvent(new Event('pointerover', { bubbles: true }))
const settle = () => new Promise((resolve) => setTimeout(resolve))

beforeEach(() => {
	view = vi.fn(async () => page)
	content = vi.fn(async () => undefined)
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [
			{ path: '/', component: page },
			{ path: '/writing/:slug', name: 'post', component: view },
			{ path: '/:pathMatch(.*)*', name: 'not-found', component: view },
		],
	})
	uninstall = installLinkPrefetch(router, { post: content })
	document.body.innerHTML = `
		<a id="post" href="/writing/a-post#part"><span>Post</span></a>
		<a id="other" href="https://example.com/writing/a-post">Elsewhere</a>
		<a id="tab" href="/writing/a-post" target="_blank">New tab</a>
		<a id="file" href="/media/file.pdf">File</a>`
})

afterEach(() => {
	uninstall()
	document.body.innerHTML = ''
})

describe('link prefetch', () => {
	it('loads the page code and its content once when a link is hovered', () => {
		hover('#post span')
		hover('#post')
		expect(view).toHaveBeenCalledTimes(1)
		expect(content).toHaveBeenCalledExactlyOnceWith('a-post')
	})

	it('loads on keyboard focus', () => {
		document.querySelector<HTMLElement>('#post')!.focus()
		expect(content).toHaveBeenCalledExactlyOnceWith('a-post')
	})

	it('leaves other sites, new tabs and files alone', () => {
		hover('#other')
		hover('#tab')
		hover('#file')
		expect(view).not.toHaveBeenCalled()
		expect(content).not.toHaveBeenCalled()
	})

	it('tries again after a failed load', async () => {
		content.mockRejectedValueOnce(new Error('offline'))
		hover('#post')
		await settle()
		hover('#post')
		expect(content).toHaveBeenCalledTimes(2)
	})
})
