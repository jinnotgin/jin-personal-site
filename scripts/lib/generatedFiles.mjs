import { mkdir, readFile, readdir, rename, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * Writes generated files without touching the ones that are already right, so Vite and
 * TypeScript can tell what really changed. `prune` then removes what was not written.
 */
export function createGeneratedFiles() {
	const kept = new Set()
	/** Every kept file and the folders above it, by lower-case path. */
	const keptByLowerCase = new Map()

	function keep(file) {
		let current = path.resolve(file)
		kept.add(current)
		while (!keptByLowerCase.has(current.toLowerCase())) {
			keptByLowerCase.set(current.toLowerCase(), current)
			current = path.dirname(current)
		}
	}

	/**
	 * After a rename that only changes case, macOS and Windows still list the old name for the
	 * file or folder just written. Give it the new name, so it is not taken for a leftover.
	 */
	async function correctCase(fullPath) {
		const wanted = keptByLowerCase.get(fullPath.toLowerCase())
		if (!wanted || wanted === fullPath) return fullPath
		const [listed, written] = await Promise.all([stat(fullPath), stat(wanted).catch(() => undefined)])
		if (listed.ino !== written?.ino || listed.dev !== written.dev) return fullPath
		await rename(fullPath, wanted)
		return wanted
	}

	async function write(file, contents) {
		keep(file)
		const current = await readFile(file, 'utf8').catch(() => undefined)
		if (current === contents) return
		await mkdir(path.dirname(file), { recursive: true })
		await writeFile(file, contents)
	}

	async function prune(dir, { extension = '', recursive = true } = {}) {
		const entries = await readdir(dir, { withFileTypes: true }).catch(() => [])
		await Promise.all(
			entries.map(async (entry) => {
				const fullPath = await correctCase(path.resolve(dir, entry.name))
				if (entry.isDirectory()) {
					if (!recursive) return
					await prune(fullPath, { extension })
					// Fails, as it should, when the folder still holds something.
					await rmdir(fullPath).catch(() => {})
				} else if (entry.name.endsWith(extension) && !kept.has(fullPath)) {
					await rm(fullPath, { force: true })
				}
			}),
		)
	}

	return { write, keep, prune }
}
