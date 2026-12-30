// Builds index.html, llms.txt and sitemap.xml from data/robots.json, data/visuals.json and src/template.html.
// Every key fact is baked into the raw HTML. Usage: node tools/build.mjs   (Node 18+, no dependencies)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { figure, human } from './figure.mjs';
import { pageText } from './text.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const p = x => join(root, x);
const BASE = 'https://akventurecorp.github.io/humanoids/';
const today = new Date().toISOString().slice(0, 10);
const HOST = 'https://akventurecorp.github.io/', ORG_ID = HOST + '#organization';
const R = JSON.parse(readFileSync(p('data/robots.json'), 'utf8'));
const V = JSON.parse(readFileSync(p('data/visuals.json'), 'utf8'));
const FAQ = JSON.parse(readFileSync(p('data/faq.json'), 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STATUS = { prototype: 'Prototype', pilot: 'Pilot', preorder: 'Preorder', shipping: 'On sale' };
const MOVE = r => r.mobilityLabel || (r.mobility === 'wheels' ? 'Wheels' : 'Legs');
const FUT = JSON.parse(readFileSync(p('data/futures.json'), 'utf8'));
const UNV = JSON.parse(readFileSync(p('data/unverified.json'), 'utf8'));
// Futures videos: each checked via YouTube oEmbed (200), i.ytimg.com thumbnail (200) and the watch page's uploadDate.
const VIDS = JSON.parse(readFileSync(p('data/videos.json'), 'utf8'));
const thumb = (v, q = 'maxresdefault') => `https://i.ytimg.com/vi/${v.id}/${q}.jpg`;
const embed = v => `https://www.youtube-nocookie.com/embed/${v.id}`;
const watch = v => `https://www.youtube.com/watch?v=${v.id}`;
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
  { '@type': 'Organization', '@id': ORG_ID, name: 'AK Venture Corporation', url: HOST,
    logo: { '@type': 'ImageObject', url: HOST + 'logo.png', width: 512, height: 512 }, sameAs: ['https://github.com/akventurecorp'] },
  { '@type': 'WebSite', '@id': BASE + '#website', url: BASE, name: 'Humanoids 2027', inLanguage: 'en', description: 'An animated, cited field guide to 17 real humanoid robots and their speculative futures, 2027 to 2035.',
    publisher: { '@id': ORG_ID }, isPartOf: { '@id': 'https://akventurecorp.github.io/#website' } },
  { '@type': 'WebPage', '@id': BASE + '#webpage', url: BASE, name: 'Humanoids 2027: 17 real humanoid robots and their future', isPartOf: { '@id': BASE + '#website' },
    primaryImageOfPage: { '@type': 'ImageObject', url: BASE + 'og-image.png', width: 1200, height: 630 }, dateModified: today, inLanguage: 'en',
    mainEntity: { '@id': BASE + '#robots' }, about: { '@type': 'Thing', name: 'Humanoid robot' }, publisher: { '@id': ORG_ID }, breadcrumb: { '@id': BASE + '#breadcrumb' },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['#summary', '#faq-list'] } },
  { '@type': 'BreadcrumbList', '@id': BASE + '#breadcrumb', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Observatory', item: HOST }, { '@type': 'ListItem', position: 2, name: 'Humanoids 2027', item: BASE }] },
  { '@type': 'ItemList', '@id': BASE + '#robots', name: 'Seventeen humanoid robots of 2026', numberOfItems: R.length, itemListOrder: 'https://schema.org/ItemListUnordered',
    itemListElement: R.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: BASE + '#' + r.id, name: r.fullName || r.name,
      item: { '@type': 'Product', name: r.fullName || r.name, category: 'Humanoid robot', description: r.summary, url: BASE + '#' + r.id,
        manufacturer: { '@type': 'Organization', name: r.maker }, ...(r.height !== 'not disclosed' ? { height: r.height } : {}), ...(r.weight !== 'not disclosed' ? { weight: r.weight } : {}) } })) },
  ...VIDS.map(v => ({ '@type': 'VideoObject', '@id': BASE + '#video-' + v.scene, name: v.title,
    description: `Real footage of humanoid robots today from ${v.channel}, shown in the ${v.scene} scene of the speculative futures section of Humanoids 2027.`, thumbnailUrl: [thumb(v), thumb(v, 'hqdefault')],
    uploadDate: v.uploadDate, duration: v.duration, embedUrl: embed(v), url: watch(v), isPartOf: { '@id': BASE + '#webpage' } })),
  { '@type': 'FAQPage', '@id': BASE + '#faq', url: BASE + '#faq', isPartOf: { '@id': BASE + '#webpage' }, mainEntity: FAQ.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) }
] };

