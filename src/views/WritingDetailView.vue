<script setup lang="ts">
import { computed, watch } from 'vue'
import { useHead } from '@unhead/vue'
import { useRoute } from 'vue-router'
import posthog from 'posthog-js'
import FootnotePreview from '@/components/FootnotePreview.vue'
import ImageViewer from '@/components/ImageViewer.vue'
import LoadFailed from '@/components/LoadFailed.vue'
import PageSkeleton from '@/components/PageSkeleton.vue'
import { useCachedAsyncResource } from '@/composables/useCachedAsyncResource'
import { formatDate } from '@/lib/markdown'
import { getPost, readPostCache } from '@/lib/postMarkdown'
import NotFoundView from '@/views/NotFoundView.vue'
import { postSeo, writingIndexSeo } from '@/lib/seo'

const route = useRoute()
const postSlug = computed(() => String(route.params.slug))
const { data: post, isLoading, hasFailed, load } = useCachedAsyncResource(postSlug, readPostCache, getPost)

useHead(computed(() => (post.value ? postSeo(post.value) : writingIndexSeo())))

const prev = computed(() => post.value?.prev ?? null)
const next = computed(() => post.value?.next ?? null)

if (typeof window !== 'undefined') {
	watch(
		post,
		(p) => {
			if (!p) return
			posthog.capture('post_viewed', {
				post_slug: p.slug,
				post_title: p.title,
				post_category: p.category,
				reading_minutes: p.readingMinutes,
			})
		},
		{ immediate: true },
	)
}

function trackPagerClick(direction: 'newer' | 'older', targetSlug: string, targetTitle: string) {
	posthog.capture('post_pager_navigated', {
		direction,
		from_slug: String(route.params.slug),
		to_slug: targetSlug,
		to_title: targetTitle,
	})
}
</script>

<template>
	<div v-if="hasFailed" class="shell shell--reading">
		<RouterLink to="/writing" class="back">← Writing</RouterLink>
		<h1 class="display failed">This post didn’t load.</h1>
		<LoadFailed :busy="isLoading" @retry="load()" />
	</div>

	<PageSkeleton v-else-if="isLoading" />

	<article class="shell shell--reading post" v-else-if="post">
		<RouterLink to="/writing" class="back">← Writing</RouterLink>

		<header class="head">
			<p class="meta">
				<time :datetime="post.date">{{ formatDate(post.date) }}</time>
				<span aria-hidden="true">·</span>
				<span class="cat">{{ post.category }}</span>
				<span aria-hidden="true">·</span>
				<span>{{ post.readingMinutes }} min read</span>
			</p>
			<h1>{{ post.title }}</h1>
			<p class="excerpt note-serif">{{ post.excerpt }}</p>
		</header>

		<!-- Rendered from local Markdown via marked -->
		<FootnotePreview>
			<ImageViewer>
				<div class="prose" v-html="post.html"></div>
			</ImageViewer>
		</FootnotePreview>

		<footer class="post-foot">
			<ul class="tags">
				<li v-for="t in post.tags" :key="t">#{{ t }}</li>
			</ul>

			<nav class="pager" aria-label="More writing">
				<RouterLink
					v-if="next"
					:to="`/writing/${next.slug}`"
					class="pager-link older"
					@click="trackPagerClick('older', next.slug, next.title)"
				>
					<span class="pager-dir">Older</span>
					<span class="pager-title">{{ next.title }}</span>
				</RouterLink>
				<RouterLink
					v-if="prev"
					:to="`/writing/${prev.slug}`"
					class="pager-link newer"
					@click="trackPagerClick('newer', prev.slug, prev.title)"
				>
					<span class="pager-dir">Newer</span>
					<span class="pager-title">{{ prev.title }}</span>
				</RouterLink>
			</nav>
		</footer>
	</article>

	<NotFoundView v-else />
</template>

