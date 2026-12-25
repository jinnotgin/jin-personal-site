import type { Post, WritingPostSource } from '@/data/types'
import {
	buildResponsiveImageMap,
	resolveMarkdownAssetReferences,
	type ResponsiveImageManifestEntry,
} from '@/lib/contentAssets'
import { renderMarkdown } from '@/lib/renderMarkdown'

const postSources = import.meta.glob<{
	postSource: WritingPostSource
	assets: Record<string, string>
}>('../../.generated/writing/posts/*.ts')

const postManifests = import.meta.glob<{ imageManifest: ResponsiveImageManifestEntry[] }>(
	'../../.generated/imageManifest/content/writing/**/*.ts',
)

const postCache = new Map<string, Post | undefined>()

function firstMarkdownImage(body: string): Post['image'] {
	const match = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'))?\)/.exec(body)
	if (!match || !match[2]) return undefined
	return {
		src: match[2],
		alt: match[1] || 'Writing preview image',
	}
}

function manifestKeyForMarkdown(markdownPath: string): string {
	const contentPath = markdownPath
		.replace(/^\.\.\/content\//, '')
		.replace(/\/index\.md$/, '')
		.replace(/\.md$/, '')
	return `../../.generated/imageManifest/content/${contentPath}.ts`
}

export function getCachedPost(slug: string): Post | undefined {
	return postCache.get(slug)
}

/** An address with no file behind it is already known to be empty. */
export function readPostCache(slug: string) {
	return postCache.has(slug) || !postSources[`../../.generated/writing/posts/${slug}.ts`]
		? ({ hit: true, value: postCache.get(slug) } as const)
		: ({ hit: false } as const)
}

export function seedPostCache(post: Post) {
	postCache.set(post.slug, post)
}

export async function getPost(slug: string): Promise<Post | undefined> {
	if (postCache.has(slug)) return postCache.get(slug)

	const sourceLoader = postSources[`../../.generated/writing/posts/${slug}.ts`]
	if (!sourceLoader) {
		postCache.set(slug, undefined)
		return undefined
	}
	const { postSource, assets } = await sourceLoader()
	if (postSource.meta.status !== 'published') {
		postCache.set(slug, undefined)
		return undefined
	}

	const manifestLoader = postManifests[manifestKeyForMarkdown(postSource.markdownPath)]
	const manifest = manifestLoader ? (await manifestLoader()).imageManifest : []
	const responsiveImages = buildResponsiveImageMap(manifest, assets)

	const resolvedBody = resolveMarkdownAssetReferences(postSource.body, postSource.markdownPath, assets)
	const words = resolvedBody.trim().split(/\s+/).filter(Boolean).length
	const image = firstMarkdownImage(resolvedBody)

	const post = {
		...postSource.meta,
		...(image ? { image } : {}),
		...(postSource.prev ? { prev: postSource.prev } : {}),
		...(postSource.next ? { next: postSource.next } : {}),
		html: renderMarkdown(resolvedBody, responsiveImages),
		readingMinutes: Math.max(1, Math.round(words / 200)),
	}
	postCache.set(slug, post)
	return post
}
