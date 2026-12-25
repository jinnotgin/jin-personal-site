import { describe, expect, it } from 'vitest'
import { isUnder, quickNav } from '@/lib/siteNav'

const labels = (path: string) => quickNav(path).map((item) => item.label)

describe('quickNav', () => {
	it('shows Journey third when no other page needs the spot', () => {
		for (const path of ['/', '/writing', '/tools', '/journey', '/nowhere'])
			expect(labels(path)).toEqual(['Writing', 'Tools', 'Journey'])
	})

	it('gives the third spot to the current page when it would be hidden', () => {
		expect(labels('/projects/testforge')).toEqual(['Writing', 'Tools', 'Projects'])
		expect(labels('/shelf/')).toEqual(['Writing', 'Tools', 'Shelf'])
		expect(labels('/contact')).toEqual(['Writing', 'Tools', 'Contact'])
	})
})

describe('isUnder', () => {
	it('matches a page and what is inside it, but not a longer name', () => {
		expect(isUnder('/writing/a-post', '/writing')).toBe(true)
		expect(isUnder('/writing/', '/writing')).toBe(true)
		expect(isUnder('/writings', '/writing')).toBe(false)
	})
})
