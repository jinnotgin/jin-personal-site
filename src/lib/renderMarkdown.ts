import { parse, SyntaxKind, walk } from 'html5parser'
import { Lexer, Marked, Parser, Renderer, type Tokens } from 'marked'
import type { ResponsiveImageMap } from '@/lib/contentAssets'
import { createFootnotes } from '@/lib/footnotes'

const escapeAttr = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

function linkAttributes(existingRel = '') {
  const rel = new Set(existingRel.split(/\s+/).filter(Boolean))
  rel.add('noopener')
  rel.add('noreferrer')
  return `target="_blank" rel="${escapeAttr([...rel].join(' '))}"`
}

// Marked passes raw HTML through without invoking renderer.link. Rewrite only
// opening anchor tags so inline fragments and whole figures work in SSR too.
function renderRawHtml(html: string) {
  if (!/<a\s/i.test(html)) return html

  let result = ''
  let offset = 0
  walk(parse(html), {
    enter(node) {
      if (node.type !== SyntaxKind.Tag || node.name !== 'a') return
      const attrs = node.attributes
      const hrefAttr = attrs.find((attr) => attr.name.value.toLowerCase() === 'href')
      if (!hrefAttr) return
      if (hrefAttr.value?.value.startsWith('#')) return

      const rel = attrs.find((attr) => attr.name.value.toLowerCase() === 'rel')
      const other = attrs
        .filter((attr) => !/^(target|rel)$/i.test(attr.name.value))
        .map((attr) => html.slice(attr.start, attr.end))
      result += html.slice(offset, node.open.start)
      result += `<a ${other.join(' ')} ${linkAttributes(rel?.value?.value)}>`
      offset = node.open.end
    },
  })
  return result + html.slice(offset)
}

// Transforms `:::cols\n...\n:::` blocks into a `<div class="cols">` wrapper.
// Blank lines around the inner content let marked re-enter markdown parsing
// per CommonMark HTML block rules.
function expandColsDirective(markdown: string): string {
  return markdown.replace(
    /^:::cols[ \t]*\r?\n([\s\S]*?)\r?\n:::[ \t]*$/gm,
    (_match, inner: string) => `<div class="cols">\n\n${inner}\n\n</div>`,
  )
}

export function renderMarkdown(markdown: string, responsiveImages: ResponsiveImageMap = {}): string {
  const renderer = new Renderer()
  const footnotes = createFootnotes()
  // Extensions go on their own instance, so one post's notes never reach another.
  const { defaults } = new Marked({ extensions: footnotes.extensions })
  const options = { ...defaults, async: false, gfm: true, breaks: false, renderer }
  const parser = new Parser(options)

  renderer.html = ({ text }) => renderRawHtml(text)

  renderer.link = ({ href, title, tokens }: Tokens.Link) => {
    const text = renderer.parser.parseInline(tokens)
    const titleAttribute = title ? ` title="${escapeAttr(title)}"` : ''
    if (href.startsWith('#')) {
      return `<a href="${escapeAttr(href)}"${titleAttribute}>${text}</a>`
    }
    return `<a href="${escapeAttr(href)}"${titleAttribute} ${linkAttributes()}>${text}</a>`
  }

  renderer.image = ({ href, title, text }: Tokens.Image) => {
    const responsiveImage = responsiveImages[href]
    const imageClass = ' class="content-image"'
    const img = responsiveImage
      ? `<picture class="content-picture">${responsiveImage.sources
          .map(
            (source) =>
              `<source type="${escapeAttr(source.type)}" srcset="${escapeAttr(source.srcset)}" />`,
          )
          .join('')}<img${imageClass} src="${escapeAttr(responsiveImage.fallback)}" alt="${escapeAttr(text)}" loading="lazy" decoding="async" width="${responsiveImage.width}" height="${responsiveImage.height}" sizes="(min-width: 760px) 720px, 92vw" /></picture>`
      : `<img${imageClass} src="${escapeAttr(href)}" alt="${escapeAttr(text)}" loading="lazy" decoding="async" />`
    if (title) {
      const caption = parser.parseInline(Lexer.lexInline(title, options))
      return `<figure class="content-figure">${img}<figcaption>${caption}</figcaption></figure>`
    }
    return img
  }

  const html = parser.parse(Lexer.lex(expandColsDirective(markdown), options))
  return html + footnotes.renderSection(parser)
}
