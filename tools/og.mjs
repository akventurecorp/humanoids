// Renders og.html (1200x630) for the social card; screenshot it with tools outside the repo.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { figure } from './figure.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const R = JSON.parse(readFileSync(join(root, 'data/robots.json'), 'utf8'));
const V = JSON.parse(readFileSync(join(root, 'data/visuals.json'), 'utf8'));
const figs = R.map(r => `<div class="f">${figure({ ...V[r.id], h: r.drawH || V[r.id].h, alt: '' }, r.id + 'og')}</div>`).join('');
const out = process.argv[2] || join(root, 'og.html');
writeFileSync(out, `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/fraunces@5/full.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/jetbrains-mono@5/index.css">
<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#efe6d8;color:#1d1714}
.k{position:absolute;top:44px;left:0;right:0;text-align:center;font:500 15px "JetBrains Mono Variable",monospace;letter-spacing:.3em;color:#5b5048}
h1{position:absolute;top:66px;left:0;right:0;margin:0;text-align:center;font:700 112px/1 "Fraunces Variable",Georgia,serif;letter-spacing:-.02em}
h1 span{color:#7d1528;font-weight:800}
.rule{position:absolute;top:196px;left:200px;right:200px;height:3px;background:#7d1528}
.row{position:absolute;left:20px;right:20px;bottom:46px;display:flex;justify-content:center;align-items:flex-end}
.f{width:66px;display:flex;justify-content:center}.f svg{height:330px;width:181px;flex:0 0 auto;overflow:visible}
.g{position:absolute;left:0;right:0;bottom:45px;height:2px;background:rgba(29,23,20,.25)}
.b{position:absolute;bottom:14px;left:0;right:0;text-align:center;font:400 14px "JetBrains Mono Variable",monospace;letter-spacing:.2em;color:#5b5048}
</style><div class="k">A FIELD GUIDE TO 17 REAL ROBOTS · AND THEIR FUTURE</div><h1>HUMANOIDS <span>2027</span></h1><div class="rule"></div>
<div class="g"></div><div class="row">${figs}</div><div class="b">AKVENTURECORP.GITHUB.IO/HUMANOIDS2027</div>`);
console.log('wrote', out);
