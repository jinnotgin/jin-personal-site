<script setup lang="ts">
import { computed } from 'vue'
import { useHead } from '@unhead/vue'
import { useRoute } from 'vue-router'
import posthog from 'posthog-js'
import PageSkeleton from '@/components/PageSkeleton.vue'
import { useCachedAsyncResource } from '@/composables/useCachedAsyncResource'
import { listProjects } from '@/lib/projectsIndex'
import { getProject, readProjectCache } from '@/lib/projects'
import { appBySlug } from '@/data/apps'
import { threadById } from '@/data/threads'
import { projectSeo, projectsIndexSeo } from '@/lib/seo'
import { trackAppOpened } from '@/lib/trackApp'

const route = useRoute()
const projectSlug = computed(() => String(route.params.slug))
const { data: project, isLoading } = useCachedAsyncResource(projectSlug, readProjectCache, getProject)

useHead(computed(() => (project.value ? projectSeo(project.value) : projectsIndexSeo())))
const thread = computed(() => (project.value ? threadById(project.value.threads[0]!) : undefined))
const app = computed(() => (project.value ? appBySlug(project.value.slug) : undefined))
const sourceLink = computed(() => project.value?.links?.find((l) => l.label === 'GitHub'))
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
	<PageSkeleton v-if="isLoading" />

	<div class="shell shell--reading" v-else-if="project">
		<RouterLink to="/projects" class="back">← Projects</RouterLink>

		<header class="head">
			<p class="eyebrow">
				<RouterLink v-if="thread" to="/" class="thread-tag">{{ thread.label }}</RouterLink>
				· {{ project.year }}
			</p>
			<h1>{{ project.name }}</h1>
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
					class="link"
					@click="trackExternalLinkClick(sourceLink.label, sourceLink.href)"
					>{{ sourceLink.label }} ↗</a
				>
				<RouterLink to="/tools" class="link">All tools</RouterLink>
			</div>
			<p v-else class="status" :class="`status--${project.status}`">
				{{ project.status }}
			</p>
			<p v-if="app?.note" class="app-note">{{ app.note }}</p>
		</header>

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

	<div class="shell shell--reading" v-else>
		<h1>Project not found</h1>
		<p class="lede">
			That project isn’t here.
			<RouterLink to="/projects" class="link">Back to projects</RouterLink>.
		</p>
	</div>
</template>

<style scoped>
.back {
	display: inline-block;
	font-size: var(--text-sm);
	font-weight: 600;
	color: var(--color-ink-soft);
	text-decoration: none;
	margin-bottom: 2.5rem;
}
.back:hover {
	color: var(--color-moss-deep);
}
.head {
	padding-bottom: 2.5rem;
	border-bottom: 1px solid var(--color-hairline);
}
.thread-tag {
	color: var(--color-moss-deep);
	text-decoration: none;
	border-bottom: 1px solid currentColor;
}
.head h1 {
	font-size: var(--text-3xl);
	margin: 0.5rem 0 0;
}
.intent {
	margin: 1.1rem 0 1.4rem;
	font-size: var(--text-xl);
	font-weight: 500;
	color: var(--color-ink-soft);
	line-height: 1.4;
}
.actions {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.9rem 1.4rem;
}
.open-app {
	display: inline-flex;
	align-items: center;
	gap: 0.7rem;
	min-height: 48px;
	padding: 0.45rem 1.1rem 0.45rem 0.55rem;
	border-radius: var(--radius-md);
	background: var(--color-moss-deep);
	color: var(--color-paper);
	font-weight: 600;
	text-decoration: none;
	transition: background 0.18s var(--ease-out-quint);
}
.open-app:hover {
	background: var(--color-forest);
}
.open-app .app-icon {
	width: 2rem;
	height: 2rem;
}
.app-note {
	margin: 0.75rem 0 0;
	font-size: var(--text-sm);
	color: var(--color-ink-soft);
}
.project-images {
	margin-top: 2.4rem;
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
	font-size: var(--text-xs);
	font-weight: 700;
	letter-spacing: 0.12em;
	text-transform: uppercase;
	color: var(--color-moss-deep);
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
	border-radius: var(--radius-lg);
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

.meta {
	margin-top: 3.5rem;
	padding-top: 2rem;
	border-top: 1px solid var(--color-hairline);
	display: flex;
	flex-wrap: wrap;
	gap: 2.5rem 4rem;
}
.meta-label {
	font-size: var(--text-xs);
	font-weight: 700;
	letter-spacing: 0.1em;
	text-transform: uppercase;
	color: var(--color-ink-faint);
	margin: 0 0 0.85rem;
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
