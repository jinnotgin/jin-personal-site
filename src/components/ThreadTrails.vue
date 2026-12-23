<script setup lang="ts">
import { computed, ref } from 'vue'
import SignalStamp from '@/components/SignalStamp.vue'
import { journey } from '@/data/journey'
import { threads } from '@/data/threads'
import { toneFor } from '@/data/tones'
import type { ProjectMeta, ThreadId } from '@/data/types'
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

/** How many projects a thread shows on phones, where each takes a row. Matches the CSS. */
const ON_PHONES = 3

/** A project can sit in two threads, so its thread says which tile it is. */
interface Tile {
	thread: ThreadId
	project: ProjectMeta
}
const hovered = ref<Tile | null>(null)
const focused = ref<Tile | null>(null)
const pointed = computed(() => hovered.value ?? focused.value)

const isPointed = (thread: ThreadId, project: ProjectMeta) =>
	pointed.value?.thread === thread && pointed.value.project.slug === project.slug

function onEnter(e: PointerEvent, thread: ThreadId, project: ProjectMeta) {
	if (e.pointerType === 'mouse') hovered.value = { thread, project }
}

function onFocus(e: FocusEvent, thread: ThreadId, project: ProjectMeta) {
	if ((e.target as HTMLElement).matches(':focus-visible')) focused.value = { thread, project }
}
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
			<div class="projects">
				<ul class="stamps">
					<li v-for="p in t.projects" :key="p.slug">
						<RouterLink
							:to="`/projects/${p.slug}`"
							class="mini"
							:class="{ up: isPointed(t.thread.id, p) }"
							:style="{ '--bg': toneFor(p.slug).bg, '--ink': toneFor(p.slug).ink }"
							@pointerenter="(e: PointerEvent) => onEnter(e, t.thread.id, p)"
							@pointerleave="hovered = null"
							@focus="(e: FocusEvent) => onFocus(e, t.thread.id, p)"
							@blur="focused = null"
						>
							<span class="mini-picture">
								<SignalStamp
									:art="p.slug"
									:dots="34"
									:scale="0.86"
									:live="isPointed(t.thread.id, p)"
								/>
							</span>
							<span class="mini-words">
								<span class="mini-name">{{ p.name }}</span>
								<span class="mini-intent">{{ p.intent }}</span>
							</span>
						</RouterLink>
					</li>
				</ul>
				<RouterLink
					v-if="t.projects.length > ON_PHONES"
					:to="{ path: '/projects', query: { thread: t.thread.id } }"
					class="all"
					>All {{ t.projects.length }} projects →</RouterLink
				>
			</div>
			<div class="foot">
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
				<!-- Takes the links' place. Hidden from screen readers, which have it in the tile. -->
				<p v-if="pointed?.thread === t.thread.id" class="pointed" aria-hidden="true">
					<strong>{{ pointed.project.name }}</strong> <span>{{ pointed.project.year }}</span><br />
					{{ pointed.project.intent }}
				</p>
			</div>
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
	position: relative;
	width: clamp(4.4rem, 6.6vw, 6.2rem);
	background: var(--bg);
	color: inherit;
	text-decoration: none;
	transition: transform 0.3s var(--ease-out-quint);
}
.mini.up {
	z-index: 1;
	transform: scale(1.22);
}
.mini:focus-visible {
	outline-offset: 0;
}
.mini-picture {
	display: block;
	aspect-ratio: 1;
	background: var(--bg);
}
/* Shown under the tiles when pointed at, so here it is only for screen readers. */
.mini-words {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
}
.all {
	display: none;
}

/* Room for the longest description, so the page never moves. */
.foot {
	position: relative;
	min-height: 4.3rem;
}
.also {
	font-size: var(--text-sm);
	line-height: 1.8;
	color: var(--color-ink-soft);
}
/* Faded rather than hidden, so Tab can still reach the links. */
.also:has(+ .pointed) {
	opacity: 0;
	pointer-events: none;
}
.pointed {
	position: absolute;
	inset: 0 0 auto;
	max-width: 62ch;
	line-height: 1.4;
}
.pointed span {
	margin-left: 0.3rem;
	color: var(--color-ink-soft);
}

@media (max-width: 900px) {
	.foot {
		min-height: 5.7rem;
	}
}
@media (max-width: 760px) {
	.trail {
		grid-template-columns: 1fr;
	}
	.about {
		grid-row: auto;
	}
}
/* Phones and tablets have nothing to point with, so each project says what it is. */
@media (max-width: 760px), (hover: none) {
	.stamps {
		display: grid;
		gap: 0.6rem;
	}
	.stamps li:nth-child(n + 4) {
		display: none;
	}
	.mini {
		display: grid;
		grid-template-columns: 5.25rem minmax(0, 1fr);
		align-items: center;
		gap: 0.9rem;
		width: auto;
		background: none;
	}
	.mini.up {
		transform: none;
	}
	.mini:focus-visible {
		outline-color: var(--color-moss);
		outline-offset: 2px;
	}
	.mini:hover .mini-name {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.14em;
	}
	.mini-words {
		position: static;
		width: auto;
		height: auto;
		clip-path: none;
	}
	.mini-name {
		display: block;
		font-weight: 700;
		line-height: 1.3;
		hyphens: auto;
	}
	.mini-intent {
		display: block;
		margin-top: 0.15rem;
		font-size: var(--text-sm);
		line-height: 1.4;
		color: var(--color-ink-soft);
	}
	.all {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-top: 0.3rem;
		font-weight: 700;
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
	}
	.foot {
		min-height: 0;
	}
	.also:has(+ .pointed) {
		opacity: 1;
		pointer-events: auto;
	}
	.pointed {
		display: none;
	}
}
@media (prefers-reduced-motion: reduce) {
	.mini.up {
		transform: none;
	}
}
</style>
