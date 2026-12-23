import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import ThreadTrails from '@/components/ThreadTrails.vue'
import { byMostRecentProject, projectsByThread } from '@/lib/projectsIndex'

let wrapper: ReturnType<typeof mount> | undefined

async function mountTrails() {
	const page = { template: '<div />' }
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [
			{ path: '/', component: page },
			{ path: '/projects', component: page },
			{ path: '/projects/:slug', component: page },
			{ path: '/writing/:slug', component: page },
			{ path: '/journey', component: page },
		],
	})
	await router.push('/')
	wrapper = mount(ThreadTrails, {
		global: {
			plugins: [router],
			stubs: {
				SignalStamp: {
					props: ['art', 'live'],
					template: '<span class="stamp-stub" :data-art="art" :data-live="String(Boolean(live))" />',
				},
			},
		},
	})
	return wrapper
}

afterEach(() => {
	wrapper?.unmount()
	wrapper = undefined
})

const trailOf = (w: ReturnType<typeof mount>, label: string) =>
	w.findAll('li.trail').find((t) => t.get('h3').text() === label)!
/** jsdom never matches :focus-visible, so say it does. */
const focusVisible = (el: Element) =>
	vi.spyOn(el, 'matches').mockImplementation((q: string) => q === ':focus-visible')
const homegrown = projectsByThread('homegrown').sort(byMostRecentProject)

describe('ThreadTrails', () => {
	it('names and describes every project in its own link', async () => {
		const trail = trailOf(await mountTrails(), 'Personal builds')
		expect(trail.findAll('.mini-name').map((el) => el.text())).toEqual(homegrown.map((p) => p.name))
		expect(trail.findAll('.mini-intent').map((el) => el.text())).toEqual(
			homegrown.map((p) => p.intent),
		)
	})

	it('says what a project is under the tiles while it is pointed at', async () => {
		const w = await mountTrails()
		const trail = trailOf(w, 'Personal builds')
		const target = homegrown[2]!
		const tile = trail.get(`a.mini[href="/projects/${target.slug}"]`)
		expect(w.find('.pointed').exists()).toBe(false)

		await tile.trigger('pointerenter', { pointerType: 'mouse' })
		expect(w.findAll('.pointed')).toHaveLength(1)
		const shown = trail.get('.pointed').text()
		for (const part of [target.name, target.year, target.intent]) expect(shown).toContain(part)
		expect(w.findAll('[data-live="true"]')).toHaveLength(1)
		expect(tile.get('.stamp-stub').attributes('data-live')).toBe('true')

		await tile.trigger('pointerleave', { pointerType: 'mouse' })
		expect(w.find('.pointed').exists()).toBe(false)
		expect(w.find('[data-live="true"]').exists()).toBe(false)
	})

	it('does the same for keyboard focus, but not for a touch', async () => {
		const w = await mountTrails()
		const tile = trailOf(w, 'Personal builds').get('a.mini')
		await tile.trigger('pointerenter', { pointerType: 'touch' })
		expect(w.find('.pointed').exists()).toBe(false)
		focusVisible(tile.element)
		await tile.trigger('focus')
		expect(w.get('.pointed').text()).toContain(homegrown[0]!.name)
		await tile.trigger('blur')
		expect(w.find('.pointed').exists()).toBe(false)
	})

	it('goes back to the focused project when the mouse leaves another', async () => {
		const w = await mountTrails()
		const [first, second] = trailOf(w, 'Personal builds').findAll('a.mini')
		focusVisible(first!.element)
		await first!.trigger('focus')
		await second!.trigger('pointerenter', { pointerType: 'mouse' })
		expect(w.get('.pointed').text()).toContain(homegrown[1]!.name)
		await second!.trigger('pointerleave', { pointerType: 'mouse' })
		expect(w.get('.pointed').text()).toContain(homegrown[0]!.name)
	})

	it('links to the rest of a thread only when phones hide some of it', async () => {
		const w = await mountTrails()
		expect(trailOf(w, 'Personal builds').get('.all').text()).toBe(
			`All ${homegrown.length} projects →`,
		)
		expect(trailOf(w, 'Public platforms').find('.all').exists()).toBe(false)
	})
})
