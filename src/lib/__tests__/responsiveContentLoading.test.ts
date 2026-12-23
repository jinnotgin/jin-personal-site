import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { getPost } from '@/lib/postMarkdown'
import { getProject } from '@/lib/projects'

describe('responsive content loading', () => {
	it('attaches responsive AVIF and WebP variants to project images', async () => {
		const project = await getProject('now-in-singapore')

		expect(project?.images?.length).toBeGreaterThan(0)
		for (const image of project!.images!) {
			expect(image.responsive).toBeDefined()
			expect(image.responsive?.sources.map((s) => s.type)).toEqual(['image/avif', 'image/webp'])
			expect(image.responsive?.fallback).toMatch(/\.webp$/)
		}
	})

	it('renders inline project screenshots with responsive assets', async () => {
		const project = await getProject('skills-framework-explorer')

		expect(project?.html).toContain('<picture class="content-picture">')
		expect(project?.html).toContain('type="image/avif"')
		expect(project?.html).not.toContain('src="./skill-reader.png"')
	})

	it('renders responsive picture elements for writing posts in dated folders', async () => {
		const post = await getPost('building-without-a-spec-xiexie-opus-5-5')

		expect(post).toBeDefined()
		expect(post!.html).toContain('<picture class="content-picture">')
		expect(post!.html).toContain('type="image/avif"')
		expect(post!.html).toContain('type="image/webp"')
	})

	it('revalidates unhashed /content/* assets instead of caching stale files for 24h', () => {
		const headers = readFileSync(join(process.cwd(), 'public/_headers'), 'utf8')
		const match = /^\/content\/\*\r?\n\s+Cache-Control:\s*(.+)$/m.exec(headers)

		expect(match?.[1]?.trim()).toBe('public, max-age=0, must-revalidate')
	})
})
