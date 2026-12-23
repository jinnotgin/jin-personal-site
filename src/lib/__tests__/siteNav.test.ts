import { describe, expect, it } from 'vitest'
import { isUnder, quickNav } from '@/lib/siteNav'

const labels = (path: string) => quickNav(path).map((item) => item.label)

describe('quickNav', () => {
	it('shows Tools third when no other page needs the spot', () => {
		for (const path of ['/', '/writing', '/projects/testforge', '/tools', '/nowhere'])
			expect(labels(path)).toEqual(['Writing', 'Projects', 'Tools'])
	})

	it('gives the third spot to the current page when it would be hidden', () => {
		expect(labels('/journey')).toEqual(['Writing', 'Projects', 'Journey'])
		expect(labels('/shelf/')).toEqual(['Writing', 'Projects', 'Shelf'])
		expect(labels('/contact')).toEqual(['Writing', 'Projects', 'Contact'])
	})
})

describe('isUnder', () => {
	it('matches a page and what is inside it, but not a longer name', () => {
		expect(isUnder('/writing/a-post', '/writing')).toBe(true)
		expect(isUnder('/writing/', '/writing')).toBe(true)
		expect(isUnder('/writings', '/writing')).toBe(false)
	})
})
