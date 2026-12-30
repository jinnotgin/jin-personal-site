import { createHash, randomUUID } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import path from 'node:path'

import sharp from 'sharp'

import { createGeneratedFiles } from './generatedFiles.mjs'

const sourcePattern = /\.(jpe?g|png)$/i
const widths = [640, 960, 1400]
const formats = [
	// Effort 4 takes about four times as long for files that are only 3% smaller.
	{ name: 'avif', options: { quality: 50, effort: 3 } },
	{ name: 'webp', options: { quality: 80, effort: 4 } },
]
/** Records what each variant was made from, and a digest that proves it is whole. Lives beside the variants, so they travel together. */
const indexName = '.index.json'

/** The full width is always kept: the image viewer shows it. A width just below it adds nothing. */
export function variantWidths(fullWidth) {
	return [...widths.filter((width) => width * 1.15 <= fullWidth || width === fullWidth), fullWidth]
		.filter((width, index, all) => all.indexOf(width) === index)
}

async function walk(dir) {
	const files = []
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const fullPath = path.join(dir, entry.name)
		if (entry.isDirectory()) {
			if (entry.name !== 'scratchpad') files.push(...(await walk(fullPath)))
		} else if (entry.isFile() && sourcePattern.test(entry.name)) {
			files.push(fullPath)
		}
	}
	return files
}

/** On failure it starts nothing more, and waits for what is running before it throws. */
async function mapLimit(items, limit, run) {
	const results = []
	const errors = []
	let next = 0
	const worker = async () => {
		while (next < items.length && !errors.length) {
			const index = next++
			try {
				results[index] = await run(items[index])
			} catch (error) {
				errors.push(error)
			}
		}
	}
	await Promise.all(Array.from({ length: limit }, worker))
	if (errors.length) throw errors[0]
	return results
}

const toPosix = (value) => value.split(path.sep).join('/')
const sha256 = (value) => createHash('sha256').update(value).digest('hex')

async function readIndex(dir) {
	try {
		return JSON.parse(await readFile(path.join(dir, indexName), 'utf8'))
	} catch {
		return undefined
	}
}

/**
 * Variants are named after their source without its extension. When that would give two sources
 * the same name, as with `cover.png` and `cover.jpg`, both get their extension: `cover-png` and
 * `cover-jpg`. Case is ignored, because macOS and Windows ignore it.
 */
function variantNames(files, contentRoot) {
	const sources = files.map((file) => {
		const relative = toPosix(path.relative(contentRoot, file))
		const extension = path.extname(relative)
		return { file, relative, extension, name: relative.slice(0, -extension.length) }
	})
	const uses = new Map()
	for (const { name } of sources) {
		uses.set(name.toLowerCase(), (uses.get(name.toLowerCase()) ?? 0) + 1)
	}

	const names = new Map()
	const taken = new Map()
	for (const { file, relative, extension, name } of sources) {
		const isShared = uses.get(name.toLowerCase()) > 1
		const unique = isShared ? `${name}-${extension.slice(1).toLowerCase()}` : name
		const other = taken.get(unique.toLowerCase())
		if (other) {
			throw new Error(
				`Rename one of these images, their variants would share a name: ${other} and ${relative}`,
			)
		}
		taken.set(unique.toLowerCase(), relative)
		names.set(file, `content/${unique}`)
	}
	return names
}

/** The saved copy only saves time, so a problem with it must never fail the build. */
async function saveVariants(mediaRoot, cacheRoot) {
	try {
		await rm(cacheRoot, { recursive: true, force: true })
		await cp(mediaRoot, cacheRoot, { recursive: true })
		console.log('Saved image variants for the next build')
	} catch (error) {
		console.warn(`Could not save the image variants: ${error.message}`)
	}
}

/** The bytes of a variant, if the index says they are the ones wanted and they are undamaged. */
async function readVariant(dir, index, name, key) {
	if (index?.[name]?.key !== key) return undefined
	const bytes = await readFile(path.join(dir, name)).catch(() => undefined)
	return bytes && sha256(bytes) === index[name].digest ? bytes : undefined
}

