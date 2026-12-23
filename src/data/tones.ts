export interface Tone {
	/** The page ground while this station is tuned in. */
	bg: string
	/** Text and halftone dots. Must reach 4.5:1 on `bg`; tuner.test.ts checks. */
	ink: string
}

/** Jin's own colours, used at the "now" end of the dial and by the site chrome. */
export const HOME_TONE: Tone = { bg: '#1d3a2c', ink: '#e8f0d6' }

/** The reading surface, for when the header sits over an article rather than a colour. */
export const PAPER_TONE: Tone = { bg: 'var(--color-paper)', ink: 'var(--color-ink)' }

/** One pair per project, taken from how the project itself looks where it can be. */
export const tones: Record<string, Tone> = {
	'jt-concierge': { bg: '#0b2036', ink: '#74bbff' },
	'the-resistance': { bg: '#17110f', ink: '#ff6f52' },
	timemoo: { bg: '#f7a8c4', ink: '#4a0f2b' },
	relatus: { bg: '#c3d63f', ink: '#2c3305' },
	alastair: { bg: '#173f8a', ink: '#ffd86b' },
	nearly: { bg: '#b5dcef', ink: '#143a56' },
	'smart-mirror': { bg: '#141a18', ink: '#e4efe9' },
	coingossip: { bg: '#3fa9de', ink: '#06253a' },
	'student-learning-space': { bg: '#2447c4', ink: '#fff0b8' },
	'bmw-vantage': { bg: '#0a4a57', ink: '#d0f4f6' },
	faveats: { bg: '#f2a541', ink: '#3b1d05' },
	promptpal: { bg: '#ff7d49', ink: '#2b1006' },
	testforge: { bg: '#0d5a52', ink: '#cdfdea' },
	pete: { bg: '#101c3d', ink: '#8fd0ff' },
	'training-allowance-system': { bg: '#f1c0cb', ink: '#701432' },
	'now-in-singapore': { bg: '#ffcf3f', ink: '#33203f' },
	'pinyin-k': { bg: '#2a1a45', ink: '#c5fb6b' },
	pixelpress: { bg: '#4a4cd8', ink: '#f1f1ff' },
	shhsaid: { bg: '#efe4d4', ink: '#2c2621' },
	xiexie: { bg: '#c62f2a', ink: '#fff3e6' },
	'skills-framework-explorer': { bg: '#1f5f9e', ink: '#e6f2ff' },
	gladden: { bg: '#cddcbd', ink: '#2c4729' },
}

export const toneFor = (slug: string): Tone => tones[slug] ?? HOME_TONE
