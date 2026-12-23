<script setup lang="ts">
import { computed, ref } from 'vue'
import { useHead } from '@unhead/vue'
import { useRoute, useRouter } from 'vue-router'
import posthog from 'posthog-js'
import SignalStamp from '@/components/SignalStamp.vue'
import { appBySlug, apps } from '@/data/apps'
import { threads } from '@/data/threads'
import { toneFor } from '@/data/tones'
import type { ProjectMeta } from '@/data/types'
import { filteredTileSize } from '@/lib/projectWall'
import { listProjects, byMostRecentProject } from '@/lib/projectsIndex'
import { projectsIndexSeo } from '@/lib/seo'

useHead(projectsIndexSeo())

const route = useRoute()
const router = useRouter()

const all = [...listProjects()].sort(byMostRecentProject)
const active = computed(() => threads.find((t) => t.id === route.query.thread))
const shown = computed(() =>
	active.value ? all.filter((p) => p.threads.includes(active.value!.id)) : all,
)

/** Sizes on the full wall. 5 big, 7 wide and 10 single tiles fill 11 rows of 4. */
const BIG = ['now-in-singapore', 'promptpal', 'xiexie', 'shhsaid', 'pixelpress']
const WIDE = [
	'gladden',
	'skills-framework-explorer',
	'pinyin-k',
	'student-learning-space',
	'training-allowance-system',
	'coingossip',
	'timemoo',
]
const sizeOf = (slug: string, index: number) => {
	if (active.value) return filteredTileSize(index, shown.value.length)
	return BIG.includes(slug) ? 'is-big' : WIDE.includes(slug) ? 'is-wide' : ''
}

const hovered = ref<string | null>(null)

function setThread(id?: string) {
	posthog.capture('projects_filtered', { thread: id ?? 'all' })
	void router.replace({ path: '/projects', query: id ? { thread: id } : {} })
}

function trackProjectClick(p: ProjectMeta) {
	posthog.capture('project_clicked', {
		project_slug: p.slug,
		project_name: p.name,
		project_status: p.status,
		thread: threads.find((t) => t.id === p.threads[0])?.label,
	})
}
</script>

<template>
	<div class="projects">
		<header class="page-head">
			<h1>Projects</h1>
			<p class="lede">
				What I’ve been building since 2012, and why.
				<RouterLink to="/tools" class="link">{{ apps.length }} are apps you can use today</RouterLink>.
			</p>
		</header>

		<div class="filters" role="group" aria-label="Filter by thread">
			<button type="button" :aria-pressed="!active" @click="setThread()">Everything</button>
			<button
				v-for="t in threads"
				:key="t.id"
				type="button"
				:aria-pressed="active?.id === t.id"
				@click="setThread(t.id)"
			>
				{{ t.label }}
			</button>
		</div>
		<p v-if="active" class="blurb">{{ active.blurb }}</p>

		<TransitionGroup tag="ul" name="wall" class="wall">
			<li v-for="(p, i) in shown" :key="p.slug" :class="sizeOf(p.slug, i)">
				<RouterLink
					:to="`/projects/${p.slug}`"
					class="tile"
					:style="{ '--bg': toneFor(p.slug).bg, '--ink': toneFor(p.slug).ink }"
					@pointerenter="hovered = p.slug"
					@pointerleave="hovered = null"
					@focus="hovered = p.slug"
					@blur="hovered = null"
					@click="trackProjectClick(p)"
				>
					<span class="picture">
						<SignalStamp :art="p.slug" :live="hovered === p.slug" :dots="sizeOf(p.slug, i) === 'is-big' ? 64 : 42" />
					</span>
					<span class="words">
						<span class="name display">{{ p.name }}</span>
						<span class="intent">{{ p.intent }}</span>
						<span class="facts">
							<span>{{ p.year }}</span>
							<span v-if="appBySlug(p.slug)">Live app</span>
						</span>
					</span>
				</RouterLink>
			</li>
		</TransitionGroup>
	</div>
</template>

<style scoped>
.projects {
	padding-top: clamp(2rem, 4vw, 3.5rem);
}
.page-head,
.filters,
.blurb {
	margin-inline: clamp(1.25rem, 4vw, 3.5rem);
}
.page-head {
	margin-bottom: 2rem;
}
.filters {
	display: flex;
	flex-wrap: wrap;
	gap: 0.5rem;
	margin-bottom: 1.75rem;
}
.filters button {
	min-height: 44px;
	padding: 0 1rem;
	border: 2px solid var(--color-ink);
	font-weight: 600;
	cursor: pointer;
}
.filters button:hover,
.filters button[aria-pressed='true'] {
	background: var(--color-ink);
	color: var(--color-paper);
}
.blurb {
	max-width: 68ch;
	margin-bottom: 2rem;
	font-size: var(--text-lg);
	line-height: 1.55;
}

.wall {
	position: relative;
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	grid-auto-rows: 25vw;
	grid-auto-flow: dense;
}
.is-big {
	grid-column: span 2;
	grid-row: span 2;
}
.is-wide {
	grid-column: span 2;
}
.tile {
	display: flex;
	flex-direction: column;
	height: 100%;
	background: var(--bg);
	color: var(--ink);
	text-decoration: none;
}
.is-wide .tile {
	flex-direction: row-reverse;
}
.picture {
	flex: 1;
	min-width: 0;
	min-height: 0;
}
.words {
	display: flex;
	flex-direction: column;
	padding: 0 clamp(1rem, 1.7vw, 1.75rem) clamp(1rem, 1.5vw, 1.5rem);
}
.is-wide .words {
	flex: 0 0 48%;
	justify-content: flex-end;
}
.name {
	font-size: clamp(1.6rem, 0.8rem + 1.55vw, 2.7rem);
	line-height: 0.95;
}
.is-big .name {
	font-size: clamp(2.6rem, 1rem + 4vw, 6rem);
	line-height: 0.88;
}
.is-wide .name {
	font-size: clamp(1.9rem, 0.8rem + 2.2vw, 3.6rem);
}
/* Single tiles only have room for the name. */
.intent {
	display: none;
	max-width: 46ch;
	margin-top: 0.7rem;
	line-height: 1.4;
}
.is-big .intent {
	display: block;
}
.facts {
	display: flex;
	gap: 0.9rem;
	margin-top: 0.5rem;
	font-size: var(--text-sm);
	font-weight: 600;
}
.tile:focus-visible {
	outline: 4px solid var(--ink);
	outline-offset: -8px;
}
.tile:hover .name {
	text-decoration: underline;
	text-decoration-thickness: 0.06em;
	text-underline-offset: 0.08em;
}

.wall-move,
.wall-enter-active {
	transition:
		transform 0.55s var(--ease-out-quint),
		opacity 0.35s ease;
}
.wall-leave-active {
	display: none;
}
.wall-enter-from {
	opacity: 0;
}

@media (min-width: 1100px) {
	.is-wide .intent {
		display: block;
		font-size: var(--text-sm);
	}
}
@media (max-width: 760px) {
	.wall {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-auto-rows: 54vw;
	}
	.name {
		font-size: clamp(1.35rem, 6vw, 2rem);
	}
	.is-big .name {
		font-size: clamp(2.6rem, 13vw, 4.4rem);
	}
	.is-wide .name {
		font-size: clamp(1.7rem, 7.4vw, 2.8rem);
	}
	.facts {
		flex-wrap: wrap;
		gap: 0 0.7rem;
	}
}
</style>