/**
 * Makes the AVIF and WebP variants of every content image. A variant is made again only when
 * the bytes of its source or the settings change. Modified times are not used, because a fresh
 * checkout resets them. `cacheRoot` is an optional folder that outlives the checkout.
 */
export async function optimizeImages({ contentRoot, mediaRoot, cacheRoot }) {
	await mkdir(mediaRoot, { recursive: true })
	// Files are finished here and then moved, so nothing ever reads half of one.
	const workRoot = await mkdtemp(`${mediaRoot}-`)
	try {
		return await updateVariants({ contentRoot, mediaRoot, cacheRoot, workRoot })
	} finally {
		await rm(workRoot, { recursive: true, force: true })
	}
}

async function updateVariants({ contentRoot, mediaRoot, cacheRoot, workRoot }) {
	const write = async (name, contents) => {
		const finished = path.join(workRoot, randomUUID())
		await writeFile(finished, contents)
		await mkdir(path.dirname(path.join(mediaRoot, name)), { recursive: true })
		await rename(finished, path.join(mediaRoot, name))
	}
	const writeIndex = (index) =>
		write(indexName, JSON.stringify(Object.fromEntries(Object.entries(index).sort()), null, 2))

	const files = await walk(contentRoot)
	const names = variantNames(files, contentRoot)
	const previous = (await readIndex(mediaRoot)) ?? {}
	const saved = cacheRoot ? await readIndex(cacheRoot) : undefined
	const index = {}
	const pending = []
	const generated = createGeneratedFiles()
	generated.keep(path.join(mediaRoot, indexName))

	const entries = await mapLimit(files, availableParallelism(), async (file) => {
		const bytes = await readFile(file)
		const metadata = await sharp(bytes).metadata()
		if (!metadata.width || !metadata.height) return undefined

		const sourceHash = sha256(bytes)
		const relative = toPosix(path.relative(contentRoot, file))
		const base = names.get(file)
		const variants = []

		for (const width of variantWidths(metadata.width)) {
			for (const format of formats) {
				const name = `${base}-${width}.${format.name}`
				const key = sha256(
					JSON.stringify([sourceHash, width, format, sharp.versions.sharp, sharp.versions.vips]),
				)
				generated.keep(path.join(mediaRoot, name))
				if (await readVariant(mediaRoot, previous, name, key)) {
					index[name] = previous[name]
				} else {
					pending.push({ bytes, name, key, width, format })
				}
				variants.push({ format: format.name, width, path: `../../.generated/media/${name}` })
			}
		}

		return {
			source: `../content/${relative}`,
			width: metadata.width,
			height: metadata.height,
			variants,
		}
	})

	let encodedCount = 0
	const isStale = pending.length > 0 || Object.keys(previous).length !== Object.keys(index).length
	if (isStale) {
		// Forget the variants about to be replaced first, in case this run is stopped halfway.
		await writeIndex(index)
		await mapLimit(pending, availableParallelism(), async (variant) => {
			const { bytes, name, key, width, format } = variant
			let contents = await readVariant(cacheRoot, saved, name, key)
			if (!contents) {
				encodedCount++
				// From the bytes that were hashed: the file may have been saved again since.
				contents = await sharp(bytes)
					.rotate()
					.resize({ width, withoutEnlargement: true })
					.toFormat(format.name, format.options)
					.toBuffer()
			}
			await write(name, contents)
			index[name] = { key, digest: sha256(contents) }
		})
		await writeIndex(index)
	}
	await generated.prune(mediaRoot)

	const restoredCount = pending.length - encodedCount
	if (restoredCount) console.log(`Restored ${restoredCount} image variants`)
	const savedIsCurrent = saved && JSON.stringify(saved) === JSON.stringify(await readIndex(mediaRoot))
	if (cacheRoot && (encodedCount || !savedIsCurrent)) await saveVariants(mediaRoot, cacheRoot)

	return {
		entries: entries.filter(Boolean).sort((a, b) => a.source.localeCompare(b.source)),
		encoded: encodedCount,
	}
}