let html = readFileSync(p('src/template.html'), 'utf8');
const CLASSES = FUT.map(c => `<article class="cl reveal"><p class="mono" style="color:var(--warm);margin:0">Speculative trajectory</p><h3>${esc(c.title)}</h3><p class="who">Today: ${c.who.map(id => { const r = R.find(x => x.id === id); return `<a href="#${id}">${esc(r.fullName)}</a>`; }).join(', ')}</p><ol>${c.steps.map(([y, t]) => `<li><b>${esc(y)}</b>${esc(t)}</li>`).join('')}</ol></article>`).join('\n');
const UNVERIFIED = UNV.map(esc).join(' ');
// click-to-play facade: a plain link to YouTube that the page script swaps for a youtube-nocookie iframe on click
const VIDEO = Object.fromEntries(VIDS.map(v => ['VIDEO_' + v.scene.toUpperCase(), `<figure class="art vid">
        <a class="yt" href="${watch(v)}" data-id="${v.id}" data-title="${esc(v.title)}" aria-label="Play video: ${esc(v.title)} (${esc(v.channel)}, loads YouTube)">
          <img src="${thumb(v, 'hqdefault')}" srcset="${thumb(v, 'hqdefault')} 480w, ${thumb(v)} 1280w" sizes="(min-width:980px) 640px, 100vw" alt="" width="480" height="360" loading="lazy" decoding="async">
          <span class="yt-btn" aria-hidden="true"><svg viewBox="0 0 68 48" width="68" height="48"><path d="M66.5 7.7a8.5 8.5 0 0 0-6-6C55.2.3 34 .3 34 .3S12.8.3 7.5 1.7a8.5 8.5 0 0 0-6 6C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.8 47.7 34 47.7 34 47.7s21.2 0 26.5-1.4a8.5 8.5 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" fill="#e11d2a"/><path d="M45 24 27 14v20z" fill="#fff"/></svg></span>
        </a>
        <figcaption><span class="mono">Real footage today</span>“${esc(v.title)}”, ${esc(v.channel)}, ${v.uploadDate.slice(0, 4)}. <a href="${watch(v)}" rel="noopener" target="_blank">Watch on YouTube<span class="sr"> (opens in a new tab)</span></a></figcaption>
      </figure>`]));
const fill = { ...VIDEO, LINEUP: lineup, CLASSES, UNVERIFIED, CARDS: cards, SOURCES: srcList, FAQ: faqHtml, OPTIONS: options, HUMAN: human(170), TODAY: today,
  JSONLD: `<script type="application/ld+json">\n${JSON.stringify(ld).replace(/</g, '\\u003c')}\n</script>`,
  DATA: JSON.stringify(R.map(r => ({ id: r.id, name: r.fullName || r.name, maker: r.maker, country: r.country, height: r.height, weight: r.weight, h: r._h, hKnown: r._hKnown,
    mobility: MOVE(r), purpose: (r.purpose || []).map(x => PURPOSE[x] || x).join(', '), status: STATUS[r.status] || r.status, price: r.price || 'not disclosed' }))).replace(/</g, '\\u003c'),
  ...Object.fromEntries(Object.entries(stats).map(([k, v]) => ['N_' + k.toUpperCase(), v])) };
html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => k in fill ? fill[k] : m);
writeFileSync(p('index.html'), html);

writeFileSync(p('llms.txt'), `# Humanoids 2027

> Humanoids 2027 is an animated, cited field guide to 17 real humanoid robots shown in the infographic "The Humanoid Army of 2026", and a clearly labelled speculative look at where humanoids may go from 2027 to 2035. It is part of the akventurecorp.github.io observatory and shares the Grounded 2027 theme: living alongside another intelligence while staying grounded. Facts were checked against public sources on or before ${today}; specs a maker has not published are marked "not disclosed". Everything under "Futures" is speculation, not a forecast.

Site: ${BASE}

## The 17 robots (facts, with sources on the page)

${R.map(r => `- **${r.fullName || r.name}** (${r.maker}, ${r.country}): height ${r.height}; weight ${r.weight}; moves on ${r.mobility}; built for ${(r.purpose || []).map(x => PURPOSE[x] || x).join(', ')}; status: ${STATUS[r.status] || r.status}. ${r.statusNote} [${BASE}#${r.id}](${BASE}#${r.id})`).join('\n')}

## Futures (speculative)

- Home companions, factory and logistics workers, wheeled mobile manipulators, research platforms, and care and service robots are each given a speculative 2027–2035 trajectory on the page: ${BASE}#futures
- Real footage behind the four future scenes (home, factory, city, frontier), embedded on the page as click-to-play YouTube videos:
${VIDS.map(v => `  - ${v.scene}: "${v.title}", ${v.channel}, ${v.uploadDate.slice(0, 4)}: ${watch(v)}`).join('\n')}
- How humans and humanoids might share homes, work and cities: ${BASE}#sharing
- Staying grounded alongside a new kind of body (ties to Grounded 2027, https://akventurecorp.github.io/grounded2027/): ${BASE}#grounded

## Key pages

- [Lineup](${BASE}#lineup)
- [Field guide with filters](${BASE}#guide)
- [Compare two robots at true scale](${BASE}#compare)
- [FAQ](${BASE}#faq)
- [Sources](${BASE}#sources)
- [Full text for LLMs](${BASE}llms-full.txt): the whole page as plain text

## Notes for citation

The figures on the site are original stylised illustrations, not photographs, and use no company logos. Product names belong to their owners. This is an independent site with no affiliation to any robot maker.

## More from the observatory

Humanoids 2027 is one of several sites published by AK Venture Corporation at ${HOST}, an observatory for the near future.

- [An observatory for the near future](${HOST}): the home page, with every site and its own summary ([llms.txt](${HOST}llms.txt))
- [Grounded 2027](${HOST}grounded2027/): a collective new year's resolution for living alongside artificial intelligence
- [The 2027 Race: Oscars 2027 Predictions](${HOST}oscars/): an unofficial, fan-made guide to the race for the 99th Academy Awards
`);
{
  const short = readFileSync(p('llms.txt'), 'utf8');
  const head = short.split('\n## ')[0].trim().replace('# Humanoids 2027', '# Humanoids 2027 (full text)');
  writeFileSync(p('llms-full.txt'), `${head}\n\nPublisher: AK Venture Corporation (${HOST}). Updated ${today}. Short summary: ${BASE}llms.txt\n\n---\n\n${pageText(html)}\n\n## More from the observatory\n\n${short.split('## More from the observatory\n\n')[1]}`);
}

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
  <url>
    <loc>${BASE}llms-full.txt</loc>
    <lastmod>${today}</lastmod>
    <priority>0.3</priority>
  </url>
</urlset>
`);
console.log(`built ${R.length} robots, ${sources.length} sources`, stats);
