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
