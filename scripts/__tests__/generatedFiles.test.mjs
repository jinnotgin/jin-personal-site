// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createGeneratedFiles } from '../lib/generatedFiles.mjs'

const past = new Date('2020-01-01')

describe('generated files', () => {
	let root
	beforeEach(() => (root = fs.mkdtempSync(path.join(os.tmpdir(), 'generated-files-'))))
	afterEach(() => fs.rmSync(root, { recursive: true }))

	it('leaves a file alone when its contents are the same', async () => {
		const file = path.join(root, 'a.ts')
		fs.writeFileSync(file, 'same')
		fs.utimesSync(file, past, past)

		await createGeneratedFiles().write(file, 'same')
		expect(fs.statSync(file).mtimeMs).toBe(past.getTime())

		await createGeneratedFiles().write(file, 'new')
		expect(fs.readFileSync(file, 'utf8')).toBe('new')
	})

	it('removes only the files that were not written this time', async () => {
		const files = createGeneratedFiles()
		fs.mkdirSync(path.join(root, 'old'))
		fs.writeFileSync(path.join(root, 'old/stale.ts'), '')
		fs.writeFileSync(path.join(root, 'stale.ts'), '')
		await files.write(path.join(root, 'new/kept.ts'), '')

		await files.prune(root)
		expect(fs.readdirSync(root, { recursive: true }).sort()).toEqual(['new', 'new/kept.ts'])
	})

	// On macOS and Windows both names are the same file, which keeps its old name when written.
	it('keeps files whose name or folder only changed case', async () => {
		fs.mkdirSync(path.join(root, 'Folder'))
		fs.writeFileSync(path.join(root, 'Folder/One.ts'), 'old')
		const files = createGeneratedFiles()
		await files.write(path.join(root, 'folder/one.ts'), 'new')

		await files.prune(root)
		expect(fs.readdirSync(root, { recursive: true }).sort()).toEqual(['folder', 'folder/one.ts'])
		expect(fs.readFileSync(path.join(root, 'folder/one.ts'), 'utf8')).toBe('new')
	})

	it('can leave subfolders and other file types alone', async () => {
		fs.mkdirSync(path.join(root, 'media'))
		fs.writeFileSync(path.join(root, 'media/kept.ts'), '')
		fs.writeFileSync(path.join(root, 'kept.json'), '')
		fs.writeFileSync(path.join(root, 'stale.ts'), '')

		await createGeneratedFiles().prune(root, { extension: '.ts', recursive: false })
		expect(fs.readdirSync(root).sort()).toEqual(['kept.json', 'media'])
	})

	it('does nothing when the folder does not exist', async () => {
		await expect(createGeneratedFiles().prune(path.join(root, 'none'))).resolves.toBeUndefined()
	})
})
