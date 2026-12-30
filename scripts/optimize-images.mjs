import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { createGeneratedFiles } from './lib/generatedFiles.mjs'
import { optimizeImages } from './lib/imageVariants.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const contentRoot = path.join(root, 'src/content')
const generatedRoot = path.join(root, '.generated')
const mediaRoot = path.join(generatedRoot, 'media')
const manifestRoot = path.join(generatedRoot, 'imageManifest')

/**
 * Cloudflare Pages starts every build from a fresh checkout. With its build cache turned on it
 * keeps npm's cache folder between builds, and offers no folder of our own, so the variants are
 * kept inside that one. npm sets this variable for every script it runs.
 */
const cacheRoot =
	process.env.CF_PAGES && process.env.npm_config_cache
		? path.join(process.env.npm_config_cache, '_site-image-variants')
		: undefined

function renderManifest(entries) {
	return `import type { ResponsiveImageManifestEntry } from '@/lib/contentAssets'

export const imageManifest: ResponsiveImageManifestEntry[] = ${JSON.stringify(entries, null, 2)}
`
}

function manifestPathForEntry(entry) {
	const sourceParts = entry.source.split('/')
	const section = sourceParts[2]
	const entryParts =
		section === 'writing' ? sourceParts.slice(3, -1) : sourceParts.slice(3, 4)

	return path.join(manifestRoot, 'content', section, ...entryParts) + '.ts'
}

try {
	const { entries, encoded } = await optimizeImages({ contentRoot, mediaRoot, cacheRoot })

	const manifests = createGeneratedFiles()
	const entriesByManifest = new Map()
	for (const entry of entries) {
		const manifestPath = manifestPathForEntry(entry)
		entriesByManifest.set(manifestPath, [...(entriesByManifest.get(manifestPath) ?? []), entry])
	}
	for (const [manifestPath, contentEntry] of entriesByManifest) {
		await manifests.write(manifestPath, renderManifest(contentEntry))
	}
	await manifests.prune(manifestRoot)

	console.log(`Optimized ${entries.length} images (${encoded} variants encoded)`)
} catch (error) {
	console.error(error)
	process.exitCode = 1
}
