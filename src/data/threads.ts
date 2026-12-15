import type { Thread } from './types'

/**
 * The recurring threads Jin returns to. These are the homepage.
 * `angle` places the node on the constellation (degrees, 0 = right,
 * increasing with screen y; 270 = top). Connections are the evidence trails.
 */
export const threads: Thread[] = [
	{
		id: 'applied-ai',
		label: 'Applied AI in practice',
		line: 'AI tools that survive contact with real workflows.',
		blurb:
			'My AI work deals with the parts demos usually skip: confidential data, uneven adoption, messy files, cost, latency, and the cognitive debt these tools can create. The question I care about is whether a model can be turned into a tool people can trust and use at work.',
		angle: 270,
		journey: ['applied-innovation-lead'],
	},
	{
		id: 'public-platforms',
		label: 'Public platforms',
		line: 'Policy intent translated into services people depend on.',
		blurb:
			'Large public-sector systems where policy, agency needs, delivery constraints, and user outcomes all have to fit into one service. The user-facing product is only part of the job. A lot of the work is deciding what not to build, keeping things usable at scale, and calling out trade-offs before they become hard to fix.',
		angle: 198,
		journey: ['training-allowance-system', 'student-learning-space'],
	},
	{
		id: 'signals',
		label: 'Sensemaking tools',
		line: 'Making messy signals easier to inspect and act on.',
		blurb:
			'These projects start with information that is too scattered to reason about directly: events across the web, skills taxonomies, survey responses, market signals. The work is to clean, structure, and present the material so a person can see what matters without wading through everything first.',
		angle: 126,
		journey: ['forensic-analytics', 'signals-and-research'],
	},
	{
		id: 'human',
		label: 'Commercial workflows',
		line: 'Client and enterprise operations made easier to run.',
		blurb:
			'Client and enterprise work focused on internal operations. Most of the job is cutting down manual friction so the work is easier to run and audit.',
		angle: 54,
		journey: [
			'audit-modernisation',
			'digital-village-developer',
			'mindef-procurement',
			'ncs-deployment',
		],
	},
	{
		id: 'homegrown',
		label: 'Personal builds',
		line: 'Self-initiated tools built close to the problem.',
		blurb:
			'Smaller projects that start from my own problems or curiosity: food decisions, hardware experiments, games, utilities, and small apps. Usually built to scratch an itch or test an idea properly.',
		angle: 342,
		journey: [],
	},
]

export const threadById = (id: string) => threads.find((t) => t.id === id)
