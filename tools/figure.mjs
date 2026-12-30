// Original, stylised humanoid figures drawn from simple parameters (no logos, no traced photos).
// 1 SVG user unit = 1 cm. Every figure lives in the same 0 0 W 200 box, so figures placed side by side
// at the same pixel size stand at their true relative heights.
export const BOX_W = 110, BOX_H = 200, GROUND = 197;

const f = n => +n.toFixed(2);
const cap = (x1, y1, x2, y2, w, fill, extra = '') => {
  // a rounded limb segment from (x1,y1) to (x2,y2)
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI - 90;
  return `<rect x="${f(x1 - w / 2)}" y="${f(y1)}" width="${f(w)}" height="${f(len)}" rx="${f(w / 2)}" fill="${fill}" transform="rotate(${f(ang)} ${f(x1)} ${f(y1)})"${extra}/>`;
};
const circ = (x, y, r, fill, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"${extra}/>`;
const org = (x, y) => `style="transform-origin:${f(x)}px ${f(y)}px"`;

/**
 * v: visual parameters
 *  h: drawn height in cm, build: width multiplier (1 = average), shell, shell2 (secondary), joint, accent,
 *  face (visor colour), eye (colour), eyes: none|dots|ring|bar|screen, head: oval|round|helmet|box|visor|disc,
 *  legs: human|digit|wheel-legs|column, soft: true for textile suits (fewer seams), knit: true for knit texture
 */
export function figure(v, id) {
  const h = v.h, b = v.build || 1, cx = BOX_W / 2, G = GROUND;
  const top = G - h;
  const headH = h * (v.headScale || .118), headW = headH * (v.headWide || .78);
  const neckY = top + headH, shY = top + h * .175, hipY = top + h * .5;
  const shW = h * .125 * b, hipW = h * .085 * b, limb = h * .052 * b, arm = h * .044 * b;
  const S = v.shell, S2 = v.shell2 || v.shell, J = v.joint || '#2a2a2e', A = v.accent || S2;
  const uid = id.replace(/[^a-z0-9]/gi, '');
  const defs = [];
  const shade = `url(#sh-${uid})`;
  defs.push(`<linearGradient id="sh-${uid}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>`);
  if (v.knit) defs.push(`<pattern id="kn-${uid}" width="2.2" height="2.2" patternUnits="userSpaceOnUse"><path d="M0 1.1h2.2" stroke="#000" stroke-opacity=".07" stroke-width=".6"/></pattern>`);
  const tex = v.knit ? `url(#kn-${uid})` : null;

  // ---------- legs ----------
  const legs = [];
  const thighL = h * .25, shinL = h * .23;
  for (const side of [-1, 1]) {
    const hx = cx + side * hipW * .55, kneeY = hipY + thighL, ankY = G - h * .025;
    let g = '';
    if (v.legs === 'digit') {
      // backward-bending legs: knee pushed back, shin angled forward
      const kx = hx - side * 0 - 6, ky = hipY + thighL * .92;
      g += cap(hx, hipY, kx, ky, limb * 1.05, S2) + circ(kx, ky, limb * .55, J);
      g += `<g class="shin" ${org(kx, ky)}>` + cap(kx, ky, hx + 2, ankY - 1, limb * .62, J) + `<path d="M${f(hx - 3)} ${f(G)}h${f(limb * 1.9)}l-1.6 -2.4h${f(-limb * 1.4)}z" fill="${J}"/></g>`;
    } else if (v.legs === 'wheel-legs') {
      const ky = kneeY;
      g += cap(hx, hipY, hx, ky, limb * 1.15, S) + circ(hx, ky, limb * .6, J);
      g += `<g class="shin" ${org(hx, ky)}>` + cap(hx, ky, hx, ankY - 6, limb * .95, S2) + `<g class="wheel" ${org(hx + side * 3, G - 5.2)}>${circ(hx + side * 3, G - 5.2, 5.2, '#232326')}${circ(hx + side * 3, G - 5.2, 2.2, '#77787d')}<rect x="${f(hx + side * 3 - .5)}" y="${f(G - 10)}" width="1" height="9.6" fill="#5b5c61"/></g></g>`;
    } else if (v.legs === 'column') {
      if (side === 1) continue;
      continue;
    } else {
      g += cap(hx, hipY, hx, kneeY, limb * 1.12, S) + (v.thighPlate ? cap(hx, hipY + 4, hx, kneeY - 6, limb * .7, A) : '') + circ(hx, kneeY, limb * .58, J);
      g += `<g class="shin" ${org(hx, kneeY)}>` + cap(hx, kneeY, hx, ankY, limb * .9, v.shinColor || S2) + (v.knit ? cap(hx, kneeY, hx, ankY, limb * .9, tex) : '') +
        `<path d="M${f(hx - limb * .55)} ${f(ankY - 1)}h${f(limb * 1.1)}l${f(side * 0 + 3.2)} ${f(G - ankY + 1)}h${f(-limb * 1.1 - 4.4)}z" fill="${v.foot || J}"/></g>`;
    }
    legs.push(`<g class="leg ${side < 0 ? 'l' : 'r'}" ${org(hx, hipY)}>${g}</g>`);
  }
  let base = '';
  if (v.legs === 'column') {
    // torso on a lift column over a wheeled base
    const bw = h * .2, bh = h * .22, by = G - bh;
    base = `<g class="base">${cap(cx, hipY - 2, cx, by + 2, h * .085, S2)}` +
      `<rect x="${f(cx - bw / 2)}" y="${f(by)}" width="${f(bw)}" height="${f(bh - 6)}" rx="4" fill="${S}"/><rect x="${f(cx - bw / 2)}" y="${f(by)}" width="${f(bw)}" height="${f(bh - 6)}" rx="4" fill="${shade}"/>` +
      `<rect x="${f(cx - bw / 2 + 3)}" y="${f(by + bh * .25)}" width="${f(bw - 6)}" height="1" fill="${J}" opacity=".4"/>` +
      [-1, 1].map(s => `<g class="wheel" ${org(cx + s * bw * .38, G - 5.5)}>${circ(cx + s * bw * .38, G - 5.5, 5.5, '#202023')}${circ(cx + s * bw * .38, G - 5.5, 2, '#77787d')}<rect x="${f(cx + s * bw * .38 - .5)}" y="${f(G - 10.6)}" width="1" height="10.2" fill="#5b5c61"/></g>`).join('') + `</g>`;
  }

  // ---------- torso ----------
  const tw = shW, tY = shY - h * .01, cB = tY + h * .19, wY = hipY - h * .045;
  const chestPath = `M${f(cx - tw)} ${f(tY + 3)}Q${f(cx - tw)} ${f(tY)} ${f(cx - tw + 4)} ${f(tY)}H${f(cx + tw - 4)}Q${f(cx + tw)} ${f(tY)} ${f(cx + tw)} ${f(tY + 3)}L${f(cx + tw * .78)} ${f(cB - 3)}Q${f(cx)} ${f(cB + 2)} ${f(cx - tw * .78)} ${f(cB - 3)}Z`;
  // abdomen column
  let torso = `<rect x="${f(cx - tw * .45)}" y="${f(cB - 6)}" width="${f(tw * .9)}" height="${f(wY - cB + 8)}" rx="${f(tw * .3)}" fill="${v.abdomen || (v.soft ? S : J)}"/>`;
  if (!v.soft) torso += [0, 1, 2].map(i => `<rect x="${f(cx - tw * .38)}" y="${f(cB + i * (wY - cB) / 3)}" width="${f(tw * .76)}" height=".8" fill="#000" opacity=".25"/>`).join('');
  if (tex) torso += `<rect x="${f(cx - tw * .45)}" y="${f(cB - 6)}" width="${f(tw * .9)}" height="${f(wY - cB + 8)}" rx="${f(tw * .3)}" fill="${tex}"/>`;
  // pelvis
  torso += `<path d="M${f(cx - hipW * 1.15)} ${f(wY)}H${f(cx + hipW * 1.15)}L${f(cx + hipW * 1.0)} ${f(hipY + 2)}Q${f(cx)} ${f(hipY + 8)} ${f(cx - hipW * 1.0)} ${f(hipY + 2)}Z" fill="${v.pelvis || (v.soft ? S2 : J)}"/>`;
  torso += `<path d="${chestPath}" fill="${v.torso || S}"/>`;
  if (tex) torso += `<path d="${chestPath}" fill="${tex}"/>`;
  torso += `<path d="${chestPath}" fill="${shade}"/>`;
  if (v.chest) torso += `<path d="M${f(cx - tw * .66)} ${f(tY + 4)}H${f(cx + tw * .66)}L${f(cx + tw * .5)} ${f(tY + h * .12)}Q${f(cx)} ${f(tY + h * .15)} ${f(cx - tw * .5)} ${f(tY + h * .12)}Z" fill="${v.chest}"/>`;
  if (v.stripe) torso += `<rect x="${f(cx - .8)}" y="${f(tY + 4)}" width="1.6" height="${f(h * .16)}" rx=".8" fill="${v.stripe}" opacity=".7"/>`;
  if (v.abs) torso += `<rect x="${f(cx - tw * .5)}" y="${f(cB - 4)}" width="${f(tw)}" height="${f(h * .04)}" rx="2" fill="${v.abs}"/>`;
  if (v.light) torso += `<circle class="core" cx="${f(cx)}" cy="${f(tY + h * .07)}" r="${f(h * .012)}" fill="${v.eye}"/>`;

  // ---------- arms ----------
  const upL = h * .18, foreL = h * .16;
  const arms = [];
  for (const side of [-1, 1]) {
    const sx = cx + side * (tw + arm * .2), sy = tY + arm * .55, ex = sx + side * 1.6, ey = sy + upL, wx = ex + side * .6, wy = ey + foreL;
    const hand = v.claw ? `<path d="M${f(wx - 2)} ${f(wy - 1)}h4l-.6 ${f(h * .045)}h-2.8z" fill="${J}"/>`
      : `<rect x="${f(wx - arm * .55)}" y="${f(wy - 1.5)}" width="${f(arm * 1.1)}" height="${f(h * .065)}" rx="${f(arm * .5)}" fill="${v.hand || J}"/>`;
    arms.push(`<g class="arm ${side < 0 ? 'l' : 'r'}" ${org(sx, sy)}>` +
      circ(sx, sy, arm * .8, v.shoulder || S) + cap(sx, sy, ex, ey, arm, S) + (tex ? cap(sx, sy, ex, ey, arm, tex) : '') + circ(ex, ey, arm * .55, J) +
      `<g class="fore" ${org(ex, ey)}>` + cap(ex, ey, wx, wy, arm * .85, v.foreColor || S2) + (tex ? cap(ex, ey, wx, wy, arm * .85, tex) : '') + hand + `</g></g>`);
  }

  // ---------- head ----------
  const hy = top, hcx = cx, E = v.eye || '#7fe3ff', F = v.face || '#0c0c10';
  let head = cap(cx, neckY - 2, cx, tY + 1, h * .035, J);
  const eyesY = hy + headH * .48;
  const glint = `<ellipse cx="${f(hcx - headW * .22)}" cy="${f(hy + headH * .28)}" rx="${f(headW * .12)}" ry="${f(headH * .1)}" fill="#fff" opacity=".28"/>`;
  switch (v.head) {
    case 'helmet': // shell helmet with a dark face window
      head += `<rect x="${f(hcx - headW / 2)}" y="${f(hy)}" width="${f(headW)}" height="${f(headH)}" rx="${f(headW * .42)}" fill="${S}"/><rect x="${f(hcx - headW / 2)}" y="${f(hy)}" width="${f(headW)}" height="${f(headH)}" rx="${f(headW * .42)}" fill="${shade}"/>` +
        `<rect x="${f(hcx - headW * .36)}" y="${f(hy + headH * .3)}" width="${f(headW * .72)}" height="${f(headH * .42)}" rx="${f(headW * .2)}" fill="${F}"/>`; break;
    case 'box': // wide head with an LED eye panel
      head += `<rect x="${f(hcx - headW * .75)}" y="${f(hy + headH * .18)}" width="${f(headW * 1.5)}" height="${f(headH * .72)}" rx="3" fill="${S2}"/>` +
        `<rect x="${f(hcx - headW * .62)}" y="${f(hy + headH * .3)}" width="${f(headW * 1.24)}" height="${f(headH * .46)}" rx="2.2" fill="${F}"/>`; break;
    case 'visor':
      head += `<rect x="${f(hcx - headW * .62)}" y="${f(hy + headH * .05)}" width="${f(headW * 1.24)}" height="${f(headH * .85)}" rx="${f(headW * .3)}" fill="${S}"/>` +
        `<rect x="${f(hcx - headW * .5)}" y="${f(hy + headH * .28)}" width="${f(headW)}" height="${f(headH * .34)}" rx="${f(headH * .17)}" fill="${F}"/>`; break;
    case 'disc':
      head += `<ellipse cx="${f(hcx)}" cy="${f(hy + headH * .5)}" rx="${f(headW * .62)}" ry="${f(headH * .5)}" fill="${S}"/><ellipse cx="${f(hcx)}" cy="${f(hy + headH * .5)}" rx="${f(headW * .62)}" ry="${f(headH * .5)}" fill="${shade}"/>` +
        `<ellipse cx="${f(hcx)}" cy="${f(hy + headH * .52)}" rx="${f(headW * .46)}" ry="${f(headH * .36)}" fill="${F}"/>`; break;
    default: // glossy oval
      head += `<ellipse cx="${f(hcx)}" cy="${f(hy + headH * .5)}" rx="${f(headW / 2)}" ry="${f(headH / 2)}" fill="${F}"/>` + glint;
  }
  const eyeR = Math.max(.9, headW * .075);
  let eyes = '';
  switch (v.eyes) {
    case 'dots': eyes = [-1, 1].map(s => circ(hcx + s * headW * .2, eyesY, eyeR, E)).join(''); break;
    case 'screen': eyes = [-1, 1].map(s => `<rect x="${f(hcx + s * headW * .3 - 1.6)}" y="${f(eyesY - 1.4)}" width="3.2" height="2.8" rx="1.2" fill="${E}"/>`).join(''); break;
    case 'ring': eyes = `<circle cx="${f(hcx)}" cy="${f(hy + headH * .52)}" r="${f(headW * .3)}" fill="none" stroke="${E}" stroke-width="1"/>`; break;
    case 'bar': eyes = `<rect x="${f(hcx - headW * .3)}" y="${f(eyesY - .7)}" width="${f(headW * .6)}" height="1.4" rx=".7" fill="${E}"/>`; break;
    default: eyes = '';
  }
  head += `<g class="eyes">${eyes}</g>`;
  if (v.ears) head += [-1, 1].map(s => `<rect x="${f(hcx + s * headW * .5 - (s < 0 ? 2 : 0))}" y="${f(hy + headH * .38)}" width="2" height="${f(headH * .3)}" rx="1" fill="${J}"/>`).join('');

  const shadow = `<ellipse class="shadow" cx="${cx}" cy="${G + 1.2}" rx="${f(h * .14 + (v.legs === 'column' ? 6 : 0))}" ry="1.6" fill="#000" opacity=".16"/>`;
  return `<svg class="fig m-${v.legs || 'human'}" viewBox="0 0 ${BOX_W} ${BOX_H}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${v.alt}" focusable="false">` +
    `<defs>${defs.join('')}</defs>${shadow}<g class="body" ${org(cx, G)}>` +
    `${base}${legs.join('')}<g class="arm-back">${arms[0]}</g><g class="torso">${torso}</g>${arms[1]}` +
    `<g class="head" ${org(cx, neckY + 2)}>${head}</g></g></svg>`;
}

// A neutral human outline for scale (170 cm)
export function human(h = 170) {
  const cx = BOX_W / 2, G = GROUND, top = G - h, hr = h * .062;
  return `<svg class="fig human" viewBox="0 0 ${BOX_W} ${BOX_H}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="A ${h} cm human outline for scale" focusable="false">` +
    `<g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 2">` +
    `<circle cx="${cx}" cy="${f(top + hr)}" r="${f(hr)}"/>` +
    `<path d="M${cx - 15} ${f(top + h * .2)}Q${cx} ${f(top + h * .17)} ${cx + 15} ${f(top + h * .2)}L${cx + 12} ${f(top + h * .5)}H${cx - 12}Z"/>` +
    `<path d="M${cx - 15} ${f(top + h * .2)}L${cx - 19} ${f(top + h * .52)}M${cx + 15} ${f(top + h * .2)}L${cx + 19} ${f(top + h * .52)}"/>` +
    `<path d="M${cx - 7} ${f(top + h * .5)}L${cx - 8} ${G}M${cx + 7} ${f(top + h * .5)}L${cx + 8} ${G}"/></g></svg>`;
}
