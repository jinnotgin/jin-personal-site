<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

/** Says why something is missing and tries again, on paper or on a project's colours. */
const props = defineProps<{ busy: boolean }>()
const emit = defineEmits<{ retry: [] }>()
const trying = defineModel<boolean>('trying', { default: false })

/** A try can fail at once, so it stays on screen long enough to be seen. */
const SEEN = 800
const again = ref(false)
const offline = ref(!navigator.onLine)
let waited = false
let timer: ReturnType<typeof setTimeout> | undefined

function settle() {
	if (!trying.value || !waited || props.busy) return
	trying.value = false
	again.value = true
}

function retry() {
	if (trying.value) return
	trying.value = true
	waited = false
	timer = setTimeout(() => {
		waited = true
		settle()
	}, SEEN)
	emit('retry')
}

watch(() => props.busy, settle)

function onConnection() {
	offline.value = !navigator.onLine
}
function onOnline() {
	offline.value = false
	retry()
}
onMounted(() => {
	window.addEventListener('online', onOnline)
	window.addEventListener('offline', onConnection)
})
onBeforeUnmount(() => {
	clearTimeout(timer)
	trying.value = false
	window.removeEventListener('online', onOnline)
	window.removeEventListener('offline', onConnection)
})
</script>

<template>
	<div class="load-failed">
		<p role="status">
			<template v-if="offline">You’re offline. This will load when you’re back.</template>
			<template v-else-if="again">Still not loading. Check your connection, or give it a minute.</template>
			<template v-else>Check your connection, then try again.</template>
		</p>
		<!-- Not `disabled`, which would drop keyboard focus. -->
		<button type="button" :aria-disabled="trying" @click="retry">
			{{ trying ? 'Trying…' : 'Try again' }}
		</button>
	</div>
</template>

<style scoped>
.load-failed {
	--ground: var(--bg, var(--color-paper));
	--text: var(--ink, var(--color-ink));
	font-size: var(--text-lg);
}
p {
	margin: 0 0 1.4rem;
}
button {
	min-width: 8.5rem;
	min-height: 52px;
	padding: 0.45rem 1.4rem;
	border: 2px solid var(--text);
	background: var(--text);
	color: var(--ground);
	font: inherit;
	font-weight: 700;
	cursor: pointer;
}
button:hover,
button[aria-disabled='true'] {
	background: var(--ground);
	color: var(--text);
}
button[aria-disabled='true'] {
	cursor: default;
}
</style>
