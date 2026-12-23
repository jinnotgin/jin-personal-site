<script setup lang="ts">
import SignalStamp from '@/components/SignalStamp.vue'
import { journey } from '@/data/journey'
import { threads } from '@/data/threads'
import { toneFor } from '@/data/tones'
import { homePostsByThread } from '@/lib/homeWriting'
import { byMostRecentProject, projectsByThread } from '@/lib/projectsIndex'

const trails = threads.map((thread) => ({
	thread,
	projects: projectsByThread(thread.id).sort(byMostRecentProject),
	post: homePostsByThread(thread.id)[0],
	roles: thread.journey
		.map((id) => journey.find((j) => j.id === id))
		.filter((j) => j !== undefined)
		.slice(0, 2),
}))
</script>

<template>
	<ul class="trails">
		<li v-for="t in trails" :key="t.thread.id" class="trail">
			<div class="about">
				<h3 class="display">
					<RouterLink :to="{ path: '/projects', query: { thread: t.thread.id } }">{{
						t.thread.label
					}}</RouterLink>
				</h3>
				<p>{{ t.thread.line }}</p>
			</div>
			<ul class="stamps">
				<li v-for="p in t.projects" :key="p.slug">
					<RouterLink
						:to="`/projects/${p.slug}`"
						class="mini"
						:style="{ '--bg': toneFor(p.slug).bg }"
						:title="p.name"
						:aria-label="p.name"
					>
						<SignalStamp :art="p.slug" :dots="30" :scale="0.86" />
					</RouterLink>
				</li>
			</ul>
			<ul class="also">
				<li v-if="t.post">
					Writing:
					<RouterLink :to="`/writing/${t.post.slug}`" class="link">{{ t.post.title }}</RouterLink>
				</li>
				<li v-for="r in t.roles" :key="r.id">
					Work:
					<RouterLink :to="`/journey#${r.id}`" class="link">{{ r.role }}</RouterLink>
				</li>
			</ul>
		</li>
	</ul>
</template>

<style scoped>
.trail {
	display: grid;
	grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
	gap: 1rem clamp(1.5rem, 5vw, 5rem);
	padding: 2.2rem 0 2.4rem;
	border-top: 2px solid var(--color-ink);
}
.about {
	grid-row: span 2;
}
.about h3 {
	font-size: clamp(2.1rem, 1.5rem + 2.1vw, 3.5rem);
}
.about h3 a {
	text-decoration: none;
}
.about h3 a:hover {
	text-decoration: underline;
	text-decoration-thickness: 3px;
	text-underline-offset: 0.12em;
}
.about p {
	margin-top: 0.7rem;
	max-width: 32ch;
	font-size: var(--text-lg);
	line-height: 1.45;
}
.stamps {
	display: flex;
	flex-wrap: wrap;
}
.mini {
	display: block;
	width: clamp(4.4rem, 6.6vw, 6.2rem);
	aspect-ratio: 1;
	background: var(--bg);
	transition: transform 0.3s var(--ease-out-quint);
}
.mini:hover,
.mini:focus-visible {
	position: relative;
	z-index: 1;
	transform: scale(1.22);
}
.also {
	font-size: var(--text-sm);
	line-height: 1.8;
	color: var(--color-ink-soft);
}
@media (max-width: 760px) {
	.trail {
		grid-template-columns: 1fr;
	}
	.about {
		grid-row: auto;
	}
}
@media (prefers-reduced-motion: reduce) {
	.mini:hover {
		transform: none;
	}
}
</style>
