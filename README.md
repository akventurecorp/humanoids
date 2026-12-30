# Humanoids 2027

A field guide to 17 real humanoid robots, and a clearly labelled, speculative look at where they might go next.

**Live site:** https://akventurecorp.github.io/humanoids/

A companion to [Grounded 2027](https://akventurecorp.github.io/grounded2027/). It is part of the [AKV observatory](https://akventurecorp.github.io/).

## What's inside

- **The lineup**: 17 original, stylised SVG figures drawn to scale (1 unit = 1 cm). They wake up in sequence, look around, walk on hover and wave on tap.
- **Field guide**: one card per robot, covering maker, country, height, weight, what it moves on, what it is built for, price and status. Every fact cites a numbered source. A spec the maker has not published says "not disclosed".
- **Compare**: put any two robots side by side, to scale, next to a 170 cm person.
- **Dusk**: the page turns from paper to night. Everything after this point is speculative.
- **Futures, 2027 to 2035**: four scenes (home, factory, city, frontier). Each one pairs a real YouTube video of humanoids today (listed in `data/videos.json`) with a "signal today" line and labelled speculation. Videos use a click-to-play facade: the page shows only an `i.ytimg.com` thumbnail until you press play, then loads the player from `youtube-nocookie.com`. Each video also has a plain link to YouTube.
- **Trajectories and living together**: speculative paths by type of robot, plus ideas for sharing homes, work and cities.
- **Grounded 2027**: the five resolutions, read for a world of robots.
- **FAQ and sources**.

The figures are original, stylised drawings. They are not photos, company logos or official product renders.

## Tech

This is a static site with no runtime dependencies. The page content lives in `data/*.json`, and `tools/build.mjs` bakes it into `index.html`, including the figures, the JSON-LD, `llms.txt`, `llms-full.txt` (the page as plain text, via `tools/text.mjs`) and `sitemap.xml`:

```sh
node tools/build.mjs
```

`tools/figure.mjs` is the parametric figure generator. `tools/og.mjs` writes the HTML used for the 1200×630 `og-image.png`.

The page is responsive and accessible. It respects `prefers-reduced-motion`, and its key text is in plain HTML.

Search and answer engines: canonical, Open Graph and Twitter tags, JSON-LD (the shared publisher `Organization` `https://akventurecorp.github.io/#organization`, `WebSite`, `WebPage` with `speakable`, `BreadcrumbList`, `ItemList` of `Product`, `VideoObject`, `FAQPage`), `robots.txt`, `sitemap.xml`, `llms.txt` and `llms-full.txt`. The footer links the other sites under "More from the observatory".

Specs change quickly. The facts were checked against public sources as of December 2026; see the Sources section on the site.
