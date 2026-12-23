<script setup lang="ts">
import { useHead } from '@unhead/vue'
import posthog from 'posthog-js'
import AppRow from '@/components/AppRow.vue'
import SignalReceiver from '@/components/SignalReceiver.vue'
import SignalStamp from '@/components/SignalStamp.vue'
import ThreadTrails from '@/components/ThreadTrails.vue'
import { HOME_TONE } from '@/data/tones'
import { homeLatestPosts, formatDate } from '@/lib/homeWriting'
import { siteSeo } from '@/lib/seo'

useHead(siteSeo())

/** Shown under the headline while the dial is at "Now". */
const FOCUS = 'AI in the software lifecycle'

/** One picture at three strengths, from static to clear. */
const moves = [
	{
		verb: 'Track',
		signal: 0.2,
		text: 'I pay attention to early signals while they are still unclear and messy.',
	},
	{
		verb: 'Build',
		signal: 0.68,
		text: 'I build working tools and prototypes to see what actually changes.',
	},
	{
		verb: 'Understand',
		signal: 1,
		text: 'I look at the second and third-order effects on teams and organisations.',
	},
]

function trackHomePostClick(slug: string, title: string) {
	posthog.capture('home_post_clicked', { post_slug: slug, post_title: title })
}
</script>

<template>
	<div class="home">
		<SignalReceiver :focus="FOCUS" />

		<section class="band band--first" aria-labelledby="moves-title">
			<div class="band-head">
				<h2 id="moves-title" class="display">How I work</h2>
			</div>
			<ol class="moves">
				<li v-for="m in moves" :key="m.verb" class="move">
					<div class="move-picture">
						<SignalStamp
							art="now-in-singapore"
							:tone="HOME_TONE"
							:signal="m.signal"
							:dots="44"
							:scale="0.86"
							live
						/>
					</div>
					<div>
						<h3 class="display">{{ m.verb }}</h3>
						<p>{{ m.text }}</p>
					</div>
				</li>
			</ol>
		</section>

		<section class="band" aria-labelledby="latest-title">
			<div class="band-head">
				<h2 id="latest-title" class="display">What I’m learning</h2>
				<RouterLink to="/writing" class="link">All writing →</RouterLink>
			</div>
			<ul class="latest">
				<li v-for="p in homeLatestPosts" :key="p.slug">
					<RouterLink
						:to="`/writing/${p.slug}`"
						class="post"
						@click="trackHomePostClick(p.slug, p.title)"
					>
						<time :datetime="p.date">{{ formatDate(p.date) }}</time>
						<span class="post-words">
							<span class="post-title">{{ p.title }}</span>
							<span class="post-excerpt">{{ p.excerpt }}</span>
						</span>
					</RouterLink>
				</li>
			</ul>
		</section>

		<section class="band" aria-labelledby="built-title">
			<div class="band-head">
				<h2 id="built-title" class="display">Things I built that you can use</h2>
				<RouterLink to="/tools" class="link">All tools →</RouterLink>
			</div>
			<AppRow />
		</section>

		<section class="band" aria-labelledby="threads-title">
			<div class="band-head">
				<h2 id="threads-title" class="display">The threads I keep returning to</h2>
			</div>
			<ThreadTrails />
		</section>
	</div>
</template>

<style scoped>
.moves {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: clamp(1.5rem, 4vw, 4rem);
}
.move-picture {
	height: clamp(10rem, 15vw, 14rem);
	margin-bottom: 1.6rem;
}
.move h3 {
	font-size: clamp(2rem, 1.4rem + 2vw, 3.3rem);
}
.move p {
	max-width: 32ch;
	margin-top: 0.7rem;
	font-size: var(--text-lg);
	line-height: 1.45;
}

.band {
	padding: clamp(4.5rem, 9vw, 8.5rem) clamp(1.25rem, 4vw, 3.5rem) 0;
}
.band-head {
	display: flex;
	flex-wrap: wrap;
	align-items: baseline;
	justify-content: space-between;
	gap: 0.75rem 2rem;
	margin-bottom: clamp(1.75rem, 3.5vw, 3rem);
}
.band-head h2 {
	max-width: 16ch;
	font-size: clamp(2.9rem, 1.6rem + 5vw, 6.6rem);
}
.band-head .link {
	font-weight: 600;
}

.post {
	display: grid;
	grid-template-columns: 9.5rem minmax(0, 1fr);
	gap: 0.6rem clamp(1.75rem, 5vw, 5rem);
	padding: clamp(1.8rem, 2.4vw, 2.2rem) 0;
	border-top: 2px solid var(--color-ink);
	text-decoration: none;
}
.post time {
	padding-top: 0.35rem;
	color: var(--color-ink-soft);
}
.post-title {
	display: block;
	font-family: var(--font-display);
	font-size: clamp(2rem, 1.4rem + 2vw, 3.3rem);
	font-weight: 800;
	font-stretch: 75%;
	line-height: 0.98;
	letter-spacing: -0.02em;
	text-wrap: balance;
}
.post:hover .post-title {
	text-decoration: underline;
	text-decoration-thickness: 2px;
	text-underline-offset: 0.14em;
}
.post-excerpt {
	display: block;
	max-width: 62ch;
	margin-top: 0.75rem;
	color: var(--color-ink-soft);
	text-wrap: pretty;
}

@media (max-width: 760px) {
	/* The heading shows under the receiver before any scrolling. */
	.band--first {
		padding-top: 1.75rem;
	}
	.moves,
	.post {
		grid-template-columns: 1fr;
	}
	.moves {
		gap: 1.75rem;
	}
	.move {
		display: grid;
		grid-template-columns: 7rem minmax(0, 1fr);
		gap: 1.25rem;
		align-items: center;
	}
	.move-picture {
		height: 7rem;
		margin: 0;
	}
	.move p {
		margin-top: 0.4rem;
		font-size: var(--text-base);
	}
	.post time {
		padding: 0;
		font-size: var(--text-sm);
	}
}
</style>
