import type { Project, ProjectImage, ProjectLink, ProjectSource } from '@/data/types'
import {
	buildResponsiveImageMap,
	resolveContentAsset,
	resolveMarkdownAssetReferences,
	type ResponsiveImageManifestEntry,
} from '@/lib/contentAssets'
import { renderMarkdown } from '@/lib/renderMarkdown'

const projectSources = import.meta.glob<{
	projectSource: ProjectSource
	assets: Record<string, string>
}>('../../.generated/projects/*.ts')

const projectManifests = import.meta.glob<{ imageManifest: ResponsiveImageManifestEntry[] }>(
	'../../.generated/imageManifest/content/projects/*.ts',
)

const projectCache = new Map<string, Project | undefined>()

function manifestKeyForMarkdown(markdownPath: string): string {
	const contentPath = markdownPath
		.replace(/^\.\.\/content\//, '')
		.replace(/\/index\.md$/, '')
		.replace(/\.md$/, '')
	return `../../.generated/imageManifest/content/${contentPath}.ts`
}

function parseLinks(raw: string[], markdownPath: string, assets: Record<string, string>): ProjectLink[] | undefined {
	const result: ProjectLink[] = []
	for (const item of raw) {
		const sep = item.indexOf('::')
		if (sep === -1) continue
		result.push({
			label: item.slice(0, sep).trim(),
			href: resolveContentAsset(item.slice(sep + 2).trim(), markdownPath, assets),
		})
	}
	return result.length ? result : undefined
}

function parseImages(
	raw: string[],
	markdownPath: string,
	assets: Record<string, string>,
	responsiveImages: ReturnType<typeof buildResponsiveImageMap>,
): ProjectImage[] | undefined {
	const result: ProjectImage[] = []
	for (const item of raw) {
		const sep = item.indexOf('::')
		if (sep === -1) continue
		const src = resolveContentAsset(item.slice(0, sep).trim(), markdownPath, assets)
		result.push({
			src,
			alt: item.slice(sep + 2).trim(),
			...(responsiveImages[src] ? { responsive: responsiveImages[src] } : {}),
		})
	}
	return result.length ? result : undefined
}

export function getCachedProject(slug: string): Project | undefined {
	return projectCache.get(slug)
}

/** An address with no file behind it is already known to be empty. */
export function readProjectCache(slug: string) {
	return projectCache.has(slug) || !projectSources[`../../.generated/projects/${slug}.ts`]
		? ({ hit: true, value: projectCache.get(slug) } as const)
		: ({ hit: false } as const)
}

export function seedProjectCache(project: Project) {
	projectCache.set(project.slug, project)
}

export async function getProject(slug: string): Promise<Project | undefined> {
	if (projectCache.has(slug)) return projectCache.get(slug)

	const sourceLoader = projectSources[`../../.generated/projects/${slug}.ts`]
	if (!sourceLoader) {
		projectCache.set(slug, undefined)
		return undefined
	}
	const { projectSource, assets } = await sourceLoader()

	const manifestLoader = projectManifests[manifestKeyForMarkdown(projectSource.markdownPath)]
	const manifest = manifestLoader ? (await manifestLoader()).imageManifest : []
	const responsiveImages = buildResponsiveImageMap(manifest, assets)

	const links = parseLinks(projectSource.rawLinks, projectSource.markdownPath, assets)
	const images = parseImages(projectSource.rawImages, projectSource.markdownPath, assets, responsiveImages)
	const body = resolveMarkdownAssetReferences(projectSource.body.trim(), projectSource.markdownPath, assets)

	const project = {
		...projectSource.meta,
		...(links ? { links } : {}),
		...(images ? { images } : {}),
		html: renderMarkdown(body, responsiveImages),
	}
	projectCache.set(slug, project)
	return project
}
