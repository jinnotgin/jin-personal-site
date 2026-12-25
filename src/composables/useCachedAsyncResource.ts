import { onMounted, onServerPrefetch, ref, shallowRef, watch, type WatchSource } from 'vue'
import { recoverFromSkew } from '@/lib/deploymentSkew'

type CacheResult<T> = { hit: true; value: T | undefined } | { hit: false }

export function useCachedAsyncResource<T>(
	keySource: WatchSource<string>,
	readCache: (key: string) => CacheResult<T>,
	load: (key: string) => Promise<T | undefined>,
) {
	const readKey = () => (typeof keySource === 'function' ? keySource() : keySource.value)
	const initial = readCache(readKey())
	const data = shallowRef<T | undefined>(initial.hit ? initial.value : undefined)
	const isLoading = ref(!initial.hit)
	/** Stays true during another try, so the page can keep its place. */
	const hasFailed = ref(false)

	async function loadKey(key = readKey()) {
		const cached = readCache(key)
		if (cached.hit) {
			data.value = cached.value
			hasFailed.value = false
			isLoading.value = false
			return cached.value
		}

		isLoading.value = true
		try {
			const loaded = await load(key)
			data.value = loaded
			hasFailed.value = false
			isLoading.value = false
			return loaded
		} catch (error) {
			// A build must stop rather than publish a page without its content.
			if (import.meta.env.SSR) throw error
			if (key !== readKey()) return undefined
			// Stay on the loading state while the page reloads.
			if (recoverFromSkew(error)) return undefined
			data.value = undefined
			hasFailed.value = true
			isLoading.value = false
			return undefined
		}
	}

	onServerPrefetch(() => loadKey())

	onMounted(() => {
		if (!readCache(readKey()).hit) void loadKey()
	})

	watch(keySource, (key) => {
		hasFailed.value = false
		void loadKey(key)
	})

	return { data, isLoading, hasFailed, load: loadKey }
}
