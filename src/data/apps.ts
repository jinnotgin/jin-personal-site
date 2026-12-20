export interface App {
	/** Matches the project slug, so every app has a write-up. */
	slug: string
	name: string
	/** What you would open it to do. */
	task: string
	/** Finishes "I want to…" on the Tools page. */
	want: string
	url: string
	icon: string
	/** The app's own colour, behind its screenshot on the Tools page. */
	color: string
	shot: string
	/** Anything worth knowing before opening it. */
	note?: string
}

/** Apps anyone can open today, in the order they are listed. */
export const apps: App[] = [
	{
		slug: 'now-in-singapore',
		name: 'Now In Singapore',
		task: 'See what’s on this weekend',
		want: 'find places to go this weekend',
		url: 'https://nowinsg.com',
		icon: '/img/apps/now-in-singapore.svg',
		color: '#e85336',
		shot: '/img/apps/shots/now-in-singapore.webp',
	},
	{
		slug: 'pixelpress',
		name: 'PixelPress',
		task: 'Shrink a PDF without uploading it',
		want: 'shrink a PDF privately',
		url: 'https://pixelpress.jinnotgin.com/',
		icon: '/img/apps/pixelpress.svg',
		color: '#5254e1',
		shot: '/img/apps/shots/pixelpress.webp',
	},
	{
		slug: 'shhsaid',
		name: 'shhsaid',
		task: 'Turn a recording into text, privately',
		want: 'transcribe a recording privately',
		url: 'https://shhsaid.web.app',
		icon: '/img/apps/shhsaid.svg',
		color: '#2c2621',
		shot: '/img/apps/shots/shhsaid.webp',
		note: 'Best in Chrome on a computer',
	},
	{
		slug: 'xiexie',
		name: '写写 Xiě Xiě',
		task: 'Practise writing Chinese by hand',
		want: 'write Chinese by hand',
		url: 'https://xiexie.web.app',
		icon: '/img/apps/xiexie.svg',
		color: '#c62f2a',
		shot: '/img/apps/shots/xiexie.webp',
	},
	{
		slug: 'pinyin-k',
		name: 'Pinyin K',
		task: 'Read Mandarin lyrics with pinyin',
		want: 'read Mandarin lyrics in pinyin',
		url: 'https://pinyink.itsjin.com',
		icon: '/img/apps/pinyin-k.svg',
		color: '#c5fb6b',
		shot: '/img/apps/shots/pinyin-k.webp',
		note: 'Lyrics only. Play your music separately.',
	},
	{
		slug: 'skills-framework-explorer',
		name: 'Skills Framework Explorer',
		task: 'Compare the skills behind two jobs',
		want: 'compare the skills two jobs need',
		url: 'https://job-skills-explorer.web.app/',
		icon: '/img/apps/skills-framework-explorer.svg',
		color: '#1f5f9e',
		shot: '/img/apps/shots/skills-framework-explorer.webp',
	},
	{
		slug: 'gladden',
		name: 'Gladden',
		task: 'Note three good things each day',
		want: 'remember good things',
		url: 'https://gladden.web.app',
		icon: '/img/apps/gladden.png',
		color: '#6f8f5f',
		shot: '/img/apps/shots/gladden.webp',
		note: 'Needs a Google sign-in',
	},
]

export const appBySlug = (slug: string) => apps.find((app) => app.slug === slug)
