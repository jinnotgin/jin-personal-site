import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import posthog from 'posthog-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import SignalReceiver from '@/components/SignalReceiver.vue'
import { paintHome } from '@/lib/homeArt'
import { callHome, lastTuned } from '@/lib/lastTuned'
import { paintArt } from '@/lib/signalArt'
import { HOME_STATION, stations } from '@/lib/tuner'

vi.mock('posthog-js', () => ({ default: { capture: vi.fn<() => void>() } }))
vi.mock('@/lib/halftone', () => ({ Halftone: { create: () => ({ draw: () => {} }) } }))
vi.mock('@/lib/signalArt', () => ({
	paintArt: vi.fn<(id: string, canvas: unknown, time: number) => void>(),
	STILL_TIME: 1,
}))
vi.mock('@/lib/homeArt', () => ({
	PHONE: 760,
	paintHome: vi.fn<(canvas: unknown, scene: { pull: number }) => void>(),
}))

class Observer {
	observe() {}
	disconnect() {}
}

let look: (inView: boolean) => void
class Sight extends Observer {
	constructor(tell: (entries: unknown[]) => void) {
		super()
		look = (inView) => tell([{ isIntersecting: inView, intersectionRatio: inView ? 1 : 0 }])
	}
	override observe() {
		look(true)
	}
}

let wrapper: VueWrapper

function open(reduced: boolean) {
	vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
	wrapper = mount(SignalReceiver, {
		global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
	})
}

async function pass(ms: number) {
	await vi.advanceTimersByTimeAsync(ms)
	await flushPromises()
}

const dial = () => Number(wrapper.get('[role=slider]').attributes('aria-valuenow'))

beforeEach(() => {
	vi.useFakeTimers()
	vi.stubGlobal('ResizeObserver', Observer)
	vi.stubGlobal('IntersectionObserver', Sight)
	lastTuned.index = null
	vi.mocked(posthog.capture).mockClear()
})

afterEach(() => {
	wrapper.unmount()
	vi.useRealTimers()
	vi.unstubAllGlobals()
})

describe('scanning', () => {
	it('steps back through projects and can be paused', async () => {
		open(true)
		const scan = wrapper.get('.scan')
		expect(scan.text()).toBe('Scan')
		await scan.trigger('click')
		await pass(0)
		expect(scan.text()).toBe('Pause')
		expect(dial()).toBe(HOME_STATION - 1)
		await pass(5100)
		expect(dial()).toBe(HOME_STATION - 2)
		await scan.trigger('click')
		await pass(12000)
		expect(dial()).toBe(HOME_STATION - 2)
	})

	it('waits while the project is pointed at or focused', async () => {
		open(true)
		await wrapper.get('.scan').trigger('click')
		await pass(0)
		const readout = wrapper.get('.readout')
		await readout.trigger('mouseenter')
		await pass(12000)
		expect(dial()).toBe(HOME_STATION - 1)
		await readout.trigger('focusin')
		await readout.trigger('mouseleave')
		await pass(12000)
		expect(dial()).toBe(HOME_STATION - 1)
		await readout.trigger('focusout')
		await pass(5100)
		expect(dial()).toBe(HOME_STATION - 2)
	})

	it('reports what the visitor did, not which control was drawn', async () => {
		open(true)
		await wrapper.get('.scan').trigger('click')
		expect(posthog.capture).toHaveBeenCalledWith('project_autoplay_started')
		await wrapper.get('[aria-label="Older project"]').trigger('click')
		expect(posthog.capture).toHaveBeenLastCalledWith('project_browsed', {
			project_slug: stations[HOME_STATION - 2]!.slug,
			project_name: stations[HOME_STATION - 2]!.name,
			method: 'buttons',
		})
	})
})

