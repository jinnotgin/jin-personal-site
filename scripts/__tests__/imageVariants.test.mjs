// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { optimizeImages, variantWidths } from '../lib/imageVariants.mjs'

describe('variant widths', () => {
	it('always keeps the full width, for the image viewer', () => {
		expect(variantWidths(3000)).toEqual([640, 960, 1400, 3000])
		expect(variantWidths(300)).toEqual([300])
		expect(variantWidths(1400)).toEqual([640, 960, 1400])
	})

	it('skips a width that is nearly the full width', () => {
		expect(variantWidths(1512)).toEqual([640, 960, 1512])
		expect(variantWidths(650)).toEqual([650])
	})
})

describe('optimizing images', () => {
	let root, contentRoot, mediaRoot, cacheRoot
	const source = (name) => path.join(contentRoot, 'projects/a', name)
	const media = (name) => path.join(mediaRoot, 'content/projects/a', name)
	const draw = (name, width, background) =>
		sharp({ create: { width, height: 10, channels: 3, background } }).toFile(source(name))
	const run = (options = {}) => optimizeImages({ contentRoot, mediaRoot, ...options })

	beforeEach(async () => {
		root = fs.mkdtempSync(path.join(os.tmpdir(), 'image-variants-'))
		contentRoot = path.join(root, 'content')
		mediaRoot = path.join(root, 'generated/media')
		cacheRoot = path.join(root, 'cache')
		fs.mkdirSync(path.join(contentRoot, 'projects/a'), { recursive: true })
		await draw('one.png', 20, 'red')
		await draw('two.png', 20, 'blue')
	})
	afterEach(() => fs.rmSync(root, { recursive: true }))

	it('encodes each image once, whatever its modified time', async () => {
		const first = await run()
		expect(first.encoded).toBe(4)
		expect(first.entries[0]).toEqual({
			source: '../content/projects/a/one.png',
			width: 20,
			height: 10,
			variants: ['avif', 'webp'].map((format) => ({
				format,
				width: 20,
				path: `../../.generated/media/content/projects/a/one-20.${format}`,
			})),
		})

		const future = new Date(Date.now() + 1e6)
		fs.utimesSync(source('one.png'), future, future)
		const second = await run()
		expect(second.encoded).toBe(0)
		expect(second.entries).toEqual(first.entries)
	})

	it('encodes again only the image that changed', async () => {
		await run()
		await draw('one.png', 20, 'green')
		expect((await run()).encoded).toBe(2)
	})

	it('replaces a missing or cut-off variant', async () => {
		await run()
		fs.rmSync(media('one-20.avif'))
		fs.truncateSync(media('two-20.webp'), 3)
		expect((await run()).encoded).toBe(2)
	})

	it('removes the variants of an image that is gone', async () => {
		await run()
		fs.rmSync(source('two.png'))
		await run()
		expect(fs.readdirSync(media('.')).sort()).toEqual(['one-20.avif', 'one-20.webp'])
	})

	it('ignores private scratchpads', async () => {
		fs.mkdirSync(source('scratchpad'))
		fs.copyFileSync(source('one.png'), source('scratchpad/private.png'))
		expect((await run()).entries).toHaveLength(2)
	})

	it('restores variants from the saved copy on a fresh checkout', async () => {
		await run({ cacheRoot })
		fs.rmSync(mediaRoot, { recursive: true })

		expect((await run({ cacheRoot })).encoded).toBe(0)
		expect(fs.existsSync(media('one-20.avif'))).toBe(true)
	})

	it('replaces a damaged variant from the saved copy, even at the same size', async () => {
		await run({ cacheRoot })
		fs.rmSync(mediaRoot, { recursive: true })
		const saved = path.join(cacheRoot, 'content/projects/a/one-20.webp')
		fs.writeFileSync(saved, Buffer.alloc(fs.statSync(saved).size))

		expect((await run({ cacheRoot })).encoded).toBe(1)
		expect((await sharp(media('one-20.webp')).metadata()).width).toBe(20)
	})

	it('starts over when the saved copy has the wrong shape', async () => {
		await run({ cacheRoot })
		fs.rmSync(mediaRoot, { recursive: true })
		fs.rmSync(path.join(cacheRoot, 'content'), { recursive: true })
		fs.writeFileSync(path.join(cacheRoot, 'content'), 'not a folder')

		expect((await run({ cacheRoot })).encoded).toBe(4)
		fs.rmSync(mediaRoot, { recursive: true })
		expect((await run({ cacheRoot })).encoded).toBe(0)
	})

	it('takes what it can from a saved copy that is partly missing', async () => {
		await run({ cacheRoot })
		fs.rmSync(mediaRoot, { recursive: true })
		fs.rmSync(path.join(cacheRoot, 'content/projects/a/one-20.avif'))
		expect((await run({ cacheRoot })).encoded).toBe(1)
	})

	it('never writes through a link in the saved copy', async () => {
		await run({ cacheRoot })
		fs.rmSync(mediaRoot, { recursive: true })
		const outside = path.join(root, 'outside')
		fs.mkdirSync(outside)
		fs.rmSync(path.join(cacheRoot, 'content'), { recursive: true })
		fs.symlinkSync(outside, path.join(cacheRoot, 'content'))

		await run({ cacheRoot })
		expect(fs.readdirSync(outside)).toEqual([])
		expect(fs.lstatSync(path.join(mediaRoot, 'content')).isSymbolicLink()).toBe(false)
	})

	it('swaps in a changed variant whole, so nobody reads half of it', async () => {
		await run()
		const reader = fs.openSync(media('one-20.webp'))
		const before = fs.readFileSync(media('one-20.webp'))
		await draw('one.png', 20, 'green')
		await run()

		expect(fs.readFileSync(media('one-20.webp')).equals(before)).toBe(false)
		expect(fs.readFileSync(reader).equals(before)).toBe(true)
		fs.closeSync(reader)
		expect(fs.readdirSync(path.dirname(mediaRoot))).toEqual(['media'])
	})

	it('still builds when the saved copy cannot be written', async () => {
		fs.writeFileSync(path.join(root, 'file'), '')
		expect((await run({ cacheRoot: path.join(root, 'file/cache') })).encoded).toBe(4)
	})

	it.each(['one.jpg', 'ONE.jpg'])('adds the extension when one.png meets %s', async (other) => {
		await draw(other, 20, 'green')
		const { entries, encoded } = await run()

		expect(encoded).toBe(6)
		const stem = path.parse(other).name
		expect(fs.readdirSync(media('.')).sort()).toEqual(
			[`${stem}-jpg-20`, 'one-png-20', 'two-20'].flatMap((n) => [`${n}.avif`, `${n}.webp`]).sort(),
		)
		const jpg = entries.find((entry) => entry.source.endsWith(other))
		expect(jpg.variants[0].path).toMatch(new RegExp(`/${stem}-jpg-20.avif$`))
		expect((await run()).encoded).toBe(0)
	})

	it('names both images when even the extension cannot tell them apart', async () => {
		await draw('one.jpg', 20, 'green')
		await draw('one-png.jpg', 20, 'green')
		await expect(run()).rejects.toThrow(/one-png\.jpg.*one\.png|one\.png.*one-png\.jpg/)
	})

	it('copes with two runs at once', async () => {
		await Promise.all([run(), run()])
		expect((await run()).encoded).toBe(0)
		expect(fs.readdirSync(media('.'))).toHaveLength(4)
	})
})
