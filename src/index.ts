/**
 * quill2-delta-html — Quill 2 Delta to HTML/plain-text converter
 *
 * Zero dependencies. Cloudflare Workers / Edge Runtime safe.
 *
 * Handles standard Quill 2 formats: bold, italic, underline, strike,
 * color, background, link, header (1-6), list (ordered/bullet),
 * blockquote, code-block, align, indent, image, video.
 *
 * Backward-compatible: if input is not valid Delta JSON, returns it
 * as-is (deltaToHtml) or strips HTML tags (deltaToPlainText).
 */

interface DeltaOp {
  insert: string | Record<string, string>
  attributes?: Record<string, any>
}

interface Delta {
  ops: DeltaOp[]
}

// ── Inline formatting ──

function renderInlineAttrs(text: string, attrs: Record<string, any>): string {
  let html = escapeText(text)

  if (attrs.bold) html = `<strong>${html}</strong>`
  if (attrs.italic) html = `<em>${html}</em>`
  if (attrs.underline) html = `<u>${html}</u>`
  if (attrs.strike) html = `<s>${html}</s>`
  if (attrs.link) html = `<a href="${escapeAttr(attrs.link)}" target="_blank">${html}</a>`

  const styles: string[] = []
  if (attrs.color) styles.push(`color:${escapeAttr(attrs.color)}`)
  if (attrs.background) styles.push(`background-color:${escapeAttr(attrs.background)}`)

  if (styles.length > 0) {
    html = `<span style="${styles.join(';')}">${html}</span>`
  }

  return html
}

// ── Block wrapping ──

function wrapLine(innerHtml: string, attrs: Record<string, any>): { tag: string; html: string } {
  if (attrs['code-block']) {
    return { tag: 'code-block', html: innerHtml }
  }
  if (attrs.header && attrs.header >= 1 && attrs.header <= 6) {
    return { tag: 'header', html: `<h${attrs.header}>${innerHtml}</h${attrs.header}>` }
  }
  if (attrs.blockquote) {
    return { tag: 'blockquote', html: `<blockquote>${innerHtml}</blockquote>` }
  }
  if (attrs.list === 'ordered' || attrs.list === 'bullet') {
    return { tag: `list-${attrs.list}`, html: innerHtml }
  }

  // Default paragraph — apply align/indent as styles
  const styles: string[] = []
  if (attrs.align) styles.push(`text-align:${escapeAttr(attrs.align)}`)
  if (attrs.indent) styles.push(`padding-left:${Number(attrs.indent) * 3}em`)

  const styleAttr = styles.length > 0 ? ` style="${styles.join(';')}"` : ''
  return { tag: 'p', html: `<p${styleAttr}>${innerHtml}</p>` }
}

// ── Main converter ──

/**
 * Convert a Quill Delta JSON string to HTML.
 *
 * If the input is not valid Delta JSON (e.g. legacy HTML or plain text),
 * it is returned unchanged.
 */
export function deltaToHtml(rawValue: string): string {
  if (!rawValue) return ''
  const delta = tryParseDelta(rawValue)
  if (!delta) return rawValue  // legacy HTML — pass through

  const lines: { inlineHtml: string; blockAttrs: Record<string, any> }[] = []
  let currentInline = ''

  for (const op of delta.ops) {
    // Embed: image or video
    if (typeof op.insert === 'object' && op.insert !== null) {
      if ('image' in op.insert) {
        currentInline += `<img src="${escapeAttr(op.insert.image)}">`
      } else if ('video' in op.insert) {
        currentInline += `<iframe src="${escapeAttr(op.insert.video)}" frameborder="0" allowfullscreen></iframe>`
      }
      continue
    }

    // Text insert — split by newlines
    const text = op.insert as string
    const attrs = op.attributes || {}
    const segments = text.split('\n')

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i]!
      if (seg.length > 0) {
        currentInline += Object.keys(attrs).length > 0
          ? renderInlineAttrs(seg, attrs)
          : escapeText(seg)
      }

      // Each \n terminates a line — block attrs come from the \n's attributes
      if (i < segments.length - 1) {
        lines.push({ inlineHtml: currentInline, blockAttrs: attrs })
        currentInline = ''
      }
    }
  }

  // Trailing content without final \n
  if (currentInline) {
    lines.push({ inlineHtml: currentInline, blockAttrs: {} })
  }

  // Render lines with list and code-block grouping
  const output: string[] = []
  let listType: string | null = null
  let listItems: string[] = []
  let inCodeBlock = false
  let codeBlockLines: string[] = []

  const flushList = () => {
    if (listType && listItems.length > 0) {
      const tag = listType === 'list-ordered' ? 'ol' : 'ul'
      output.push(`<${tag}>${listItems.map(li => `<li>${li}</li>`).join('')}</${tag}>`)
      listItems = []
      listType = null
    }
  }

  const flushCodeBlock = () => {
    if (inCodeBlock && codeBlockLines.length > 0) {
      output.push(`<pre>${codeBlockLines.join('\n')}</pre>`)
      codeBlockLines = []
      inCodeBlock = false
    }
  }

  for (const line of lines) {
    const wrapped = wrapLine(line.inlineHtml, line.blockAttrs)

    if (wrapped.tag === 'code-block') {
      flushList()
      inCodeBlock = true
      codeBlockLines.push(wrapped.html)
    } else if (wrapped.tag === 'list-ordered' || wrapped.tag === 'list-bullet') {
      flushCodeBlock()
      if (listType && listType !== wrapped.tag) flushList()
      listType = wrapped.tag
      listItems.push(wrapped.html)
    } else {
      flushCodeBlock()
      flushList()
      if (wrapped.tag === 'p' && !line.inlineHtml) {
        output.push('<br>')
      } else {
        output.push(wrapped.html)
      }
    }
  }

  flushCodeBlock()
  flushList()
  return output.join('')
}

// ── Plain text extraction ──

/**
 * Extract plain text from a Quill Delta JSON string.
 *
 * If the input is not valid Delta JSON (e.g. legacy HTML),
 * HTML tags are stripped and the text is returned.
 */
export function deltaToPlainText(rawValue: string): string {
  if (!rawValue) return ''
  const delta = tryParseDelta(rawValue)
  if (!delta) {
    // Legacy HTML — strip tags
    return rawValue.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  }

  return delta.ops
    .filter((op): op is DeltaOp & { insert: string } => typeof op.insert === 'string')
    .map(op => op.insert)
    .join('')
    .trim()
}

// ── Helpers ──

function tryParseDelta(raw: string): Delta | null {
  try {
    const parsed = JSON.parse(raw)
    if (parsed && Array.isArray(parsed.ops)) return parsed as Delta
    return null
  } catch {
    return null
  }
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escapeAttr(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
