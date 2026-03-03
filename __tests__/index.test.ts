import { describe, it, expect } from 'vitest'
import { deltaToHtml, deltaToPlainText } from '../src/index'

// ── deltaToHtml ──

describe('deltaToHtml', () => {
  it('returns empty string for empty input', () => {
    expect(deltaToHtml('')).toBe('')
  })

  it('returns empty string for null/undefined coerced to string', () => {
    expect(deltaToHtml(null as any)).toBe('')
    expect(deltaToHtml(undefined as any)).toBe('')
  })

  it('returns malformed JSON as-is', () => {
    const bad = '{not valid json'
    expect(deltaToHtml(bad)).toBe(bad)
  })

  it('returns valid JSON without ops array as-is', () => {
    const json = JSON.stringify({ foo: 'bar' })
    expect(deltaToHtml(json)).toBe(json)
  })

  it('returns legacy HTML as-is (backward compat)', () => {
    const html = '<p>Hello <strong>world</strong></p>'
    expect(deltaToHtml(html)).toBe(html)
  })

  // ── Plain text ──

  it('converts plain text delta to <p>', () => {
    const delta = JSON.stringify({
      ops: [{ insert: 'Hello world\n' }]
    })
    expect(deltaToHtml(delta)).toBe('<p>Hello world</p>')
  })

  it('converts multiple paragraphs', () => {
    const delta = JSON.stringify({
      ops: [{ insert: 'Line one\nLine two\n' }]
    })
    expect(deltaToHtml(delta)).toBe('<p>Line one</p><p>Line two</p>')
  })

  it('renders empty lines as <br>', () => {
    const delta = JSON.stringify({
      ops: [{ insert: 'Before\n\nAfter\n' }]
    })
    expect(deltaToHtml(delta)).toBe('<p>Before</p><br><p>After</p>')
  })

  // ── Inline formats — individual ──

  it('renders bold', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Hello ' },
        { insert: 'bold', attributes: { bold: true } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p>Hello <strong>bold</strong></p>')
  })

  it('renders italic', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Hello ' },
        { insert: 'italic', attributes: { italic: true } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p>Hello <em>italic</em></p>')
  })

  it('renders underline', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'underlined', attributes: { underline: true } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><u>underlined</u></p>')
  })

  it('renders strikethrough', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'struck', attributes: { strike: true } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><s>struck</s></p>')
  })

  // ── Inline formats — nested ──

  it('renders bold + italic combined', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'combo', attributes: { bold: true, italic: true } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><em><strong>combo</strong></em></p>')
  })

  it('renders bold + italic + underline + strike combined', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'all', attributes: { bold: true, italic: true, underline: true, strike: true } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><s><u><em><strong>all</strong></em></u></s></p>')
  })

  // ── Color and background ──

  it('renders color as inline style', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'red text', attributes: { color: '#ff0000' } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><span style="color:#ff0000">red text</span></p>')
  })

  it('renders background as inline style', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'highlighted', attributes: { background: '#ffff00' } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><span style="background-color:#ffff00">highlighted</span></p>')
  })

  it('renders color and background together', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'styled', attributes: { color: '#ff0000', background: '#00ff00' } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><span style="color:#ff0000;background-color:#00ff00">styled</span></p>')
  })

  // ── Link ──

  it('renders link with href', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'click here', attributes: { link: 'https://example.com' } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><a href="https://example.com" target="_blank">click here</a></p>')
  })

  // ── Headers ──

  it('renders h1', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Title' },
        { insert: '\n', attributes: { header: 1 } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<h1>Title</h1>')
  })

  it('renders h2', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Subtitle' },
        { insert: '\n', attributes: { header: 2 } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<h2>Subtitle</h2>')
  })

  it('renders h3 through h6', () => {
    for (let level = 3; level <= 6; level++) {
      const delta = JSON.stringify({
        ops: [
          { insert: `H${level}` },
          { insert: '\n', attributes: { header: level } }
        ]
      })
      expect(deltaToHtml(delta)).toBe(`<h${level}>H${level}</h${level}>`)
    }
  })

  // ── Blockquote ──

  it('renders blockquote', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'A wise quote' },
        { insert: '\n', attributes: { blockquote: true } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<blockquote>A wise quote</blockquote>')
  })

  // ── Code block ──

  it('renders single-line code block', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'const x = 1' },
        { insert: '\n', attributes: { 'code-block': true } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<pre>const x = 1</pre>')
  })

  it('merges consecutive code-block lines into one <pre>', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'const x = 1' },
        { insert: '\n', attributes: { 'code-block': true } },
        { insert: 'const y = 2' },
        { insert: '\n', attributes: { 'code-block': true } },
        { insert: 'return x + y' },
        { insert: '\n', attributes: { 'code-block': true } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<pre>const x = 1\nconst y = 2\nreturn x + y</pre>')
  })

  it('produces two separate <pre> blocks when interrupted by a paragraph', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'block A' },
        { insert: '\n', attributes: { 'code-block': true } },
        { insert: 'a paragraph' },
        { insert: '\n' },
        { insert: 'block B' },
        { insert: '\n', attributes: { 'code-block': true } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<pre>block A</pre><p>a paragraph</p><pre>block B</pre>')
  })

  // ── Lists ──

  it('renders ordered list with multiple items', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'First' },
        { insert: '\n', attributes: { list: 'ordered' } },
        { insert: 'Second' },
        { insert: '\n', attributes: { list: 'ordered' } },
        { insert: 'Third' },
        { insert: '\n', attributes: { list: 'ordered' } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<ol><li>First</li><li>Second</li><li>Third</li></ol>')
  })

  it('renders bullet list with multiple items', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Apple' },
        { insert: '\n', attributes: { list: 'bullet' } },
        { insert: 'Banana' },
        { insert: '\n', attributes: { list: 'bullet' } },
        { insert: 'Cherry' },
        { insert: '\n', attributes: { list: 'bullet' } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<ul><li>Apple</li><li>Banana</li><li>Cherry</li></ul>')
  })

  it('flushes first list on type transition (ordered → bullet)', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'One' },
        { insert: '\n', attributes: { list: 'ordered' } },
        { insert: 'Two' },
        { insert: '\n', attributes: { list: 'ordered' } },
        { insert: 'Dot A' },
        { insert: '\n', attributes: { list: 'bullet' } },
        { insert: 'Dot B' },
        { insert: '\n', attributes: { list: 'bullet' } }
      ]
    })
    expect(deltaToHtml(delta)).toBe(
      '<ol><li>One</li><li>Two</li></ol>' +
      '<ul><li>Dot A</li><li>Dot B</li></ul>'
    )
  })

  // ── Image embed ──

  it('renders image embed', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: { image: 'https://example.com/photo.jpg' } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p><img src="https://example.com/photo.jpg"></p>')
  })

  // ── Video embed ──

  it('renders video embed', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: { video: 'https://youtube.com/embed/abc' } },
        { insert: '\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe(
      '<p><iframe src="https://youtube.com/embed/abc" frameborder="0" allowfullscreen></iframe></p>'
    )
  })

  // ── Alignment and indent ──

  it('renders text alignment', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Centered' },
        { insert: '\n', attributes: { align: 'center' } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p style="text-align:center">Centered</p>')
  })

  it('renders indent', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Indented' },
        { insert: '\n', attributes: { indent: 2 } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<p style="padding-left:6em">Indented</p>')
  })

  // ── Mixed content ──

  it('renders paragraph → list → code block → paragraph in sequence', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Intro text.\n' },
        { insert: 'Step 1' },
        { insert: '\n', attributes: { list: 'ordered' } },
        { insert: 'Step 2' },
        { insert: '\n', attributes: { list: 'ordered' } },
        { insert: 'const x = 1' },
        { insert: '\n', attributes: { 'code-block': true } },
        { insert: 'return x' },
        { insert: '\n', attributes: { 'code-block': true } },
        { insert: 'Closing paragraph.\n' }
      ]
    })
    expect(deltaToHtml(delta)).toBe(
      '<p>Intro text.</p>' +
      '<ol><li>Step 1</li><li>Step 2</li></ol>' +
      '<pre>const x = 1\nreturn x</pre>' +
      '<p>Closing paragraph.</p>'
    )
  })

  // ── State transitions ──

  it('handles list → code-block → list transition', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Item' },
        { insert: '\n', attributes: { list: 'bullet' } },
        { insert: 'code' },
        { insert: '\n', attributes: { 'code-block': true } },
        { insert: 'Item2' },
        { insert: '\n', attributes: { list: 'bullet' } }
      ]
    })
    expect(deltaToHtml(delta)).toBe('<ul><li>Item</li></ul><pre>code</pre><ul><li>Item2</li></ul>')
  })

  // ── Trailing content ──

  it('handles delta without trailing newline', () => {
    const delta = JSON.stringify({
      ops: [{ insert: 'No trailing newline' }]
    })
    expect(deltaToHtml(delta)).toBe('<p>No trailing newline</p>')
  })

  // ── XSS safety ──

  it('escapes HTML in text content', () => {
    const delta = JSON.stringify({
      ops: [{ insert: '<script>alert("xss")</script>\n' }]
    })
    expect(deltaToHtml(delta)).toBe('<p>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</p>')
  })

  it('escapes HTML in link href', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'click', attributes: { link: '"><script>alert(1)</script>' } },
        { insert: '\n' }
      ]
    })
    const result = deltaToHtml(delta)
    expect(result).not.toContain('<script>')
  })

  it('escapes HTML in image src', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: { image: '"><script>alert(1)</script>' } },
        { insert: '\n' }
      ]
    })
    const result = deltaToHtml(delta)
    expect(result).not.toContain('<script>')
    expect(result).toContain('&lt;script&gt;')
  })
})

