import { describe, expect, it } from 'vitest'

import { renderMarkdown } from '@/lib/renderMarkdown'

describe('renderMarkdown', () => {
  it('renders image titles as captions', () => {
    const html = renderMarkdown(
      '![Output preview](/img/output.png "How the converted output looks")',
    )

    expect(html).toContain('<figure class="content-figure">')
    expect(html).toContain('<img class="content-image" src="/img/output.png" alt="Output preview"')
    expect(html).toContain('<figcaption>How the converted output looks</figcaption>')
    expect(html).not.toContain('![Output preview]')
  })

  it('expands a :::cols block into a side-by-side wrapper with parsed markdown inside', () => {
    const html = renderMarkdown(
      [':::cols', '![left](/img/a.png "A")', '', '![right](/img/b.png "B")', ':::'].join('\n'),
    )

    expect(html).toContain('<div class="cols">')
    expect(html).toContain('<img class="content-image" src="/img/a.png" alt="left"')
    expect(html).toContain('<img class="content-image" src="/img/b.png" alt="right"')
    expect(html).toContain('<figcaption>A</figcaption>')
    expect(html).toContain('<figcaption>B</figcaption>')
    expect(html).not.toContain(':::')
  })

  it('renders responsive image metadata as a picture element', () => {
    const html = renderMarkdown('![Output preview](/assets/output.abc123.jpg)', {
      '/assets/output.abc123.jpg': {
        width: 1200,
        height: 800,
        fallback: '/assets/output-960.def456.webp',
        sources: [
          {
            type: 'image/avif',
            srcset: '/assets/output-640.aaa111.avif 640w, /assets/output-960.bbb222.avif 960w',
          },
          {
            type: 'image/webp',
            srcset: '/assets/output-640.ccc333.webp 640w, /assets/output-960.def456.webp 960w',
          },
        ],
      },
    })

    expect(html).toContain('<picture class="content-picture">')
    expect(html).toContain(
      '<source type="image/avif" srcset="/assets/output-640.aaa111.avif 640w, /assets/output-960.bbb222.avif 960w" />',
    )
    expect(html).toContain(
      '<img class="content-image" src="/assets/output-960.def456.webp" alt="Output preview" loading="lazy" decoding="async" width="1200" height="800" sizes="(min-width: 760px) 720px, 92vw" />',
    )
  })
})

describe('links in rendered content', () => {
  it('opens raw video and caption links in new tabs like Markdown links', () => {
    const html = renderMarkdown(`<figure>
<video><a href="/demo.mp4">Watch</a></video>
<figcaption><a href="/">Home</a> or <a href="https://example.org" rel="nofollow">Play</a></figcaption>
</figure>

See <a class="more" href='/more' target="_blank">more</a> and [related posts](/writing).`)
    const container = document.createElement('div')
    container.innerHTML = html
    const links = container.querySelectorAll('a')
    expect(links).toHaveLength(5)
    for (const link of links) {
      expect(link.target).toBe('_blank')
      expect(link.relList.contains('noopener')).toBe(true)
      expect(link.relList.contains('noreferrer')).toBe(true)
    }
    expect(container.querySelector('a.more')?.getAttribute('href')).toBe('/more')
    expect(container.querySelector('a[rel~="nofollow"]')?.textContent).toBe('Play')
  })

  it('leaves named anchors and HTML examples alone', () => {
    const html = renderMarkdown('<a name="sources"></a> and `<a href="/">`')
    expect(html).toContain('<a name="sources"></a>')
    expect(html).not.toContain('target=')
  })
})

