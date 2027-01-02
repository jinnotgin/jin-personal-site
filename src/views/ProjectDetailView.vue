<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { useHead } from '@unhead/vue'
import { useRoute } from 'vue-router'
import posthog from 'posthog-js'
import FootnotePreview from '@/components/FootnotePreview.vue'
import ImageViewer from '@/components/ImageViewer.vue'
import LoadFailed from '@/components/LoadFailed.vue'
import PageSkeleton from '@/components/PageSkeleton.vue'
import SignalStamp from '@/components/SignalStamp.vue'
import { useHeaderOver } from '@/composables/useHeaderOver'
import { useCachedAsyncResource } from '@/composables/useCachedAsyncResource'
import { listProjects, projectBySlug } from '@/lib/projectsIndex'
import { getProject, readProjectCache } from '@/lib/projects'
import { appBySlug } from '@/data/apps'
import { threadById } from '@/data/threads'
import { PAPER_TONE, toneFor } from '@/data/tones'
import { chromeOverride } from '@/lib/chrome'
import { stations } from '@/lib/tuner'
import { projectSeo, projectsIndexSeo } from '@/lib/seo'
import { trackAppOpened } from '@/lib/trackApp'
import NotFoundView from '@/views/NotFoundView.vue'

const route = useRoute()
const projectSlug = computed(() => String(route.params.slug))
const { data: project, isLoading, hasFailed, load } = useCachedAsyncResource(projectSlug, readProjectCache, getProject)

/** Names come with the site, so a project that did not load can still say which it is. */
const known = computed(() => projectBySlug(projectSlug.value))
const trying = ref(false)

useHead(computed(() => (project.value ? projectSeo(project.value) : projectsIndexSeo())))
const thread = computed(() => (project.value ? threadById(project.value.threads[0]!) : undefined))
const app = computed(() => (project.value ? appBySlug(project.value.slug) : undefined))
const sourceLink = computed(() => project.value?.links?.find((l) => l.label === 'GitHub'))
const tone = computed(() => toneFor(projectSlug.value))

/** The header wears the project's colours only while the title block is behind it. */
const head = useTemplateRef<HTMLElement>('head')
useHeaderOver(head, (over, first) => {
	// At the top the route's own colours already apply.
	if (over && first) return
	chromeOverride.value = { ...(over ? tone.value : PAPER_TONE), ease: !first }
})
onBeforeUnmount(() => {
	chromeOverride.value = null
})

/** Next along the dial in each direction. */
const position = computed(() => stations.findIndex((s) => s.slug === projectSlug.value))
const neighbours = computed(() =>
	[
		{ step: 'Older', station: stations[position.value - 1] },
		{ step: 'Newer', station: stations[position.value + 1] },
	].filter((n) => n.station && n.station.slug !== 'jin'),
)
const siblings = computed(() =>
	project.value
		? listProjects().filter(
				(p) =>
					p.threads.some((t) => project.value!.threads.includes(t)) &&
					p.slug !== project.value!.slug,
			)
		: [],
)

function trackExternalLinkClick(label: string, href: string) {
	posthog.capture('project_external_link_clicked', {
		project_slug: String(route.params.slug),
		project_name: project.value?.name,
		link_label: label,
		link_href: href,
	})
}
</script>