// ── deltaToPlainText ──

describe('deltaToPlainText', () => {
  it('returns empty string for empty input', () => {
    expect(deltaToPlainText('')).toBe('')
  })

  it('returns empty string for null/undefined', () => {
    expect(deltaToPlainText(null as any)).toBe('')
    expect(deltaToPlainText(undefined as any)).toBe('')
  })

  it('strips HTML tags from legacy HTML (backward compat)', () => {
    expect(deltaToPlainText('<p>Hello <strong>world</strong></p>'))
      .toBe('Hello world')
  })

  it('extracts plain text from delta, ignoring formatting', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Hello ' },
        { insert: 'world', attributes: { bold: true } },
        { insert: '\n' }
      ]
    })
    expect(deltaToPlainText(delta)).toBe('Hello world')
  })

  it('excludes image embeds from output', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Before ' },
        { insert: { image: 'http://example.com/img.jpg' } },
        { insert: ' after\n' }
      ]
    })
    expect(deltaToPlainText(delta)).toBe('Before  after')
  })

  it('excludes video embeds from output', () => {
    const delta = JSON.stringify({
      ops: [
        { insert: 'Before ' },
        { insert: { video: 'http://example.com/vid.mp4' } },
        { insert: ' after\n' }
      ]
    })
    expect(deltaToPlainText(delta)).toBe('Before  after')
  })

  it('handles multi-paragraph delta', () => {
    const delta = JSON.stringify({
      ops: [{ insert: 'Line one\nLine two\n' }]
    })
    expect(deltaToPlainText(delta)).toBe('Line one\nLine two')
  })
})
