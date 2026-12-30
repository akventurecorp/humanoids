// Builds index.html, llms.txt and sitemap.xml from data/robots.json, data/visuals.json and src/template.html.
// Every key fact is baked into the raw HTML. Usage: node tools/build.mjs   (Node 18+, no dependencies)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { figure, human } from './figure.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const p = x => join(root, x);
const BASE = 'https://akventurecorp.github.io/humanoids2027/';
const today = new Date().toISOString().slice(0, 10);
const R = JSON.parse(readFileSync(p('data/robots.json'), 'utf8'));
const V = JSON.parse(readFileSync(p('data/visuals.json'), 'utf8'));
const FAQ = JSON.parse(readFileSync(p('data/faq.json'), 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STATUS = { prototype: 'Prototype', pilot: 'Pilots / early production', preorder: 'Preorder', shipping: 'On sale' };
const MOVE = r => r.mobilityLabel || (r.mobility === 'wheels' ? 'Wheels' : 'Legs');
const FUT = JSON.parse(readFileSync(p('data/futures.json'), 'utf8'));
const UNV = JSON.parse(readFileSync(p('data/unverified.json'), 'utf8'));
const PURPOSE = { home: 'Home', factory: 'Factory', logistics: 'Logistics', research: 'Research', service: 'Retail & service', care: 'Care', inspection: 'Inspection', general: 'General purpose' };

// ---- sources: dedupe by URL, number in order of first use ----
const sources = [], srcIndex = new Map();
for (const r of R) r._src = (r.sources || []).map(s => {
  if (!srcIndex.has(s.url)) { sources.push(s); srcIndex.set(s.url, sources.length); }
  return srcIndex.get(s.url);
});
const cite = r => r._src.map(n => `<a class="cite" href="#src-${n}" aria-label="Source ${n}">${n}</a>`).join('');

// drawn height: published height in cm when disclosed, otherwise the nominal height in visuals.json
for (const r of R) {
  // drawH (cm) is derived in data/robots.json from the published height (ft/in converted); else nominal
  r._h = r.drawH || V[r.id].h; r._hKnown = !!r.drawH;
  r._alt = `Stylised illustration of ${r.name} by ${r.maker}${V[r.id].altDesc ? ': ' + V[r.id].altDesc : ''}`;
}
const fig = (r, k = '') => figure({ ...V[r.id], h: r._h, alt: r._alt }, r.id + k);

const lineup = R.map((r, i) => `<li class="lu" style="--i:${i}"><a href="#${r.id}" class="lu-a" data-id="${r.id}">${fig(r, 'lu')}<span class="lu-n">${esc(r.makerShort)}<b>${esc(r.shortName)}</b></span></a></li>`).join('\n');

const card = (r, i) => `<article class="card reveal" id="${r.id}" data-purpose="${esc((r.purpose || []).join(' '))}" data-mobility="${esc(r.mobility)}" data-status="${esc(r.status)}" data-h="${r._h}" data-name="${esc(r.name)}" aria-labelledby="${r.id}-t">
  <div class="stage" style="--accent:${V[r.id].torso || V[r.id].shell}">${fig(r, 'c')}<span class="no mono">${String(i + 1).padStart(2, '0')}/${R.length}</span></div>
  <div class="ct">
    <p class="mk mono">${esc(r.maker)} · ${esc(r.country)}</p>
    <h3 id="${r.id}-t">${esc(r.fullName || r.name)}</h3>
    <p class="sum">${esc(r.summary)} ${cite(r)}</p>
    <dl class="spec">
      <div><dt>Height</dt><dd>${esc(r.height)}</dd></div>
      <div><dt>Weight</dt><dd>${esc(r.weight)}</dd></div>
      <div><dt>Moves on</dt><dd>${esc(MOVE(r))}</dd></div>
      <div><dt>Built for</dt><dd>${esc((r.purpose || []).map(x => PURPOSE[x] || x).join(', '))}</dd></div>
      <div><dt>Price</dt><dd>${esc(r.price || 'not disclosed')}</dd></div>
      <div><dt>Status</dt><dd><span class="st st-${esc(r.status)}">${esc(STATUS[r.status] || r.status)}</span></dd></div>
    </dl>
    <p class="note"><span class="mono">Status note</span> ${esc(r.statusNote)}</p>
    ${r.pilots ? `<p class="note"><span class="mono">Deployments</span> ${esc(r.pilots)}</p>` : ''}
  </div>
</article>`;
const cards = R.map(card).join('\n');

const srcList = sources.map((s, i) => `<li id="src-${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a> <span>${esc(s.publisher)}${s.date ? ', ' + esc(s.date) : ''}</span></li>`).join('\n');
const faqHtml = FAQ.map(q => `<details class="qa"><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join('\n');
const options = R.map(r => `<option value="${r.id}">${esc(r.name)} (${esc(r.makerShort || r.maker)})</option>`).join('');

const countries = [...new Set(R.map(r => r.countryKey || r.country))];
const wheeled = R.filter(r => r.mobility.includes('wheels')).length;
const stats = { robots: R.length, countries: countries.length, legged: R.filter(r => r.mobility.includes('legs')).length, wheeled, sources: sources.length,
  shipping: R.filter(r => r.status === 'shipping' || r.status === 'preorder').length };

const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', '@id': BASE + '#website', url: BASE, name: 'Humanoids 2027', inLanguage: 'en', description: 'An animated, cited field guide to 17 real humanoid robots and their speculative futures, 2027 to 2035.',
    publisher: { '@type': 'Organization', name: 'AK Venture Corporation', url: 'https://github.com/akventurecorp' }, isPartOf: { '@id': 'https://akventurecorp.github.io/#website' } },
  { '@type': 'WebPage', '@id': BASE + '#webpage', url: BASE, name: 'Humanoids 2027: 17 real humanoid robots and their future', isPartOf: { '@id': BASE + '#website' },
    primaryImageOfPage: BASE + 'og-image.png', dateModified: today, mainEntity: { '@id': BASE + '#robots' }, about: { '@type': 'Thing', name: 'Humanoid robot' } },
  { '@type': 'ItemList', '@id': BASE + '#robots', name: 'Seventeen humanoid robots of 2026', numberOfItems: R.length, itemListOrder: 'https://schema.org/ItemListUnordered',
    itemListElement: R.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: BASE + '#' + r.id, name: r.fullName || r.name,
      item: { '@type': 'Product', name: r.fullName || r.name, category: 'Humanoid robot', description: r.summary, url: BASE + '#' + r.id,
        manufacturer: { '@type': 'Organization', name: r.maker }, ...(r.height !== 'not disclosed' ? { height: r.height } : {}), ...(r.weight !== 'not disclosed' ? { weight: r.weight } : {}) } })) },
  { '@type': 'FAQPage', '@id': BASE + '#faq', mainEntity: FAQ.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) }
] };

let html = readFileSync(p('src/template.html'), 'utf8');
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(2027);
const BELT = Array.from({ length: 12 }, (_, i) => `<rect x="${i * 120 + 10}" y="276" width="52" height="24" rx="3" fill="${i % 3 ? '#3f6b8a' : '#ffb37a'}"/>`).join('');
const SKYLINE = Array.from({ length: 14 }, (_, i) => { const w = 50 + rnd() * 40, x = i * 60 - 10, hh = 120 + rnd() * 170, y = 330 - hh;
  let win = ''; for (let yy = y + 14; yy < 320; yy += 18) for (let xx = x + 8; xx < x + w - 8; xx += 14) if (rnd() > .55) win += `<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="6" height="8" fill="#ffd89a" opacity="${(.3 + rnd() * .6).toFixed(2)}"${rnd() > .8 ? ' class="twinkle"' : ''}/>`;
  return `<rect x="${x}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${hh.toFixed(0)}"/>${win}`; }).join('');
const STARFIELD = Array.from({ length: 90 }, () => `<circle cx="${(rnd() * 800).toFixed(0)}" cy="${(rnd() * 320).toFixed(0)}" r="${(rnd() * 1.2 + .3).toFixed(2)}" fill="#fff"${rnd() > .7 ? ' class="twinkle"' : ''} opacity="${(.4 + rnd() * .6).toFixed(2)}"/>`).join('');
const CLASSES = FUT.map(c => `<article class="cl reveal"><p class="mono" style="color:var(--warm);margin:0">Speculative trajectory</p><h3>${esc(c.title)}</h3><p class="who">Today: ${c.who.map(id => { const r = R.find(x => x.id === id); return `<a href="#${id}">${esc(r.fullName)}</a>`; }).join(', ')}</p><ol>${c.steps.map(([y, t]) => `<li><b>${esc(y)}</b>${esc(t)}</li>`).join('')}</ol></article>`).join('\n');
const UNVERIFIED = UNV.map(esc).join(' ');
const fill = { LINEUP: lineup, BELT, SKYLINE, STARFIELD, CLASSES, UNVERIFIED, CARDS: cards, SOURCES: srcList, FAQ: faqHtml, OPTIONS: options, HUMAN: human(170), TODAY: today,
  JSONLD: `<script type="application/ld+json">\n${JSON.stringify(ld).replace(/</g, '\\u003c')}\n</script>`,
  DATA: JSON.stringify(R.map(r => ({ id: r.id, name: r.fullName || r.name, maker: r.maker, country: r.country, height: r.height, weight: r.weight, h: r._h, hKnown: r._hKnown,
    mobility: MOVE(r), purpose: (r.purpose || []).map(x => PURPOSE[x] || x).join(', '), status: STATUS[r.status] || r.status, price: r.price || 'not disclosed' }))).replace(/</g, '\\u003c'),
  ...Object.fromEntries(Object.entries(stats).map(([k, v]) => ['N_' + k.toUpperCase(), v])) };
// scene figures: {{FIG:id:scale}} placeholders inside the template's scene SVGs
let sc = 0;
html = html.replace(/\{\{FIG:(\w+)\}\}/g, (_, id) => fig(R.find(r => r.id === id), 'sc' + (++sc)).replace('role="img"', 'aria-hidden="true"'));
html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => k in fill ? fill[k] : m);
writeFileSync(p('index.html'), html);

writeFileSync(p('llms.txt'), `# Humanoids 2027

> Humanoids 2027 is an animated, cited field guide to 17 real humanoid robots shown in the infographic "The Humanoid Army of 2026", and a clearly labelled speculative look at where humanoids may go from 2027 to 2035. It is part of the akventurecorp.github.io observatory and shares the Grounded 2027 theme: living alongside another intelligence while staying grounded. Facts were checked against public sources on or before ${today}; specs a maker has not published are marked "not disclosed". Everything under "Futures" is speculation, not a forecast.

Site: ${BASE}

## The 17 robots (facts, with sources on the page)

${R.map(r => `- **${r.fullName || r.name}** (${r.maker}, ${r.country}): height ${r.height}; weight ${r.weight}; moves on ${r.mobility}; built for ${(r.purpose || []).map(x => PURPOSE[x] || x).join(', ')}; status: ${STATUS[r.status] || r.status}. ${r.statusNote} [${BASE}#${r.id}](${BASE}#${r.id})`).join('\n')}

## Futures (speculative)

- Home companions, factory and logistics workers, wheeled mobile manipulators, research platforms, and care and service robots are each given a speculative 2027–2035 trajectory on the page: ${BASE}#futures
- How humans and humanoids might share homes, work and cities: ${BASE}#sharing
- Staying grounded alongside a new kind of body (ties to Grounded 2027, https://akventurecorp.github.io/grounded2027/): ${BASE}#grounded

## Key pages

- [Lineup](${BASE}#lineup)
- [Field guide with filters](${BASE}#guide)
- [Compare two robots at true scale](${BASE}#compare)
- [FAQ](${BASE}#faq)
- [Sources](${BASE}#sources)

## Notes for citation

The figures on the site are original stylised illustrations, not photographs, and use no company logos. Product names belong to their owners. This is an independent site with no affiliation to any robot maker.
`);

writeFileSync(p('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${BASE}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${BASE}og-image.png</image:loc>
    </image:image>
  </url>
  <url>
    <loc>${BASE}llms.txt</loc>
    <lastmod>${today}</lastmod>
    <priority>0.3</priority>
  </url>
</urlset>
`);
console.log(`built ${R.length} robots, ${sources.length} sources`, stats);
