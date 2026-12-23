import { describe, expect, it } from 'vitest'

import { threads } from '@/data/threads'
import { filteredTileSize } from '@/lib/projectWall'
import { listProjects } from '@/lib/projectsIndex'

const CELLS = { '': 1, 'is-wide': 2, 'is-big': 4 }
const sizes = (count: number) => Array.from({ length: count }, (_, i) => filteredTileSize(i, count))

describe('filtered project wall', () => {
	it('fills every row, whatever the count', () => {
		const counts = Array.from({ length: 23 }, (_, i) => i + 2)
		const holes = counts.filter((n) => sizes(n).reduce((sum, s) => sum + CELLS[s], 0) % 4)
		expect(holes).toEqual([])
	})

	it('gives the spare room to the newest projects', () => {
		expect(sizes(2)).toEqual(['is-wide', 'is-wide'])
		expect(sizes(3)).toEqual(['is-wide', '', ''])
		expect(sizes(4)).toEqual(['', '', '', ''])
		expect(sizes(5)).toEqual(['is-big', '', '', '', ''])
	})

	it('has at least two projects in every thread, as one cannot fill a row', () => {
		const lonely = threads.filter(
			({ id }) => listProjects().filter((p) => p.threads.includes(id)).length < 2,
		)
		expect(lonely).toEqual([])
	})
})
