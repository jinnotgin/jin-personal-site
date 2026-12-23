import type { ResponsiveImage } from '@/lib/contentAssets'

export type ProjectStatus = 'active' | 'archived'

export interface ProjectLink {
  label: string
  href: string
}

export interface ProjectImage {
  src: string
  alt: string
  responsive?: ResponsiveImage
}

export interface ProjectMeta {
  slug: string
  name: string
  threads: ThreadId[]
  year: string
  status: ProjectStatus
  /** One-line statement of what it is. */
  intent: string
  stack: string[]
  links?: ProjectLink[]
  images?: ProjectImage[]
}

export interface Project extends ProjectMeta {
  html: string
}

export type ThreadId =
  | 'applied-ai'
  | 'public-platforms'
  | 'signals'
  | 'homegrown'
  | 'human'

export interface Thread {
  id: ThreadId
  label: string
  /** Short line shown on the map node. */
  line: string
  /** Longer framing shown when the trail opens. */
  blurb: string
  journey: string[]
  external?: ProjectLink[]
}

export interface PostMeta {
  slug: string
  title: string
  date: string
  excerpt: string
  tags: string[]
  status: 'published' | 'draft'
  category: string
  image?: ProjectImage
}

export interface Post extends PostMeta {
  html: string
  readingMinutes: number
  prev?: WritingPostNeighbor
  next?: WritingPostNeighbor
}

export interface WritingPostNeighbor {
  slug: string
  title: string
}

export interface WritingPostSource {
  meta: PostMeta
  body: string
  markdownPath: string
  prev?: WritingPostNeighbor
  next?: WritingPostNeighbor
}

export interface ProjectSource {
  meta: ProjectMeta
  body: string
  markdownPath: string
  rawLinks: string[]
  rawImages: string[]
}

export interface JourneyEntry {
  id: string
  /** Shown large in place of the starting year. */
  marker?: string
  /** Ran alongside the jobs, so it has its own line on the timeline. */
  alongside?: true
  period: string
  role: string
  org: string
  summary: string | string[]
  threads: ThreadId[]
  /** Slugs of the projects this work produced. */
  projects?: string[]
}

export interface ShelfItem {
  kind: 'book' | 'person' | 'place' | 'idea'
  title: string
  by?: string
  href: string
  note: string
}
