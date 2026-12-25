<script setup lang="ts">
import { useHead } from '@unhead/vue'
import SignalStamp from '@/components/SignalStamp.vue'
import { HOME_TONE } from '@/data/tones'

useHead({ title: 'Not found - Jin', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
	<div class="nf">
		<div class="static"><SignalStamp art="static" :tone="HOME_TONE" :signal="0" :dots="90" live /></div>
		<div class="words">
			<h1 class="display">Only static here.</h1>
			<p>This page doesn’t exist. Try one of these instead.</p>
			<nav class="ways" aria-label="Other pages">
				<RouterLink to="/">Home</RouterLink>
				<RouterLink to="/projects">Projects</RouterLink>
				<RouterLink to="/writing">Writing</RouterLink>
			</nav>
		</div>
	</div>
</template>

<style scoped>
.nf {
	position: relative;
	display: flex;
	align-items: flex-end;
	min-height: calc(100svh - var(--header-height));
	margin-bottom: calc(-1 * clamp(4rem, 9vw, 8rem));
	background: #1d3a2c;
	color: #e8f0d6;
}
.static {
	position: absolute;
	inset: 0;
}
.words {
	position: relative;
	padding: 2rem clamp(1.25rem, 4vw, 3.5rem) 2.5rem;
	background: #1d3a2c;
}
h1 {
	font-size: clamp(3.4rem, 1.6rem + 7.4vw, 8.5rem);
	color: inherit;
}
p {
	margin-top: 1.2rem;
	font-size: var(--text-lg);
}
.ways {
	display: flex;
	gap: 1.5rem;
	margin-top: 0.8rem;
	font-weight: 700;
}
.ways a {
	display: inline-flex;
	align-items: center;
	min-height: 44px;
	text-decoration: underline;
	text-decoration-thickness: 2px;
	text-underline-offset: 0.25em;
}
.ways a:focus-visible {
	outline-color: currentColor;
}
</style>
