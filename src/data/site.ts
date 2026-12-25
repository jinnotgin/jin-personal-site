export const site = {
	name: 'Jin',
	formalName: 'Lin Jin',
	url: import.meta.env.VITE_SITE_URL ?? 'https://itsjin.com',
	role: 'Applied innovation that shapes digital and human systems',
	description:
		"Jin follows where technology and ideas are going, builds real things to test them, and writes about what it means for people and the systems they work in.",
	previewDescription:
		'Jin follows where technology and ideas are going, builds real things to test them, and writes about what it means for people and the systems they work in.',
	previewImage: '/img/og-card.png',
	previewAlt:
		'A small person flying a large kite beside the words: I track early signals, then build to understand them.',
	contact: {
		email: 'hey@itsjin.com',
		links: [
			{ label: 'Email', href: 'mailto:hey@itsjin.com' },
			{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/jin-sg/' },
			{ label: 'GitHub', href: 'https://github.com/jinnotgin' },
		],
	},
}

export const nav = [
	{ to: '/writing', label: 'Writing' },
	{ to: '/tools', label: 'Tools' },
	{ to: '/projects', label: 'Projects' },
	{ to: '/journey', label: 'Journey' },
	{ to: '/shelf', label: 'Shelf' },
	{ to: '/contact', label: 'Contact' },
]
