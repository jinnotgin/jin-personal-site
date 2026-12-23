<script setup lang="ts">
import posthog from 'posthog-js'
import SignalStamp from '@/components/SignalStamp.vue'
import { site } from '@/data/site'
import { HOME_TONE } from '@/data/tones'

function trackContactClick(label: string) {
	posthog.capture('contact_link_clicked', { channel: label })
}

const channels = [
	{
		label: 'Email',
		value: site.contact.email,
		href: `mailto:${site.contact.email}`,
		note: 'Easiest way to reach me.',
	},
	{
		label: 'LinkedIn',
		value: 'in/jin-sg',
		href: site.contact.links.find((l) => l.label === 'LinkedIn')!.href,
		note: 'Happy to connect if you want to keep in touch or chat about work.',
	},
	{
		label: 'GitHub',
		value: 'github.com/jinnotgin',
		href: site.contact.links.find((l) => l.label === 'GitHub')!.href,
		note: 'Where I post open source projects and experiments. Also the best way to see what I’m up to these days.',
	},
]
</script>

<template>
	<div class="contact">
		<div class="call" aria-hidden="true">
			<SignalStamp art="contact" :tone="HOME_TONE" :dots="74" :scale="0.98" live />
		</div>
		<header class="page-head">
			<h1>Get in touch.</h1>
			<p class="lede">
				If something here resonates, reach out. Always glad to start a conversation, no agenda
				needed.
			</p>
		</header>

		<ul class="channels">
			<li v-for="c in channels" :key="c.label">
				<a
					:href="c.href"
					class="channel"
					:target="c.href.startsWith('http') ? '_blank' : undefined"
					:rel="c.href.startsWith('http') ? 'noopener me' : undefined"
					@click="trackContactClick(c.label)"
				>
					<span class="c-label">{{ c.label }}</span>
					<span class="c-value display">{{ c.value }}</span>
					<span class="c-note">{{ c.note }}</span>
				</a>
			</li>
		</ul>
	</div>
</template>

<style scoped>
.contact {
	--gutter: clamp(1.25rem, 4vw, 3.5rem);
	position: relative;
	padding: clamp(2rem, 4vw, 3.5rem) var(--gutter) clamp(2rem, 5vw, 4rem);
	margin-bottom: calc(-1 * clamp(4rem, 9vw, 8rem));
	background: #1d3a2c;
	color: #e8f0d6;
	overflow: clip;
}
.contact :focus-visible {
	outline-color: currentColor;
}
.call {
	position: absolute;
	top: 0;
	right: 0;
	width: min(46vw, 42rem);
	aspect-ratio: 1;
}
.page-head {
	position: relative;
	width: 52%;
	margin-bottom: clamp(3rem, 9vw, 8rem);
}
.page-head h1,
.page-head .lede {
	color: inherit;
}
/* Runs to both page edges, so the rings set behind it like a horizon. */
.channels {
	position: relative;
	margin: 0 calc(-1 * var(--gutter));
	padding: 0 var(--gutter);
	background: #1d3a2c;
}
.channel {
	display: grid;
	grid-template-columns: 7rem minmax(0, 1fr) minmax(0, 20rem);
	align-items: baseline;
	gap: 0.3rem 2rem;
	padding: 1.3rem 0 1.5rem;
	border-top: 2px solid currentColor;
	text-decoration: none;
}
.c-label {
	font-weight: 700;
}
.c-value {
	font-size: clamp(2.3rem, 1rem + 5.2vw, 6rem);
	overflow-wrap: anywhere;
}
.channel:hover .c-value {
	text-decoration: underline;
	text-decoration-thickness: 0.05em;
	text-underline-offset: 0.08em;
}
@media (max-width: 860px) {
	.call {
		position: relative;
		width: auto;
		height: 62vw;
		margin: -2rem -1.25rem 0;
		aspect-ratio: auto;
	}
	.page-head {
		width: auto;
	}
	.channel {
		grid-template-columns: 1fr;
	}
}
</style>
