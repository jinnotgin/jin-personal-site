<script setup lang="ts">
defineProps<{ what: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
	<div class="load-failed" role="alert">
		<p class="lede">Couldn’t load {{ what }}. Check your connection.</p>
		<button type="button" class="link" @click="$emit('retry')">Try again</button>
	</div>
</template>

<style scoped>
button {
	min-height: 44px;
	padding: 0;
	border: 0;
	background: none;
	font: inherit;
	cursor: pointer;
}
</style>