<template>
	<header
		v-if="hasFailed && known"
		ref="head"
		class="head"
		:style="{ '--bg': tone.bg, '--ink': tone.ink }"
	>
		<div class="head-words">
			<h1 class="display" :class="{ 'is-long': known.name.length > 18 }">{{ known.name }}</h1>
			<p class="intent">This project didn’t load.</p>
			<LoadFailed v-model:trying="trying" :busy="isLoading" @retry="load()" />
		</div>
		<div class="head-picture">
			<SignalStamp :art="known.slug" :dots="66" :signal="trying ? 0.12 : 0.5" fade live />
		</div>
	</header>

	<PageSkeleton v-else-if="isLoading" />

	<div v-else-if="project" :style="{ '--bg': tone.bg, '--ink': tone.ink }">
		<header ref="head" class="head">
			<div class="head-words">
				<p class="when">
					<RouterLink
						v-if="thread"
						:to="{ path: '/projects', query: { thread: thread.id } }"
						class="thread-tag"
						>{{ thread.label }}</RouterLink
					>
					<span>{{ project.year }}</span>
				</p>
				<h1 class="display" :class="{ 'is-long': project.name.length > 18 }">{{ project.name }}</h1>
				<p class="intent">{{ project.intent }}</p>
				<div v-if="app" class="actions">
					<a
						:href="app.url"
						target="_blank"
						rel="noopener"
						class="open-app"
						@click="trackAppOpened(app, 'project')"
					>
						<img :src="app.icon" alt="" width="32" height="32" class="app-icon" />
						Open {{ app.name }} ↗
					</a>
					<a
						v-if="sourceLink"
						:href="sourceLink.href"
						target="_blank"
						rel="noopener"
						class="plain"
						@click="trackExternalLinkClick(sourceLink.label, sourceLink.href)"
						>{{ sourceLink.label }} ↗</a
					>
				</div>
				<p v-else class="state">{{ project.status === 'active' ? 'Active' : 'Archived' }}</p>
				<p v-if="app?.note" class="app-note">{{ app.note }}</p>
			</div>
			<div class="head-picture">
				<SignalStamp :key="project.slug" :art="project.slug" :dots="66" live />
			</div>
		</header>

		<div class="shell shell--reading">
		<FootnotePreview>
		<ImageViewer>
			<div v-if="project.images?.length" class="project-images">
				<figure v-for="image in project.images" :key="image.src" class="content-media-frame">
					<picture v-if="image.responsive">
						<source
							v-for="source in image.responsive.sources"
							:key="source.type"
							:type="source.type"
							:srcset="source.srcset"
						/>
						<img
							class="content-image"
							:src="image.responsive.fallback"
							:alt="image.alt"
							:width="image.responsive.width"
							:height="image.responsive.height"
							loading="lazy"
							decoding="async"
							sizes="(min-width: 760px) 720px, 92vw"
						/>
					</picture>
					<img
						v-else
						class="content-image"
						:src="image.src"
						:alt="image.alt"
						loading="lazy"
						decoding="async"
					/>
				</figure>
			</div>

			<div class="prose" v-html="project.html"></div>
		</ImageViewer>
		</FootnotePreview>

		<div class="meta">
			<div>
				<p class="meta-label">Date</p>
				<p class="meta-value">{{ project.year }}</p>
			</div>
			<div>
				<p class="meta-label">Built with</p>
				<ul class="tags">
					<li v-for="s in project.stack" :key="s">{{ s }}</li>
				</ul>
			</div>
			<div v-if="project.links?.length">
				<p class="meta-label">Links</p>
				<ul class="links">
					<li v-for="l in project.links" :key="l.href">
						<a
							:href="l.href"
							target="_blank"
							rel="noopener"
							class="link"
							@click="trackExternalLinkClick(l.label, l.href)"
							>{{ l.label }} ↗</a
						>
					</li>
				</ul>
			</div>
		</div>

		<nav v-if="siblings.length" class="siblings" aria-label="Same thread">
			<p class="meta-label">More in {{ thread?.label ?? 'this thread' }}</p>
			<ul>
				<li v-for="s in siblings" :key="s.slug">
					<RouterLink :to="`/projects/${s.slug}`" class="sib">
						<span class="sib-title">{{ s.name }}</span>
						<span class="sib-intent">{{ s.intent }}</span>
					</RouterLink>
				</li>
			</ul>
		</nav>
		</div>

		<nav class="neighbours" aria-label="Along the dial">
			<RouterLink
				v-for="n in neighbours"
				:key="n.step"
				:to="`/projects/${n.station!.slug}`"
				class="neighbour"
				:style="{ '--bg': n.station!.tone.bg, '--ink': n.station!.tone.ink }"
			>
				<span class="neighbour-picture"
					><SignalStamp :key="n.station!.slug" :art="n.station!.slug" :dots="34"
				/></span>
				<span>
					<span class="step">{{ n.step }}, {{ n.station!.period }}</span>
					<span class="neighbour-name display">{{ n.station!.name }}</span>
				</span>
			</RouterLink>
		</nav>
	</div>

	<NotFoundView v-else />