<style scoped>
.failed {
	margin: 1.5rem 0 1.2rem;
	font-size: clamp(2.6rem, 1.6rem + 4vw, 4.6rem);
}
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
	margin-bottom: 2.75rem;
}
.meta {
	display: flex;
	flex-wrap: wrap;
	gap: 0.55rem;
	font-size: var(--text-xs);
	letter-spacing: 0.06em;
	text-transform: uppercase;
	color: var(--color-ink-faint);
	margin: 0 0 1rem;
}
.meta .cat {
	color: var(--color-moss-deep);
	font-weight: 700;
}
.head h1 {
	font-size: clamp(2.7rem, 1.7rem + 3.6vw, 4.8rem);
	font-weight: 800;
	font-stretch: 75%;
	line-height: 0.94;
	letter-spacing: -0.025em;
	margin: 0;
}
.excerpt {
	margin: 1.2rem 0 0;
	font-size: var(--text-xl);
	line-height: 1.45;
}
.post-foot {
	margin-top: 4rem;
	padding-top: 2rem;
	border-top: 1px solid var(--color-hairline);
}
.tags {
	list-style: none;
	margin: 0 0 3rem;
	padding: 0;
	display: flex;
	flex-wrap: wrap;
	gap: 0.75rem;
	font-size: var(--text-sm);
	color: var(--color-ink-faint);
}
.pager {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 1.5rem;
}
.pager-link {
	display: grid;
	gap: 0.3rem;
	text-decoration: none;
	color: var(--color-ink);
}
.pager-link.newer {
	text-align: right;
	grid-column: 2;
}
.pager-dir {
	font-size: var(--text-xs);
	letter-spacing: 0.1em;
	text-transform: uppercase;
	color: var(--color-ink-faint);
}
.pager-title {
	font-weight: 700;
	color: var(--color-river-deep);
}
.pager-link:hover .pager-title {
	text-decoration: underline;
}
@media (max-width: 620px) {
	.pager {
		grid-template-columns: 1fr;
	}
	.pager-link.newer {
		grid-column: auto;
		text-align: left;
	}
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

@media (max-width: 760px) {
	.prose :deep(.content-figure) {
		width: 100%;
		margin: 1.5rem 0;
		transform: none;
	}
}

.prose :deep(.cols) {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 1.5rem;
	width: min(68rem, calc(100vw - 4rem));
	margin: 2rem 50%;
	transform: translateX(-50%);
	align-items: start;
}
.prose :deep(.cols > p) {
	display: contents;
}
.prose :deep(.cols > p:empty) {
	display: none;
}
.prose :deep(.cols img),
.prose :deep(.cols .content-picture),
.prose :deep(.cols .content-figure) {
	width: 100%;
	margin: 0;
	transform: none;
}
.prose :deep(.cols .content-figure img),
.prose :deep(.cols .content-figure .content-picture) {
	width: 100%;
}
@media (max-width: 760px) {
	.prose :deep(.cols) {
		grid-template-columns: 1fr;
		gap: 1rem;
		width: 100%;
		margin: 1.5rem 0;
		transform: none;
	}
}

.prose :deep(table) {
	width: 100%;
	border-collapse: collapse;
	font-size: var(--text-sm);
	margin: 2rem 0;
	display: block;
	overflow-x: auto;
	-webkit-overflow-scrolling: touch;
}
.prose :deep(thead) {
	border-bottom: 2px solid var(--color-hairline);
}
.prose :deep(th) {
	text-align: left;
	font-size: var(--text-xs);
	font-weight: 700;
	letter-spacing: 0.08em;
	text-transform: uppercase;
	color: var(--color-ink-faint);
	padding: 0 1.25rem 0.65rem 0;
	white-space: nowrap;
}
.prose :deep(td) {
	padding: 0.7rem 1.25rem 0.7rem 0;
	vertical-align: top;
	border-bottom: 1px solid var(--color-hairline);
	line-height: 1.5;
}
.prose :deep(tr:last-child td) {
	border-bottom: none;
}
</style>
