import { site } from '@/data/site'
import type { Post, Project, ProjectImage } from '@/data/types'
import { buildInfo, shortCommit, type BuildInfo } from '@/lib/buildInfo'

type MetaTag =
  | { name: string; content: string }
  | { property: string; content: string }

interface SeoInput {
  title: string
  description: string
  path: string
  type?: 'website' | 'article'
  image?: ProjectImage
  publishedTime?: string
  buildInfo?: BuildInfo
}

const absoluteUrl = (value: string) => new URL(value, site.url).toString()

function titleWithSite(title: string): string {
  return title === site.name ? `${site.name} - ${site.role}` : `${title} - ${site.name}`
}

function appendBuildMeta(meta: MetaTag[], info: BuildInfo) {
  if (info.commit) {
    meta.push({ name: 'app:commit', content: shortCommit(info.commit) })
  }
  if (info.builtAt) meta.push({ name: 'app:built_at', content: info.builtAt })
}

export function seo(input: SeoInput) {
  const title = titleWithSite(input.title)
  const url = absoluteUrl(input.path)
  const image = absoluteUrl(input.image?.src ?? site.previewImage)
  const description = input.description || site.previewDescription
  const meta: MetaTag[] = [
    { name: 'description', content: description },
    { property: 'og:type', content: input.type ?? 'website' },
    { property: 'og:site_name', content: site.name },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: image },
    { property: 'og:image:alt', content: input.image?.alt ?? `${site.name} preview card` },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
  ]

  if (input.type === 'article' && input.publishedTime) {
    meta.push({ property: 'article:published_time', content: input.publishedTime })
  }

  appendBuildMeta(meta, input.buildInfo ?? buildInfo)

  return {
    title,
    link: [{ rel: 'canonical' as const, href: url }],
    meta,
  }
}

export function siteSeo(path = '/', info = buildInfo) {
  const base = seo({
    title: site.name,
    description: site.description,
    path,
    image: { src: site.previewImage, alt: `${site.name} site preview` },
    buildInfo: info,
  })
  return {
    ...base,
    script: [
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: site.name,
          url: site.url,
        }),
      },
    ],
  }
}

export function writingIndexSeo() {
  return seo({
    title: 'Writing',
    description: 'I write to understand what I’ve tried, what surprised me, and where I’ve changed my mind.',
    path: '/writing',
    image: { src: '/img/writing-vignette-v2.webp', alt: 'Writing preview image' },
  })
}

export function postSeo(post: Post) {
  return seo({
    title: post.title,
    description: post.excerpt,
    path: `/writing/${post.slug}`,
    type: 'article',
    image: post.image,
    publishedTime: post.date,
  })
}

export function toolsSeo() {
  return seo({
    title: 'Tools',
    description: 'Small apps by Jin that you can open and use in your browser.',
    path: '/tools',
    image: { src: '/img/projects-vignette.webp', alt: 'Tools preview image' },
  })
}

export function projectsIndexSeo() {
  return seo({
    title: 'Projects',
    description: 'Projects by Jin, with write-ups of why each one existed and what was built.',
    path: '/projects',
    image: { src: '/img/projects-vignette.webp', alt: 'Projects preview image' },
  })
}

export function projectSeo(project: Project) {
  return seo({
    title: project.name,
    description: project.intent,
    path: `/projects/${project.slug}`,
    image: project.images?.[0],
  })
}
