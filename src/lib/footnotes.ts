import type { Parser, Token, TokenizerAndRendererExtension, Tokens } from 'marked'

interface Note {
	number: number
	tokens: Token[]
	references: number
}

const DEFINITION = /^ {0,3}\[\^([^\]\n]+)\]:[ \t]*([^\n]*)(?:\n|$)/
const REFERENCE = /^\[\^([^\]\n]+)\]/
const INDENTED = /^(?: {4}|\t)/
/** Lines that start something new, so they cannot be the rest of a wrapped note. */
const NEW_BLOCK = /^ {0,3}(?:\[\^[^\]]+\]:|#{1,6}\s|>|[-*+]\s|\d+[.)]\s|`{3}|~{3}|<|\||(?:[-*_] *){3,}$)/

/** A note runs on through wrapped lines, and through indented lines after a blank one. */
function takeDefinition(src: string) {
	const first = DEFINITION.exec(src)
	if (!first) return undefined
	const lines = [first[2]!]
	let end = first[0].length
	let position = end
	let afterBlank = false
	while (position < src.length) {
		const newline = src.indexOf('\n', position)
		const next = newline === -1 ? src.length : newline + 1
		const line = src.slice(position, next).replace(/\n$/, '')
		const blank = !line.trim()
		if (!blank && !INDENTED.test(line) && (afterBlank || NEW_BLOCK.test(line))) break
		lines.push(line.replace(/^(?: {1,4}|\t)/, ''))
		position = next
		// Blank lines only belong to the note if more of it follows them.
		if (!blank) end = next
		afterBlank = blank
	}
	return { id: first[1]!, raw: src.slice(0, end), text: lines.join('\n').trim() }
}

/**
 * `[^id]` references and `[^id]: note` definitions, for one render. Working on
 * marked's own tokens keeps code, escapes, link text and raw HTML untouched.
 */
export function createFootnotes() {
	const notes = new Map<string, Note>()
	const cited: Note[] = []
	const find = (id: string) => notes.get(id.trim().toLowerCase())

	const definition: TokenizerAndRendererExtension = {
		name: 'footnoteDefinition',
		level: 'block',
		start: (src) => {
			const match = /(?:^|\n) {0,3}\[\^[^\]\n]+\]:/.exec(src)
			return match ? match.index + (match[0].startsWith('\n') ? 1 : 0) : undefined
		},
		tokenizer(src) {
			const taken = takeDefinition(src)
			if (!taken) return undefined
			const { top } = this.lexer.state
			this.lexer.state.top = true
			const tokens = this.lexer.blockTokens(taken.text)
			this.lexer.state.top = top
			// As with link definitions, the first one wins.
			if (!find(taken.id)) {
				notes.set(taken.id.trim().toLowerCase(), { number: 0, tokens, references: 0 })
			}
			return { type: 'footnoteDefinition', raw: taken.raw }
		},
		renderer: () => '',
	}

	const reference: TokenizerAndRendererExtension = {
		name: 'footnoteReference',
		level: 'inline',
		start: (src) => {
			const index = src.indexOf('[^')
			return index === -1 ? undefined : index
		},
		tokenizer(src) {
			// A link cannot sit inside another link.
			if (this.lexer.state.inLink) return undefined
			const match = REFERENCE.exec(src)
			const note = match && find(match[1]!)
			return note ? { type: 'footnoteReference', raw: match[0], note } : undefined
		},
		renderer(token) {
			const note = (token as Tokens.Generic).note as Note
			if (!note.number) note.number = cited.push(note)
			note.references++
			const { number } = note
			return `<sup class="footnote-ref"><a href="#fn-${number}" id="${referenceId(number, note.references)}" aria-label="Footnote ${number}">${number}</a></sup>`
		},
	}

	/** Call once the page itself is rendered, as that is what numbers the notes. */
	function renderSection(parser: Parser): string {
		const bodies: string[] = []
		// Notes can cite further notes, so the list may grow as it is rendered.
		for (let i = 0; i < cited.length; i++) {
			const { tokens } = cited[i]!
			const only = tokens.length === 1 ? tokens[0]! : undefined
			bodies.push(
				only?.type === 'paragraph'
					? `<span class="footnote-body">${parser.parseInline((only as Tokens.Paragraph).tokens)}</span>`
					: `<div class="footnote-body">${parser.parse(tokens)}</div>`,
			)
		}
		if (!bodies.length) return ''
		const items = cited.map((note, i) => `<li id="fn-${note.number}">${bodies[i]} ${backrefs(note)}</li>`)
		return `\n<section class="footnotes" aria-label="Footnotes">\n<ol>\n${items.join('\n')}\n</ol>\n</section>`
	}

	return { extensions: [definition, reference], renderSection }
}

const referenceId = (number: number, use: number) => `fnref-${number}${use > 1 ? `-${use}` : ''}`

function backrefs({ number, references }: Note) {
	return Array.from({ length: references }, (_, i) => {
		const use = i + 1
		const label = `Back to reference ${number}${use > 1 ? `, use ${use}` : ''}`
		// The variation selector stops phones drawing the arrow as an emoji.
		return `<a class="footnote-backref" href="#${referenceId(number, use)}" aria-label="${label}">↩\uFE0E${use > 1 ? `<sup>${use}</sup>` : ''}</a>`
	}).join(' ')
}
