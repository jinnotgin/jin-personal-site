import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import SignalReceiver from '@/components/SignalReceiver.vue'
import { HOME_TONE, PAPER_TONE } from '@/data/tones'
import { chromeOverride } from '@/lib/chrome'
import { lastTuned } from '@/lib/lastTuned'
import { HOME_STATION, stations, toCss, toRgb } from '@/lib/tuner'

vi.mock('posthog-js', () => ({ default: { capture: vi.fn<() => void>() } }))
vi.mock('@/lib/halftone', () => ({ Halftone: { create: () => null } }))
vi.mock('@/lib/signalArt', () => ({
	paintArt: () => {},
	whenPortraitReady: () => () => {},
	STILL_TIME: 1,
}))

/** Reports to the observer that allows for the header, not the dial's own. */
let see: (over: boolean) => void
let wrapper: VueWrapper
const css = (hex: string) => toCss(toRgb(hex))
const worn = () => chromeOverride.value

beforeEach(async () => {
	vi.useFakeTimers()
	vi.stubGlobal('matchMedia', () => ({ matches: false }))
	vi.stubGlobal(
		'ResizeObserver',
		class {
			observe() {}
			disconnect() {}
		},
	)
	vi.stubGlobal(
		'IntersectionObserver',
		class {
			constructor(tell: (entries: unknown[]) => void, options: { rootMargin?: string }) {
				if (options.rootMargin) see = (isIntersecting) => tell([{ isIntersecting }])
			}
			observe() {}
			disconnect() {}
		},
	)
	lastTuned.index = null
	sessionStorage.clear()
	wrapper = mount(SignalReceiver, {
		global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
	})
	await vi.advanceTimersByTimeAsync(100)
})

afterEach(() => {
	wrapper.unmount()
	vi.useRealTimers()
	vi.unstubAllGlobals()
})

describe('header over the dial', () => {
	it('eases to paper past the dial, and back', async () => {
		see(true)
		expect(worn()?.bg).toBe(css(HOME_TONE.bg))
		see(false)
		expect(worn()).toEqual({ ...PAPER_TONE, ease: true })
		await vi.advanceTimersByTimeAsync(500)
		expect(worn()).toEqual({ ...PAPER_TONE, ease: true })
		see(true)
		expect(worn()).toEqual({ bg: css(HOME_TONE.bg), ink: css(HOME_TONE.ink), ease: true })
	})

	it('stays paper while the dial changes colour, then takes the new one', async () => {
		see(true)
		see(false)
		await wrapper.get('[role=slider]').trigger('keydown', { key: 'ArrowLeft' })
		await vi.advanceTimersByTimeAsync(4000)
		expect(worn()).toEqual({ ...PAPER_TONE, ease: true })
		see(true)
		expect(worn()?.bg).toBe(css(stations[HOME_STATION - 1]!.tone.bg))
	})

	it('wears paper at once when the page opens already scrolled', () => {
		see(false)
		expect(worn()).toEqual({ ...PAPER_TONE, ease: false })
	})
})
