// Plain-text (markdown-ish) view of the page's <main>, used for llms-full.txt.
// Skips scripts, styles, SVG, buttons and anything aria-hidden; keeps headings, paragraphs and list items.
const VOID = new Set(['br', 'img', 'meta', 'link', 'input', 'hr', 'source', 'wbr', 'col', 'area', 'track', 'path', 'circle', 'rect', 'ellipse', 'line', 'polyline', 'polygon', 'stop', 'use']);
const SKIP = new Set(['script', 'style', 'svg', 'button', 'canvas', 'template', 'noscript', 'form', 'select', 'dialog']);
const BLOCK = new Set(['p', 'li', 'blockquote', 'figcaption', 'dt', 'dd', 'h1', 'h2', 'h3', 'h4', 'summary']);
const INLINE = new Set(['a', 'em', 'i', 'strong', 'abbr', 'sup', 'sub', 'q', 'cite', 'small']);
const PRE = { h1: '# ', h2: '## ', h3: '### ', h4: '#### ', li: '- ', blockquote: '> ' };
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));

export function pageText(html) {
  const m = html.match(/<main[^>]*>([\s\S]*)<\/main>/); if (!m) return '';
  const out = [], stack = []; let skip = 0, cur = null;
  for (const t of m[1].matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+)/g)) {
    const [, close, rawTag, attrs = '', text] = t;
    if (text !== undefined) { if (cur && !skip) cur.s += text; continue; }
    if (!rawTag) continue;
    const tag = rawTag.toLowerCase();
    if (!close) {
      if (VOID.has(tag) || attrs.trim().endsWith('/')) { if (cur && tag === 'br') cur.s += ' '; continue; }
      const hidden = /aria-hidden="true"|\shidden(?:[\s=>]|$)|class="[^"]*\b(?:sr-skip|cite)\b/.test(attrs) || SKIP.has(tag);
      stack.push([tag, hidden]); if (hidden) skip++;
      if (!skip && BLOCK.has(tag) && !cur) cur = { tag, s: '' };
      else if (cur && !INLINE.has(tag)) cur.s += ' ';
    } else {
      if (cur && !INLINE.has(tag)) cur.s += ' ';
      while (stack.length) { const [tt, h] = stack.pop(); if (h) skip--; if (tt === tag) break; }
      if (cur && tag === cur.tag) {
        const s = ent(cur.s).replace(/\s+/g, ' ').trim();
        if (s) out.push(tag === 'dt' ? '\u0000' + s : (PRE[tag] || '') + s);
        cur = null;
      }
    }
  }
  const res = [];
  for (let i = 0; i < out.length; i++) if (out[i][0] === '\u0000') { out[i] = `- ${out[i].slice(1)}: ${out[i + 1] || ''}`; out.splice(i + 1, 1); }
  for (const l of out) { if (l.startsWith('#') && res.length) res.push(''); res.push(l); if (l.startsWith('#')) res.push(''); }
  return res.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