describe('numbered footnotes', () => {
  it('renders [^1] references and definitions as numbered footnotes with in-page links', () => {
    const html = renderMarkdown([
      'Real pen strokes.[^1] Trained with PyTorch.[^2]',
      '',
      '[^1]: Called online handwriting data.',
      '[^2]: Trained with [PyTorch](https://pytorch.org/).',
    ].join('\n'))

    const container = document.createElement('div')
    container.innerHTML = html

    const refs = container.querySelectorAll('sup.footnote-ref a')
    expect(refs).toHaveLength(2)
    expect(refs[0]?.textContent).toBe('1')
    expect(refs[0]?.getAttribute('href')).toBe('#fn-1')
    expect(refs[0]?.getAttribute('id')).toBe('fnref-1')
    expect(refs[0]?.hasAttribute('target')).toBe(false)

    const items = container.querySelectorAll('section.footnotes ol li')
    expect(items).toHaveLength(2)
    expect(items[0]?.getAttribute('id')).toBe('fn-1')
    expect(items[0]?.textContent).toContain('Called online handwriting data.')

    const externalLink = items[1]?.querySelector('a[href="https://pytorch.org/"]')
    expect(externalLink?.getAttribute('target')).toBe('_blank')

    const backRef = items[0]?.querySelector('a.footnote-backref')
    expect(backRef?.getAttribute('href')).toBe('#fnref-1')
    expect(backRef?.hasAttribute('target')).toBe(false)
  })

  it('ignores footnote-like syntax inside inline code and fenced code blocks', () => {
    const html = renderMarkdown('Use `[^1]` in markdown.\n\n```md\n[^1]: not a footnote\n```')
    expect(html).not.toContain('class="footnotes"')
    expect(html).not.toContain('class="footnote-ref"')
    expect(html).toContain('[^1]')
  })

  it('preserves undefined [^99] markers as literal text', () => {
    const html = renderMarkdown('No definition here[^99].')
    expect(html).not.toContain('class="footnotes"')
    expect(html).toContain('[^99]')
  })

  const render = (...lines: string[]) => {
    const container = document.createElement('div')
    container.innerHTML = renderMarkdown(lines.join('\n'))
    return container
  }
  const refIds = (root: Element) => [...root.querySelectorAll('.footnote-ref a')].map((a) => a.id)
  const bodyOf = (root: Element, n: number) => root.querySelector(`#fn-${n} .footnote-body`)

  it('gives repeated references their own ids and a way back to each', () => {
    const root = render('One[^a], two[^b], three[^a].', '', '[^a]: Shared.', '[^b]: Other.')
    expect(refIds(root)).toEqual(['fnref-1', 'fnref-2', 'fnref-1-2'])
    const backrefs = [...root.querySelectorAll('#fn-1 .footnote-backref')]
    expect(backrefs.map((a) => a.getAttribute('href'))).toEqual(['#fnref-1', '#fnref-1-2'])
    expect(new Set(backrefs.map((a) => a.getAttribute('aria-label'))).size).toBe(2)
    expect(root.querySelectorAll('.footnotes li')).toHaveLength(2)
  })

  it('numbers by first use, not by definition order, and drops unused notes', () => {
    const root = render('B[^b] then A[^a].', '', '[^unused]: Nope.', '[^a]: First.', '[^b]: Second.')
    expect(bodyOf(root, 1)?.textContent).toBe('Second.')
    expect(bodyOf(root, 2)?.textContent).toBe('First.')
    expect(root.textContent).not.toContain('Nope.')
  })

  it('keeps the note body apart from its backref, with inline markdown intact', () => {
    const root = render('Text[^1].', '', '[^1]: *Em*, `[^1]` and [a link](https://example.com).')
    const body = bodyOf(root, 1)!
    expect(body.querySelector('.footnote-backref')).toBeNull()
    expect(body.textContent).toBe('Em, [^1] and a link.')
    expect(body.querySelector('em')).not.toBeNull()
    expect(body.querySelector('code')?.textContent).toBe('[^1]')
    expect(body.querySelector('a')?.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('joins wrapped lines and keeps indented paragraphs and code in the note', () => {
    const root = render(
      'A[^1] B[^2].',
      '',
      '[^1]: Starts here',
      'and wraps.',
      '[^2]: First paragraph.',
      '',
      '    Second paragraph.',
      '',
      '    ```js',
      '    const a = 1',
      '    ```',
      '',
      'Back in the post.',
    )
    expect(bodyOf(root, 1)?.textContent).toBe('Starts here\nand wraps.')
    expect(bodyOf(root, 2)?.querySelectorAll('p')).toHaveLength(2)
    expect(bodyOf(root, 2)?.querySelector('pre code')?.textContent).toBe('const a = 1\n')
    expect(root.querySelector(':scope > p:last-of-type')?.textContent).toBe('Back in the post.')
  })

  it('does not swallow a heading straight after a definition', () => {
    const root = render('A[^1]', '', '[^1]: Note.', '## Next')
    expect(root.querySelector('h2')?.textContent).toBe('Next')
    expect(bodyOf(root, 1)?.textContent).toBe('Note.')
  })

  it('leaves code alone even when the footnote is defined', () => {
    const root = render(
      'Real[^1], `[^1]` and ``a ` [^1]``.',
      '',
      '````md',
      '```',
      '[^1]: fenced',
      'text[^1]',
      '````',
      '',
      '    indented [^1]',
      '',
      '[^1]: Note.',
    )
    expect(refIds(root)).toEqual(['fnref-1'])
    expect(bodyOf(root, 1)?.textContent).toBe('Note.')
    expect(root.querySelector('pre')?.textContent).toContain('[^1]: fenced')
  })

  it('leaves escaped markers, link text and raw HTML attributes alone', () => {
    const root = render(
      'Esc \\[^1], [link [^1]](https://example.com), <span title="[^1]">raw</span>, real[^1].',
      '',
      '[^1]: Note.',
    )
    expect(refIds(root)).toEqual(['fnref-1'])
    expect(root.querySelector('a a')).toBeNull()
    expect(root.querySelector('span[title]')?.getAttribute('title')).toBe('[^1]')
  })

  it('works in lists, tables and image captions, in reading order', () => {
    const root = render(
      '- item[^a]',
      '',
      '| h |',
      '| - |',
      '| cell[^b] |',
      '',
      '![Alt](./x.png "Caption[^c]")',
      '',
      '[^c]: C.',
      '[^b]: B.',
      '[^a]: A.',
    )
    expect(root.querySelector('ul .footnote-ref')?.textContent).toBe('1')
    expect(root.querySelector('td .footnote-ref')?.textContent).toBe('2')
    expect(root.querySelector('figcaption .footnote-ref')?.textContent).toBe('3')
  })

  it('allows a note to cite another note, or itself', () => {
    const root = render('A[^1]', '', '[^1]: See[^2].', '[^2]: Loops[^1] and[^2].')
    expect(root.querySelectorAll('.footnotes li')).toHaveLength(2)
    expect(new Set(refIds(root)).size).toBe(4)
    for (const a of root.querySelectorAll('.footnote-backref, .footnote-ref a')) {
      expect(root.querySelector(a.getAttribute('href')!)).not.toBeNull()
    }
  })

  it('starts numbering afresh on every render', () => {
    const source = 'A[^1]\n\n[^1]: Note.'
    expect(renderMarkdown(source)).toBe(renderMarkdown(source))
  })
})
