import { existsSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { appBySlug, apps } from '@/data/apps'
import { nav } from '@/data/site'
import { getProject } from '@/lib/projects'
import { toolsSeo } from '@/lib/seo'
import { routes } from '@/router/routes'

describe('apps', () => {
	it('lists every app that can be opened', () => {
		expect(apps.map((app) => app.slug)).toEqual([
			'now-in-singapore',
			'pixelpress',
			'shhsaid',
			'xiexie',
			'pinyin-k',
			'skills-framework-explorer',
			'gladden',
		])
	})

	it.each(apps)('$slug has an active project that links to the same address', async (app) => {
		const project = await getProject(app.slug)

		expect(project?.name).toBe(app.name)
		expect(project?.status).toBe('active')
		expect(project?.links?.map((link) => link.href)).toContain(app.url)
	})

	it.each(apps)('$slug has an icon and a screenshot', (app) => {
		for (const file of [app.icon, app.shot]) {
			expect(existsSync(path.join(process.cwd(), 'public', file))).toBe(true)
		}
	})

	it('finds an app by project slug', () => {
		expect(appBySlug('pixelpress')?.name).toBe('PixelPress')
		expect(appBySlug('promptpal')).toBeUndefined()
	})
})

describe('shhsaid rename', () => {
	it('sends the old PromptPal Transcribe address to shhsaid', async () => {
		const router = createRouter({ history: createMemoryHistory(), routes })

		for (const path of ['/projects/promptpal-transcribe', '/tools/promptpal-transcribe']) {
			await router.push(path)
			expect(router.currentRoute.value.path).toBe('/projects/shhsaid')
		}
	})
})

describe('tools page', () => {
	it('has its own route instead of redirecting to projects', () => {
		const route = routes.find((r) => r.path === '/tools')

		expect(route?.name).toBe('tools')
		expect(route?.redirect).toBeUndefined()
	})

	it('replaces the duplicate home link in the navigation', () => {
		expect(nav.map((item) => item.label)).toEqual([
			'Writing',
			'Tools',
			'Projects',
			'Journey',
			'Shelf',
			'Contact',
		])
	})

	it('has its own canonical address', () => {
		expect(toolsSeo().link).toContainEqual({
			rel: 'canonical',
			href: 'https://itsjin.com/tools',
		})
	})
})
