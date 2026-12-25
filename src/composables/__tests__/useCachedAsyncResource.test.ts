import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useCachedAsyncResource } from '@/composables/useCachedAsyncResource'
import { recoverFromSkew } from '@/lib/deploymentSkew'

vi.mock('@/lib/deploymentSkew', () => ({ recoverFromSkew: vi.fn() }))

const load = vi.fn<(key: string) => Promise<string>>()
const key = ref('a')

function open() {
	let resource!: ReturnType<typeof useCachedAsyncResource<string>>
	mount({
		setup() {
			resource = useCachedAsyncResource(key, () => ({ hit: false }), load)
			return () => null
		},
	})
	return resource
}

beforeEach(() => {
	key.value = 'a'
	load.mockReset()
})

it('keeps showing the loading state while the page reloads', async () => {
	vi.mocked(recoverFromSkew).mockReturnValue(true)
	load.mockRejectedValue(new Error('missing'))
	const { isLoading, hasFailed } = open()
	await flushPromises()
	expect(isLoading.value).toBe(true)
	expect(hasFailed.value).toBe(false)
})

it('reports a failure that a reload cannot fix, and can try again', async () => {
	vi.mocked(recoverFromSkew).mockReturnValue(false)
	load.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('text')
	const { data, isLoading, hasFailed, load: retry } = open()
	await flushPromises()
	expect(isLoading.value).toBe(false)
	expect(hasFailed.value).toBe(true)

	const retried = retry()
	expect(isLoading.value).toBe(true)
	expect(hasFailed.value).toBe(true)
	await retried
	expect(hasFailed.value).toBe(false)
	expect(data.value).toBe('text')
})

it('ignores a failure for something no longer wanted', async () => {
	vi.mocked(recoverFromSkew).mockReset()
	load.mockRejectedValueOnce(new Error('late')).mockResolvedValueOnce('b text')
	const { hasFailed } = open()
	key.value = 'b'
	await flushPromises()
	expect(recoverFromSkew).not.toHaveBeenCalled()
	expect(hasFailed.value).toBe(false)
})
