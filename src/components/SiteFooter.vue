<script setup lang="ts">
import { site } from '@/data/site'
const year = new Date().getFullYear()
</script>

<template>
	<footer class="site-footer">
		<div class="horizon" aria-hidden="true"></div>
		<div class="inner">
			<p class="line display">What I’ve built and written, and what I’ve learnt along the way.</p>
			<nav class="links" aria-label="Elsewhere">
				<a
					v-for="l in site.contact.links"
					:key="l.href"
					:href="l.href"
					class="flink"
					:rel="l.href.startsWith('http') ? 'noopener me' : undefined"
					:target="l.href.startsWith('http') ? '_blank' : undefined"
				>
					{{ l.label }}
				</a>
				<span class="colophon">© {{ year }} {{ site.name }}</span>
			</nav>
		</div>
	</footer>
</template>

<style scoped>
.site-footer {
	margin-top: clamp(4rem, 9vw, 8rem);
	background: #1d3a2c;
	color: #e8f0d6;
}
/* The paper breaks up into dots before the page ends. */
.horizon {
	height: 6.5rem;
	background:
		radial-gradient(circle, var(--color-paper) 58%, transparent 61%) 0 0 / 13px 13px,
		radial-gradient(circle, var(--color-paper) 48%, transparent 52%) 0 0 / 13px 13px,
		radial-gradient(circle, var(--color-paper) 37%, transparent 41%) 0 0 / 13px 13px,
		radial-gradient(circle, var(--color-paper) 27%, transparent 31%) 0 0 / 13px 13px,
		radial-gradient(circle, var(--color-paper) 17%, transparent 21%) 0 0 / 13px 13px,
		radial-gradient(circle, var(--color-paper) 9%, transparent 13%) 0 0 / 13px 13px;
	background-repeat: repeat-x;
	background-position:
		0 0,
		0 13px,
		0 26px,
		0 39px,
		0 52px,
		0 65px;
}
.inner {
	display: flex;
	flex-wrap: wrap;
	gap: 2.5rem;
	justify-content: space-between;
	align-items: flex-end;
	padding: 1rem clamp(1.25rem, 4vw, 3.5rem) clamp(3.25rem, 5vw, 4.5rem);
}
.line {
	max-width: 17ch;
	font-size: clamp(2.2rem, 1.4rem + 3.2vw, 4.4rem);
}
.links {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.5rem 1.6rem;
}
.flink {
	display: inline-flex;
	align-items: center;
	min-height: 44px;
	font-weight: 700;
	text-decoration: underline;
	text-decoration-thickness: 2px;
	text-underline-offset: 0.3em;
}
.flink:hover {
	text-decoration-thickness: 4px;
}
.site-footer :focus-visible {
	outline-color: currentColor;
}
</style>