describe('the opening nudge', () => {
	const steady = () => wrapper.get('.receiver').attributes('style') ?? ''

	const label = () => wrapper.get('.invite').text()
	const previous = stations[HOME_STATION - 1]!.name

	it('keeps slipping towards the last project, with the headline steady', async () => {
		open(false)
		await pass(3400)
		expect(label()).toBe(previous)
		expect(steady()).not.toContain('--needle: 100.000%')
		expect(steady()).toContain('--text-signal: 1.000')
		await pass(3000)
		expect(steady()).toContain('--needle: 100')
		expect(dial()).toBe(HOME_STATION)
		expect(label()).toContain('Drag back through time')
		await pass(2300)
		expect(label()).toBe(previous)
	})

	it('stops once the dial has been used, and starts afresh on the next arrival', async () => {
		open(false)
		await pass(3400)
		await wrapper.get('[role=slider]').trigger('keydown', { key: 'ArrowLeft' })
		await wrapper.get('[role=slider]').trigger('keydown', { key: 'End' })
		await pass(12000)
		expect(wrapper.find('.invite').exists()).toBe(false)
		expect(steady()).toContain('--needle: 100')
		wrapper.unmount()
		open(false)
		await pass(3400)
		expect(label()).toBe(previous)
	})

	it('leaves a project alone when Back returns to it', async () => {
		lastTuned.index = 5
		open(false)
		await pass(3400)
		expect(dial()).toBe(5)
		expect(wrapper.find('.invite').exists()).toBe(false)
	})

	it('steps aside for a click elsewhere, then carries on', async () => {
		open(false)
		await pass(3400)
		await wrapper.get('.receiver').trigger('pointerdown')
		expect(label()).toContain('Drag back through time')
		await pass(5000)
		expect(label()).toBe(previous)
	})

	it('never happens with reduced motion', async () => {
		open(true)
		await pass(3400)
		expect(label()).toContain('Drag back through time')
	})

	it('waits for a visitor who scrolled past to come back', async () => {
		open(false)
		await pass(1000)
		look(false)
		await pass(5000)
		look(true)
		await pass(3400)
		expect(wrapper.get('.invite').text()).toBe(stations[HOME_STATION - 1]!.name)
	})

	it('drops the invitation once the dial has been used', async () => {
		open(true)
		await wrapper.get('[role=slider]').trigger('keydown', { key: 'ArrowLeft' })
		expect(wrapper.find('.invite').exists()).toBe(false)
	})
})

describe('touching the dial', () => {
	const touch = (type: string, clientX: number) => {
		const event = new MouseEvent(type, { clientX, bubbles: true })
		Object.assign(event, { pointerId: 1, pointerType: 'touch' })
		wrapper.get('[role=slider]').element.dispatchEvent(event)
		return flushPromises()
	}

	beforeEach(async () => {
		open(true)
		// Vue ignores events from the same millisecond a listener was attached.
		await pass(10)
		wrapper.get('.scale').element.getBoundingClientRect = () =>
			({ left: 0, width: HOME_STATION * 10 }) as DOMRect
		wrapper.get('[role=slider]').element.setPointerCapture = () => {}
	})

	it('leaves the project alone when the page is scrolled from it', async () => {
		await touch('pointerdown', 50)
		await touch('pointermove', 52)
		await touch('pointercancel', 52)
		await pass(0)
		expect(dial()).toBe(HOME_STATION)
		expect(posthog.capture).not.toHaveBeenCalled()
	})

	it('still tunes by tap and by sideways drag', async () => {
		await touch('pointerdown', 50)
		await touch('pointerup', 50)
		await pass(0)
		expect(dial()).toBe(5)
		await touch('pointerdown', 50)
		await touch('pointermove', 80)
		await touch('pointerup', 80)
		await pass(0)
		expect(dial()).toBe(8)
	})
})

describe('clicking the site name', () => {
	it('brings the dial back to Jin, and ends a scan', async () => {
		open(true)
		await wrapper.get('.scan').trigger('click')
		await pass(0)
		expect(dial()).toBe(HOME_STATION - 1)
		callHome()
		await pass(0)
		expect(dial()).toBe(HOME_STATION)
		await pass(12000)
		expect(dial()).toBe(HOME_STATION)
	})

	it('opens on Jin when clicked from another page', async () => {
		lastTuned.index = 5
		callHome()
		open(true)
		await pass(0)
		expect(dial()).toBe(HOME_STATION)
	})

	it('does nothing when Jin is already showing', async () => {
		open(true)
		callHome()
		await pass(0)
		expect(posthog.capture).not.toHaveBeenCalled()
		expect(wrapper.find('.invite').exists()).toBe(true)
	})
})

