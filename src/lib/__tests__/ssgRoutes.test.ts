import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { contentSlugs } from '../../../ssg-routes'

describe('SSG content routes', () => {
	afterEach(() => vi.restoreAllMocks())

	it('collects nested writing routes from frontmatter slugs', () => {
		expect(contentSlugs('writing')).toContain('building-tools-with-agentic-coding')
	})

	it('collects nested project routes from frontmatter slugs', () => {
		expect(contentSlugs('projects')).toContain('promptpal')
	})
	it('never gives a page to Markdown in a private scratchpad', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ssg-routes-'))
		const post = path.join(root, 'src/content/writing/2026/a-post')
		fs.mkdirSync(path.join(post, 'scratchpad/notes'), { recursive: true })
		fs.writeFileSync(path.join(post, 'index.md'), '---\nslug: a-post\n---\n')
		fs.writeFileSync(path.join(post, 'scratchpad/notes/draft.md'), '---\nslug: private\n---\n')
		vi.spyOn(process, 'cwd').mockReturnValue(root)

		expect(contentSlugs('writing')).toEqual(['a-post'])

		fs.rmSync(root, { recursive: true })
	})
})
