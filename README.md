# quill2-delta-html

[![npm](https://img.shields.io/npm/v/quill2-delta-html)](https://www.npmjs.com/package/quill2-delta-html)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Convert [Quill 2](https://quilljs.com/) Delta to HTML or plain text.

**Zero dependencies. Cloudflare Workers / Edge Runtime safe.**

## Why?

The existing [`quill-delta-to-html`](https://www.npmjs.com/package/quill-delta-to-html) package:

- Is abandoned (last published April 2022)
- Depends on `lodash.isequal`, which uses `Function('return this')()` — **prohibited in Cloudflare Workers and Edge Runtimes**
- Has no Quill 2 support

This package is a minimal, zero-dependency replacement that handles all standard Quill 2 formats.

## Install
```bash
npm install quill2-delta-html
```

## Usage

Both functions accept the Delta as a JSON string, which is how it comes out of a database or hidden input field.
```ts
import { deltaToHtml, deltaToPlainText } from 'quill2-delta-html'

// Delta stored as a JSON string (e.g. from your database)
const raw = '{"ops":[{"insert":"Hello "},{"insert":"world","attributes":{"bold":true}},{"insert":"\n"}]}'

deltaToHtml(raw)
// => '<p>Hello <strong>world</strong></p>'

deltaToPlainText(raw)
// => 'Hello world'
```

## Supported formats

All standard Quill 2 formats:

| Category | Formats |
| --- | --- |
| Inline | bold, italic, underline, strike |
| Style | color, background |
| Link | link (with `target="_blank"`) |
| Block | header (1–6), blockquote, code-block |
| List | ordered, bullet |
| Layout | align, indent |
| Embed | image, video |

## Backward compatibility

If the input is not valid Quill Delta JSON (e.g. legacy HTML stored before migrating to Delta), both functions handle it gracefully:

- `deltaToHtml()` returns the input unchanged
- `deltaToPlainText()` strips HTML tags and returns the text

This makes migration safe — existing HTML content passes through without breaking.

## API

### `deltaToHtml(rawValue: string): string`

Converts a Quill Delta JSON string to HTML. Consecutive code-block lines are merged into a single `<pre>` block. Consecutive list items are merged into a single `<ol>` or `<ul>`.

### `deltaToPlainText(rawValue: string): string`

Extracts plain text from a Quill Delta JSON string. Useful for search indexing (e.g. FTS5). Embeds (images, videos) are excluded from output.

## Limitations

- Nested lists (indented `<ol>`/`<ul>`) are not yet supported — indent inside a list renders as a flat list item
- Custom Quill blots are not handled

## License

MIT