</template>

<style scoped>
.head {
	display: grid;
	grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
	min-height: min(clamp(30rem, 64svh, 44rem), calc(100svh - var(--header-height)));
	background: var(--bg);
	color: var(--ink);
}
.head-words {
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
	padding: 2rem 0 clamp(2rem, 5vw, 4rem) clamp(1.25rem, 4vw, 3.5rem);
}
.head-picture {
	position: relative;
	min-height: 20rem;
}
.head-picture canvas {
	position: absolute;
	inset: 0;
}
.head :focus-visible,
.neighbour:focus-visible {
	outline-color: var(--ink);
}
.when {
	display: flex;
	flex-wrap: wrap;
	gap: 0 1.2rem;
	font-size: var(--text-lg);
	font-weight: 600;
}
.thread-tag,
.plain {
	text-decoration: underline;
	text-decoration-thickness: 2px;
	text-underline-offset: 0.25em;
}
.head h1 {
	margin: 0.8rem 0 0;
	color: inherit;
	font-size: clamp(3.4rem, 1rem + 7.6vw, 8.6rem);
}
.head h1.is-long {
	font-size: clamp(2.7rem, 1rem + 4.9vw, 6rem);
}
.intent {
	max-width: 34ch;
	margin: 1.4rem 0 1.6rem;
	font-size: var(--text-xl);
	line-height: 1.35;
}
.state {
	font-weight: 700;
}
.actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.9rem 1.4rem;
	font-weight: 600;
}
.open-app {
	display: inline-flex;
	align-items: center;
	gap: 0.7rem;
	min-height: 52px;
	padding: 0.45rem 1.2rem 0.45rem 0.6rem;
	border: 2px solid var(--ink);
	background: var(--ink);
	color: var(--bg);
	font-weight: 700;
	text-decoration: none;
}
.open-app:hover {
	background: var(--bg);
	color: var(--ink);
}
.open-app .app-icon {
	width: 2rem;
	height: 2rem;
}
.app-note {
	margin: 0.9rem 0 0;
	font-size: var(--text-sm);
	font-weight: 600;
}
@media (max-width: 760px) {
	.head {
		grid-template-columns: 1fr;
		min-height: 0;
	}
	.head-picture {
		order: -1;
		min-height: 0;
		height: 74vw;
	}
	.head-words {
		padding: 0.75rem 1.25rem 2.25rem;
	}
}

/* The stations either side, flush with the footer. */
.neighbours {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
}
.neighbour {
	display: flex;
	align-items: center;
	gap: 1.5rem;
	padding: 1.75rem clamp(1.25rem, 4vw, 3.5rem);
	background: var(--bg);
	color: var(--ink);
	text-decoration: none;
}
.neighbour-picture {
	flex: none;
	width: clamp(6rem, 12vw, 11rem);
	aspect-ratio: 1;
}
.step {
	display: block;
	font-weight: 600;
}
.neighbour-name {
	display: block;
	margin-top: 0.4rem;
	font-size: clamp(1.9rem, 1rem + 2.4vw, 3.6rem);
}
.neighbour:hover .neighbour-name {
	text-decoration: underline;
	text-decoration-thickness: 0.06em;
	text-underline-offset: 0.08em;
}

.project-images {
	margin-top: 0;
	display: grid;
	gap: 1.25rem;
	width: min(50rem, calc(100vw - 5rem));
	margin-left: 50%;
	transform: translateX(-50%);
}
.project-images figure {
	margin: 0;
}
.project-images img {
	display: block;
	width: 100%;
	height: auto;
}

