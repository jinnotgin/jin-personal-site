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
let phone = false

function open(reduced: boolean) {
	vi.stubGlobal('matchMedia', (query: string) => ({
		matches: query.includes('reduced-motion') ? reduced : phone,
	}))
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
	phone = false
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

describe('the picture strip on phones', () => {
	const tiles = () => wrapper.findAll('.tile')
	const tile = (station: number) => tiles()[HOME_STATION - station]!
	const strip = () => wrapper.get<HTMLElement>('.strip')
	const TILE = 66

	/** jsdom lays nothing out, so say how wide a picture is. */
	function openPhone(reduced: boolean) {
		phone = true
		open(reduced)
		tiles().forEach((t) => Object.defineProperty(t.element, 'offsetWidth', { value: TILE }))
	}

	async function pull(to: number) {
		await strip().trigger('touchstart')
		strip().element.scrollLeft = to
		await strip().trigger('scroll')
	}

	it('shows every project, newest first, starting from now', () => {
		openPhone(true)
		expect(tiles()).toHaveLength(stations.length)
		expect(tiles()[0]!.attributes('aria-label')).toBe('Now: Jin')
		expect(tiles()[1]!.attributes('aria-label')).toContain(stations[HOME_STATION - 1]!.name)
		expect(tiles()[0]!.attributes('aria-current')).toBe('true')
	})

	it('tunes to a tapped picture and scrolls the strip to it', async () => {
		openPhone(false)
		await pass(1500)
		await strip().trigger('touchstart')
		await strip().trigger('touchend')
		await tile(HOME_STATION - 6).trigger('click')
		await pass(3000)
		expect(dial()).toBe(HOME_STATION - 6)
		expect(strip().element.scrollLeft).toBeCloseTo(6 * TILE, 0)
		expect(tile(HOME_STATION - 6).attributes('aria-current')).toBe('true')
		expect(posthog.capture).toHaveBeenLastCalledWith('project_browsed', {
			project_slug: stations[HOME_STATION - 6]!.slug,
			project_name: stations[HOME_STATION - 6]!.name,
			method: 'strip',
		})
	})

	it('tunes as the strip is pulled, then settles on the nearest picture', async () => {
		openPhone(false)
		await pass(1500)
		await pull(2.2 * TILE)
		await pass(600)
		expect(dial()).toBe(HOME_STATION - 2)
		// Still under the finger, so it has not been moved.
		expect(strip().element.scrollLeft).toBeCloseTo(2.2 * TILE, 0)
		await strip().trigger('touchend')
		await pass(2000)
		expect(strip().element.scrollLeft).toBeCloseTo(2 * TILE, 0)
	})

	it('goes back in time when the picture is swiped to the left', async () => {
		openPhone(true)
		wrapper.get('.receiver').element.getBoundingClientRect = () =>
			({ left: 0, top: 0, width: 390 }) as DOMRect
		await pass(10)
		const send = (type: string, x: number) =>
			wrapper
				.get('.stage')
				.element.dispatchEvent(
					Object.assign(new MouseEvent(type, { clientX: x, bubbles: true }), { pointerId: 1 }),
				)
		wrapper.get('.stage').element.setPointerCapture = () => {}
		const swipe = async (from: number, to: number) => {
			send('pointerdown', from)
			send('pointermove', to)
			send('pointerup', to)
			await pass(0)
		}
		await swipe(200, 100)
		expect(dial()).toBe(HOME_STATION - 1)
		await swipe(100, 200)
		expect(dial()).toBe(HOME_STATION)
	})

	it('slides the words with the finger, and brings the next ones in from the other side', async () => {
		openPhone(false)
		const receiver = wrapper.get('.receiver').element as HTMLElement
		receiver.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390 }) as DOMRect
		Object.defineProperty(receiver, 'clientWidth', { value: 390 })
		wrapper.get('.stage').element.setPointerCapture = () => {}
		await pass(1500)
		const send = (type: string, x: number) =>
			wrapper
				.get('.stage')
				.element.dispatchEvent(
					Object.assign(new MouseEvent(type, { clientX: x, bubbles: true }), { pointerId: 1 }),
				)
		const slide = () => parseFloat(receiver.style.getPropertyValue('--slide'))
		send('pointerdown', 300)
		send('pointermove', 220)
		await pass(1500)
		expect(slide()).toBeCloseTo(-80, 0)
		send('pointermove', 150)
		await pass(1500)
		expect(slide()).toBeCloseTo(84, 0)
		send('pointerup', 150)
		await pass(2500)
		expect(slide()).toBeCloseTo(0, 0)
		expect(dial()).toBe(HOME_STATION - 1)
	})

	it.each([
		['now', HOME_STATION, 150],
		['the oldest project', 0, -60],
	])('gives a little past %s, then springs back', async (_, end, by) => {
		lastTuned.index = end
		openPhone(false)
		const receiver = wrapper.get('.receiver').element as HTMLElement
		receiver.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390 }) as DOMRect
		Object.defineProperty(receiver, 'clientWidth', { value: 390 })
		wrapper.get('.stage').element.setPointerCapture = () => {}
		await pass(1500)
		const send = (type: string, x: number) =>
			wrapper
				.get('.stage')
				.element.dispatchEvent(
					Object.assign(new MouseEvent(type, { clientX: x, bubbles: true }), { pointerId: 1 }),
				)
		const slide = () => parseFloat(receiver.style.getPropertyValue('--slide'))
		send('pointerdown', 200)
		send('pointermove', 200 + by)
		await pass(1200)
		expect(Math.sign(slide())).toBe(Math.sign(by))
		expect(Math.abs(slide())).toBeGreaterThan(20)
		expect(Math.abs(slide())).toBeLessThan(80)
		// The strip and its line move exactly as far as the words above them.
		const given = () =>
			parseFloat(
				/translateX\((.+)px\)/.exec(strip().element.parentElement!.style.transform)?.[1] ?? '0',
			)
		expect(given()).toBeCloseTo(slide(), 0)
		send('pointerup', 200 + by)
		await pass(1500)
		expect(dial()).toBe(end)
		expect(slide()).toBeCloseTo(0, 0)
		expect(given()).toBeCloseTo(0, 0)
		expect(posthog.capture).not.toHaveBeenCalled()
	})

	it('keeps the strip in step with the picture, held or let go', async () => {
		openPhone(false)
		const receiver = wrapper.get('.receiver').element as HTMLElement
		receiver.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390 }) as DOMRect
		Object.defineProperty(receiver, 'clientWidth', { value: 390 })
		wrapper.get('.stage').element.setPointerCapture = () => {}
		await pass(1500)
		const send = (type: string, x: number) =>
			wrapper
				.get('.stage')
				.element.dispatchEvent(
					Object.assign(new MouseEvent(type, { clientX: x, bubbles: true }), { pointerId: 1 }),
				)
		/** How far each has gone back from now, in projects. */
		const top = () =>
			HOME_STATION - dial() - parseFloat(receiver.style.getPropertyValue('--slide')) / 234
		const bottom = () => strip().element.scrollLeft / TILE
		send('pointerdown', 300)
		for (const x of [260, 220, 180, 140]) {
			send('pointermove', x)
			await pass(50)
			expect(bottom()).toBeGreaterThan(0)
			expect(bottom()).toBeCloseTo(top(), 1)
		}
		send('pointerup', 140)
		for (let i = 0; i < 6; i++) {
			await pass(60)
			expect(bottom()).toBeCloseTo(top(), 1)
		}
		await pass(2000)
		await pull(1.3 * TILE)
		await pass(800)
		expect(top()).toBeCloseTo(1.3, 1)
	})

	it('follows the arrow keys as they point', async () => {
		openPhone(true)
		await tile(HOME_STATION).trigger('keydown', { key: 'ArrowRight' })
		await pass(0)
		expect(dial()).toBe(HOME_STATION - 1)
		await strip().trigger('keydown', { key: 'ArrowLeft' })
		await pass(0)
		expect(dial()).toBe(HOME_STATION)
	})

	it('slips a little until it is used', async () => {
		openPhone(false)
		Object.defineProperty(wrapper.get('.receiver').element, 'clientWidth', { value: 390 })
		await pass(3400)
		const slipped = strip().element.scrollLeft
		expect(slipped).toBeGreaterThan(8)
		expect(slipped).toBeLessThan(TILE / 2)
		// Only the signal loosens: nothing slides in to give the next project away.
		const { style } = wrapper.get('.receiver').element as HTMLElement
		expect(parseFloat(style.getPropertyValue('--slide'))).toBeCloseTo(0, 0)
		expect(style.getPropertyValue('--text-signal')).toBe('1.000')
		await pass(2000)
		expect(strip().element.scrollLeft).toBeLessThan(1)
	})

	describe('starting again from the oldest project', () => {
		const again = () => wrapper.get('.again')
		const year = () => wrapper.find('.passing')

		it('runs the strip back to now through static, counting the years', async () => {
			lastTuned.index = 0
			openPhone(false)
			await pass(1500)
			expect(again().text()).toBe('Start again')
			await again().trigger('click')
			const [seen, years, places] = [new Set<number>(), new Set<string>(), [] as number[]]
			for (let i = 0; i < 20; i++) {
				await pass(100)
				seen.add(dial())
				if (year().exists()) years.add(year().text())
				places.push(strip().element.scrollLeft)
			}
			// Only the two ends tune in, so the page never flashes through every colour.
			expect([...seen]).toEqual([0, HOME_STATION])
			expect(years.size).toBeGreaterThan(5)
			expect(places).toEqual([...places].sort((a, b) => b - a))
			expect(places[places.length - 1]).toBeCloseTo(0, 0)
			expect(year().exists()).toBe(false)
			expect(posthog.capture).toHaveBeenCalledTimes(1)
			expect(posthog.capture).toHaveBeenLastCalledWith(
				'project_browsed',
				expect.objectContaining({ project_slug: 'jin', method: 'restart' }),
			)
		})

		it('goes straight there with reduced motion', async () => {
			lastTuned.index = 0
			openPhone(true)
			await again().trigger('click')
			await pass(0)
			expect(dial()).toBe(HOME_STATION)
			expect(year().exists()).toBe(false)
		})

		it('gives way to a tap on a picture', async () => {
			lastTuned.index = 0
			openPhone(false)
			await pass(1500)
			await again().trigger('click')
			await pass(700)
			await tile(5).trigger('pointerdown')
			await tile(5).trigger('click')
			await pass(3000)
			expect(dial()).toBe(5)
			expect(strip().element.scrollLeft).toBeCloseTo((HOME_STATION - 5) * TILE, 0)
			expect(year().exists()).toBe(false)
		})

		it('can be tabbed to only where it can be seen', async () => {
			openPhone(true)
			expect(again().attributes('tabindex')).toBe('-1')
			await tile(0).trigger('click')
			await pass(0)
			expect(again().attributes('tabindex')).toBe('0')
		})

		describe('by pulling past the end', () => {
			const receiver = () => wrapper.get('.receiver').element as HTMLElement
			const drawn = () =>
				Number(wrapper.get<HTMLElement>('.holder').element.style.getPropertyValue('--tug'))

			async function openAt(index: number, reduced = false) {
				lastTuned.index = index
				openPhone(reduced)
				receiver().getBoundingClientRect = () => ({ left: 0, top: 0, width: 390 }) as DOMRect
				Object.defineProperty(receiver(), 'clientWidth', { value: 390 })
				wrapper.get('.stage').element.setPointerCapture = () => {}
				await pass(1500)
			}

			/** The same pull, made on the picture or on the strip. */
			const send = {
				picture: async (type: 'down' | 'move' | 'up' | 'cancel', x: number) => {
					wrapper.get('.stage').element.dispatchEvent(
						Object.assign(new MouseEvent(`pointer${type}`, { clientX: x, bubbles: true }), {
							pointerId: 1,
						}),
					)
					await pass(50)
				},
				strip: async (type: 'down' | 'move' | 'up' | 'cancel', x: number) => {
					const name = { down: 'start', move: 'move', up: 'end', cancel: 'cancel' }[type]
					const on = type === 'down' || type === 'move'
					await strip().trigger(`touch${name}`, { touches: on ? [{ clientX: x, clientY: 0 }] : [] })
					await pass(50)
				},
			}

			describe.each(['picture', 'strip'] as const)('on the %s', (where) => {
				const act = send[where]

				it('stretches the line, asks to let go, then runs back', async () => {
					await openAt(0)
					await act('down', 300)
					await act('move', 255)
					expect(drawn()).toBeCloseTo(0.5, 1)
					expect(again().text()).toBe('Start again')
					await act('move', 200)
					expect(drawn()).toBe(1)
					expect(again().text()).toBe('Let go')
					expect(posthog.capture).not.toHaveBeenCalled()
					await act('up', 200)
					expect(drawn()).toBe(0)
					await pass(2500)
					expect(dial()).toBe(HOME_STATION)
					expect(strip().element.scrollLeft).toBeCloseTo(0, 0)
				})

				it('springs off at once from where it was pulled to, and only slows down', async () => {
					await openAt(0)
					await act('down', 300)
					await act('move', 180)
					await pass(500)
					const { style } = wrapper.get<HTMLElement>('.holder').element
					/** How far to the left the pictures are, in pixels. */
					const left = () =>
						strip().element.scrollLeft -
						parseFloat(/translateX\((.+)px\)/.exec(style.transform)?.[1] ?? '0')
					const places = [left()]
					expect(places[0]).toBeGreaterThan(HOME_STATION * TILE + 20)
					await act('up', 180)
					places.push(left())
					for (let i = 0; i < 8; i++) {
						// Five frames at a time.
						await pass(80)
						places.push(left())
					}
					const moved = places.slice(1).map((p, i) => places[i]! - p)
					expect(moved[1]).toBeGreaterThan(TILE)
					for (let i = 2; i < moved.length; i++) expect(moved[i]).toBeLessThan(moved[i - 1]!)
				})

				it.each([
					['let go early', 'up', 240],
					['slid back', 'up', 290],
					['taken over by the browser', 'cancel', 180],
				] as const)('does nothing when %s', async (_, how, x) => {
					await openAt(0)
					await act('down', 300)
					await act('move', 180)
					await act('move', x)
					await act(how, x)
					await pass(2500)
					expect(dial()).toBe(0)
					expect(drawn()).toBe(0)
					expect(wrapper.get<HTMLElement>('.holder').element.style.transform).toBe('')
					expect(posthog.capture).not.toHaveBeenCalled()
				})

				it('works with reduced motion', async () => {
					await openAt(0, true)
					await act('down', 300)
					await act('move', 180)
					expect(drawn()).toBe(1)
					await act('up', 180)
					expect(dial()).toBe(HOME_STATION)
				})
			})

			it('ignores the swipe that arrives at the end, and one straight after it', async () => {
				await openAt(1)
				await send.picture('down', 380)
				await send.picture('move', 20)
				expect(drawn()).toBe(0)
				await send.picture('up', 20)
				await send.picture('down', 300)
				await send.picture('move', 180)
				expect(drawn()).toBe(0)
				await send.picture('up', 180)
				await pass(2000)
				expect(dial()).toBe(0)
			})

			it('ignores the strip until it has glided to a stop', async () => {
				await openAt(3)
				await pull(HOME_STATION * TILE)
				await send.strip('move', 100)
				expect(drawn()).toBe(0)
				await strip().trigger('touchend')
				await send.strip('down', 300)
				await send.strip('move', 180)
				expect(drawn()).toBe(0)
				await send.strip('up', 180)
				await pass(2000)
				expect(dial()).toBe(0)
				await send.strip('down', 300)
				await send.strip('move', 180)
				expect(drawn()).toBe(1)
			})

			it('leaves scrolling the page and pulling the other way alone', async () => {
				await openAt(0)
				for (const [x, y] of [
					[290, 80],
					[340, 0],
				]) {
					await send.strip('down', 300)
					await strip().trigger('touchmove', { touches: [{ clientX: x, clientY: y }] })
					await send.strip('move', 150)
					expect(drawn()).toBe(0)
					await send.strip('up', 150)
				}
			})
		})
	})
})
