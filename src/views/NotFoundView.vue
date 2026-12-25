<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useHead } from '@unhead/vue'
import LostKite from '@/components/LostKite.vue'
import { HOME_TONE } from '@/data/tones'
import { chromeOverride } from '@/lib/chrome'
import { callHome } from '@/lib/lastTuned'

useHead({ title: 'Not found - Jin', meta: [{ name: 'robots', content: 'noindex' }] })

const words = ref<HTMLElement | null>(null)

// Post and project addresses can lead here too, and their header starts in other colours.
if (typeof window !== 'undefined') chromeOverride.value = HOME_TONE
onBeforeUnmount(() => {
	chromeOverride.value = null
})
</script>

<template>
	<div class="nf">
		<div class="picture"><LostKite :words="words" /></div>
		<div ref="words" class="words">
			<h1 class="display">This page got away.</h1>
			<p>There’s nothing at this address. The link may be old, or have a typo in it.</p>
			<RouterLink to="/" class="home" @click.exact="callHome">Back to home</RouterLink>
		</div>
	</div>
</template>

<style scoped>
/* Stops short of the fold, so the footer's first dots show as the ground the flyer stands on. */
.nf {
	position: relative;
	display: flex;
	align-items: flex-end;
	min-height: max(31rem, calc(100svh - var(--header-height) - 3.5rem));
	margin-bottom: calc(-1 * clamp(4rem, 9vw, 8rem));
	padding: 2rem clamp(1.25rem, 4vw, 3.5rem) clamp(2rem, 4vw, 3.5rem);
	background: #1d3a2c;
	color: #e8f0d6;
}
.picture {
	position: absolute;
	inset: 0;
}
.words {
	position: relative;
	max-width: min(50%, 34rem);
}
h1 {
	margin: 0;
	color: inherit;
	font-size: clamp(3.4rem, 1.6rem + 7.4vw, 8.5rem);
}
p {
	max-width: 36ch;
	margin: 1.2rem 0 0;
	font-size: var(--text-lg);
}
.home {
	display: inline-flex;
	align-items: center;
	min-height: 52px;
	margin-top: 1.6rem;
	padding: 0.45rem 1.4rem;
	border: 2px solid #e8f0d6;
	background: #e8f0d6;
	color: #1d3a2c;
	font-size: var(--text-lg);
	font-weight: 700;
	text-decoration: none;
}
.home:hover {
	background: #1d3a2c;
	color: #e8f0d6;
}
.home:focus-visible {
	outline-color: #e8f0d6;
}
@media (max-width: 759px) {
	.words {
		max-width: none;
	}
}
</style>