@media (max-width: 760px) {
	.project-images {
		width: 100%;
		margin-left: 0;
		transform: none;
	}
}
.prose {
	margin-top: 3rem;
}
.prose :deep(h2) {
	font-family: var(--font-display);
	font-size: var(--text-2xl);
	font-weight: 800;
	font-stretch: 75%;
	margin-top: 2.75rem;
	margin-bottom: 0.75rem;
}
.prose :deep(p) {
	font-size: var(--text-lg);
	line-height: 1.6;
	margin: 0;
}
.prose :deep(p + p),
.prose :deep(ul + p) {
	margin-top: 1em;
}
.prose :deep(.content-figure) {
	display: block;
	width: min(50rem, calc(100vw - 5rem));
	height: auto;
	margin: 2rem 50%;
	transform: translateX(-50%);
}
.prose :deep(.content-figure) {
	margin-top: 2.5rem;
	margin-bottom: 2.5rem;
}
.prose :deep(.content-figure img),
.prose :deep(.content-figure .content-picture) {
	display: block;
	width: 100%;
	height: auto;
	margin: 0;
	transform: none;
}
.prose :deep(figcaption) {
	margin-top: 0.65rem;
	font-size: var(--text-sm);
	color: var(--color-ink-faint);
	text-align: center;
	font-style: italic;
	line-height: 1.5;
}
.prose :deep(iframe),
.prose :deep(video) {
	display: block;
	width: min(50rem, calc(100vw - 5rem));
	max-width: none;
	aspect-ratio: 16 / 9;
	height: auto;
	margin: 2rem 50%;
	transform: translateX(-50%);
	border: 1px solid var(--color-hairline);
	background: var(--color-paper-raised);
	}
@media (max-width: 760px) {
	.prose :deep(.content-figure),
	.prose :deep(iframe),
	.prose :deep(video) {
		width: 100%;
		margin: 1.5rem 0;
		transform: none;
	}
}
/* Two-up screenshots, written as a :::cols block in the project's markdown. */
.prose :deep(.cols) {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 2rem 1.5rem;
	width: min(50rem, calc(100vw - 5rem));
	margin: 2.5rem 50%;
	transform: translateX(-50%);
	align-items: start;
}
.prose :deep(.cols > p) {
	display: contents;
}
.prose :deep(.cols > p:empty) {
	display: none;
}
.prose :deep(.cols .content-figure) {
	width: 100%;
	margin: 0;
	transform: none;
}
@media (max-width: 760px) {
	.prose :deep(.cols) {
		grid-template-columns: 1fr;
		width: 100%;
		margin: 1.5rem 0;
		transform: none;
	}
}

.meta {
	margin-top: 3.5rem;
	padding-top: 2rem;
	border-top: 1px solid var(--color-hairline);
	display: flex;
	flex-wrap: wrap;
	gap: 2.5rem 4rem;
}
.meta-label {
	font-weight: 700;
	margin: 0 0 0.6rem;
}
.meta-value {
	color: var(--color-ink-soft);
	font-size: var(--text-sm);
	font-weight: 600;
	margin: 0;
}
.tags {
	list-style: none;
	margin: 0;
	padding: 0;
	display: flex;
	flex-wrap: wrap;
	gap: 0.5rem;
}
.tags li {
	font-size: var(--text-sm);
	font-weight: 500;
	color: var(--color-ink-soft);
	background: var(--color-sage);
	padding: 0.3rem 0.7rem;
	border-radius: var(--radius-md);
}
.links {
	list-style: none;
	margin: 0;
	padding: 0;
	display: grid;
	gap: 0.5rem;
}
.siblings {
	margin-top: 3.5rem;
	padding-top: 2rem;
	border-top: 1px solid var(--color-hairline);
}
.siblings ul {
	list-style: none;
	margin: 0;
	padding: 0;
	display: grid;
	gap: 0.25rem;
}
.sib {
	display: grid;
	grid-template-columns: minmax(10rem, 0.34fr) minmax(0, 1fr);
	gap: 1.25rem;
	align-items: start;
	padding: 1rem 0.5rem;
	border-bottom: 1px solid var(--color-hairline);
	text-decoration: none;
	color: var(--color-ink);
	transition:
		background-color 0.18s var(--ease-out-quint),
		color 0.18s var(--ease-out-quint);
}
.sib:hover {
	background: var(--color-sage);
	color: var(--color-moss-deep);
}
.sib-title {
	font-weight: 700;
	line-height: 1.25;
}
.sib-intent {
	font-weight: 400;
	font-size: var(--text-sm);
	color: var(--color-ink-faint);
	line-height: 1.45;
}

@media (max-width: 640px) {
	.sib {
		grid-template-columns: 1fr;
		gap: 0.35rem;
		padding: 1rem 0;
	}
}
</style>