describe('the ends of the dial', () => {
	const send = (where: string, type: string, clientX: number) => {
		const event = new MouseEvent(type, { clientX, bubbles: true })
		Object.assign(event, { pointerId: 1, pointerType: 'mouse' })
		wrapper.get(where).element.dispatchEvent(event)
		return flushPromises()
	}
	const needle = () =>
		parseFloat((wrapper.get('.receiver').element as HTMLElement).style.getPropertyValue('--needle'))

	async function ready(reduced: boolean) {
		open(reduced)
		for (const where of ['.receiver', '.scale']) {
			wrapper.get(where).element.getBoundingClientRect = () =>
				({ left: 0, top: 0, width: HOME_STATION * 10, height: 100 }) as DOMRect
		}
		for (const where of ['.stage', '[role=slider]']) {
			wrapper.get(where).element.setPointerCapture = () => {}
		}
		await pass(10)
	}

	it('joins up for the arrow buttons', async () => {
		await ready(true)
		await wrapper.get('[aria-label="Newer project"]').trigger('click')
		await pass(0)
		expect(dial()).toBe(0)
		await wrapper.get('[aria-label="Older project"]').trigger('click')
		await pass(0)
		expect(dial()).toBe(HOME_STATION)
	})

	it('joins up for swipes in either direction', async () => {
		await ready(true)
		await send('.stage', 'pointerdown', 200)
		await send('.stage', 'pointermove', 100)
		await send('.stage', 'pointerup', 100)
		await pass(0)
		expect(dial()).toBe(0)
		await send('.stage', 'pointerdown', 100)
		await send('.stage', 'pointermove', 200)
		await send('.stage', 'pointerup', 200)
		await pass(0)
		expect(dial()).toBe(HOME_STATION)
	})

	it('moves one project per swipe, however long the swipe', async () => {
		lastTuned.index = 5
		await ready(true)
		await send('.stage', 'pointerdown', 600)
		await send('.stage', 'pointermove', 100)
		await send('.stage', 'pointerup', 100)
		await pass(0)
		expect(dial()).toBe(6)
	})

	it('holds for the arrow keys, as sliders do', async () => {
		await ready(true)
		await wrapper.get('[role=slider]').trigger('keydown', { key: 'ArrowRight' })
		await pass(0)
		expect(dial()).toBe(HOME_STATION)
	})

	it('stretches when the knob is pulled past the end, then springs back', async () => {
		await ready(false)
		await pass(1500)
		await send('[role=slider]', 'pointerdown', HOME_STATION * 10)
		await pass(300)
		expect(needle()).toBe(100)
		await send('[role=slider]', 'pointermove', HOME_STATION * 10 + 120)
		await pass(500)
		expect(needle()).toBeGreaterThan(101)
		expect(dial()).toBe(HOME_STATION)
		await send('[role=slider]', 'pointerup', HOME_STATION * 10 + 120)
		await send('[role=slider]', 'pointerleave', HOME_STATION * 10 + 120)
		await pass(1500)
		expect(needle()).toBeCloseTo(100, 1)
		expect(posthog.capture).not.toHaveBeenCalled()
		expect(wrapper.find('.invite').exists()).toBe(true)
	})
})

describe('the pictures', () => {
	it('play from the start each time the dial arrives', async () => {
		lastTuned.index = 5
		open(false)
		await pass(6000)
		vi.mocked(paintArt).mockClear()
		await wrapper.get('[aria-label="Newer project"]').trigger('click')
		await pass(2000)
		const times = vi
			.mocked(paintArt)
			.mock.calls.filter(([id]) => id === stations[6]!.slug)
			.map(([, , time]) => time)
		expect(times[0]).toBe(0)
		expect(times[times.length - 1]).toBeGreaterThan(1)
		expect(times[times.length - 1]).toBeLessThan(2)
	})
	it('shows the kite at Now, tugged whenever the dial slips', async () => {
		const pulls = () => vi.mocked(paintHome).mock.calls.map(([, scene]) => scene.pull)
		open(false)
		vi.mocked(paintHome).mockClear()
		await pass(2000)
		expect(pulls().length).toBeGreaterThan(0)
		expect(pulls().every((pull) => pull === 0)).toBe(true)
		await pass(1400)
		expect(Math.min(...pulls())).toBeLessThan(-0.5)
		expect(vi.mocked(paintArt).mock.calls.some(([id]) => id === 'jin')).toBe(false)
	})

	it('shows no kite on a project', async () => {
		lastTuned.index = 5
		open(false)
		vi.mocked(paintHome).mockClear()
		await pass(2000)
		expect(paintHome).not.toHaveBeenCalled()
	})
})
