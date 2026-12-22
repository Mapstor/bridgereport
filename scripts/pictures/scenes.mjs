// Pictures without a word in them, 1600 x 900: what Google shows as a small square beside a result and
// what a shared link shows. The subject stands in the middle 900 x 900, so that the square crop holds it.
// Look D's colours: ink, pencil red for the sun, light sky, blue water. The proportions come from the
// bridge's own figures, drawn higher than in life so that they read at thumbnail size.
export const W = 1600, H = 900;
const INK = '#17212b', INK2 = '#44566a', RED = '#c62828', SKY = '#dcE9f1', FAR = '#b7cdd9', NEAR = '#8eaebe', WATER = '#2b6780', WAVE = '#78abc0', WHITE = '#ffffff';
const r = (v) => Math.round(v * 10) / 10;
export const seedOf = (t) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const wrap = (body, sky = SKY) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${sky}"/>${body}</svg>`;
const sun = (x, y, R = 150, fill = RED) => `<circle cx="${x}" cy="${y}" r="${R}" fill="${fill}"/>`;
const poly = (pts, fill, extra = '') => `<path d="M${pts.map(([x, y]) => `${r(x)},${r(y)}`).join('L')}Z" fill="${fill}" ${extra}/>`;
const line = (d, w, stroke = INK, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;

function ridge(rand, base, height, fill, steps = 40) {
  const a = [rand() * 6, rand() * 6, rand() * 6];
  let d = `M0,${base}`;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * W;
    d += `L${r(x)},${r(base - height * (0.45 + 0.3 * Math.sin(x / 210 + a[0]) + 0.17 * Math.sin(x / 90 + a[1]) + 0.08 * Math.sin(x / 41 + a[2])))}`;
  }
  return `<path d="${d}L${W},${base}Z" fill="${fill}"/>`;
}
function skyline(rand, base, top, fill) {
  let d = '', x = -20;
  while (x < W) {
    const w = 34 + rand() * 62, edge = Math.abs(x + w / 2 - 800) / 800;
    const h = (0.25 + 0.75 * rand()) * top * (0.45 + 0.55 * edge);
    d += `M${r(x)},${base}V${r(base - h)}h${r(w)}V${base}Z`;
    if (rand() > 0.8) d += `M${r(x + w / 2 - 2)},${r(base - h)}v${r(-24 - rand() * 26)}h4V${r(base - h)}Z`;
    x += w + (rand() > 0.6 ? rand() * 16 : 0);
  }
  return `<path d="${d}" fill="${fill}"/>`;
}
function sea(rand, y, fill = WATER, wave = WAVE) {
  let d = '';
  for (let yy = y + 18, gap = 18; yy < H; yy += gap, gap *= 1.16) for (let x = rand() * -160; x < W; x += 110 + rand() * 190) { const l = (24 + rand() * 46) * (gap / 22); d += `M${r(x)},${r(yy)}h${r(l)}`; }
  return `<rect y="${y}" width="${W}" height="${H - y}" fill="${fill}"/>${line(d, 5, wave, 'stroke-linecap="round" opacity="0.75"')}`;
}
const boat = (x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})" fill="${INK}"><path d="M-60,0h130l-16,22h-98zM-44,-4v-20h62v20zM30,-4v-34h22v34z"/><path d="M36,-38v-14h8v14z" fill="${RED}"/></g>`;
const sail = (x, y, k = 1, fill = WHITE) => `<g transform="translate(${x},${y}) scale(${k})"><path d="M-34,0h76l-14,18h-48z" fill="${INK}"/><path d="M0,-6V-96L46,-10zM-6,-6V-78L-34,-10z" fill="${fill}"/></g>`;
function back(rand, land, y, sky2 = FAR, near = NEAR) {
  if (land === 'desert') return ridge(rand, y, 230, '#d3a58f') + ridge(rand, y, 110, '#b9765c');
  if (land === 'city') return skyline(rand, y, 250, sky2) + skyline(rand, y, 150, near);
  if (land === 'sea') return '';
  return ridge(rand, y, land === 'low' ? 70 : 230, sky2) + ridge(rand, y, land === 'low' ? 30 : 110, near);
}

/** b: { slug, span, tower, under }, look: { land, paint, cable, stone, sunFill } */
export function suspension(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, paint = look.paint ?? INK, dim = look.dim ?? (look.paint ? look.dimPaint : INK2);
  const ratio = b.tower && b.span ? b.tower / b.span : 0.2;
  const T = clamp(640 * ratio * 2.6, 330, 470), top = y0 - T;
  const share = b.under && b.tower ? b.under / b.tower : 0.34;
  const road = y0 - T * clamp(share, 0.24, 0.42), S = 620, xl = 800 - S / 2, xr = 800 + S / 2, reach = 470;
  const stone = look.stone, tw = stone ? (look.arches === 2 ? 104 : 78) : 26, mast = look.mast ?? paint;
  const cable = (x0, dy) => `M${xl - reach + x0},${road + dy}Q${xl - reach * 0.36 + x0},${r(road - (road - top) * 0.2 + dy)} ${xl + x0},${r(top + dy)}Q${800 + x0},${r(2 * (road - 16) - top + dy)} ${xr + x0},${r(top + dy)}Q${xr + reach * 0.36 + x0},${r(road - (road - top) * 0.2 + dy)} ${xr + reach + x0},${road + dy}`;
  const hang = (x0, dy) => {
    let d = '';
    for (let i = 1; i < 32; i++) { const t = i / 32, y = (1 - t) ** 2 * top + 2 * t * (1 - t) * (2 * (road - 16) - top) + t * t * top; d += `M${r(xl + t * S + x0)},${r(y + dy)}V${road + dy}`; }
    for (let i = 1; i < 22; i++) { const t = i / 22, y = t * t * road + 2 * t * (1 - t) * (road - (road - top) * 0.2) + (1 - t) ** 2 * top, dx = 2 * t * (1 - t) * reach * 0.36 + t * t * reach; d += `M${r(xl - dx + x0)},${r(y + dy)}V${road + dy}M${r(xr + dx + x0)},${r(y + dy)}V${road + dy}`; }
    return d;
  };
  const stays = () => { let d = ''; for (const x of [xl, xr]) for (const s of [-1, 1]) for (let i = 1; i <= 9; i++) d += `M${x},${top + 16}L${x + s * (tw / 2 + i * 27)},${road}`; return d; };
  const ox = 34, oy = -12;
  const leg = (x, x0, dy, fill) => poly([[x + x0 - tw / 2 - 3, y0 + dy + 6], [x + x0 - tw / 2 + 4, top + dy - 14], [x + x0 + tw / 2 - 4, top + dy - 14], [x + x0 + tw / 2 + 3, y0 + dy + 6]], fill);
  const struts = (x) => (stone ? '' : [0.03, 0.27, 0.5, 0.82].map((t) => { const y = top + t * (y0 - top); return poly([[x, y], [x + ox, y + oy], [x + ox, y + oy + 15], [x, y + 15]], dim ?? INK2); }).join(''));
  const masonry = (x) => (stone ? poly([[x - tw / 2 - 8, top - 24], [x + tw / 2 + 8, top - 24], [x + tw / 2 + 5, top - 8], [x - tw / 2 - 5, top - 8]], stone) + poly([[x - tw / 2 - 5, road - 8], [x + tw / 2 + 5, road - 8], [x + tw / 2 + 5, road + 12], [x - tw / 2 - 5, road + 12]], stone) + (look.arches === 2 ? [x - 23, x + 23] : [x]).map((m) => `<path d="M${m - 14},${road - 14}V${top + 92}Q${m - 12},${top + 58} ${m},${top + 40}Q${m + 12},${top + 58} ${m + 14},${top + 92}V${road - 14}Z" fill="${look.shade}"/>`).join('') : '');
  return wrap(
    sun(look.sunX ?? (rand() > 0.5 ? 640 + rand() * 90 : 890 + rand() * 90), look.sunY ?? road - 70 - rand() * 60, look.sunR ?? 158, look.sunFill ?? RED) + back(rand, look.land ?? 'hills', y0) + sea(rand, y0) +
      (stone ? '' : line(cable(ox, oy), 7, dim ?? INK2) + line(hang(ox, oy), 2, dim ?? INK2, 'opacity="0.55"') + [xl, xr].map((x) => leg(x, ox, oy, dim ?? INK2) + struts(x)).join('')) +
      line(hang(0, 0), 2.6, paint, 'opacity="0.85"') + (stone ? line(stays(), 2, paint, 'opacity="0.8"') : '') +
      `<path d="M0,${road}H${W}v${stone ? 16 : 20}H0Z" fill="${paint}"/>` + line(`M0,${road + 11}H${W}`, 2, look.trim ?? '#8ba1b3') +
      [xl, xr].map((x) => (stone ? '' : `<rect x="${x - 34}" y="${y0 - 16}" width="${ox + 68}" height="34" fill="${INK2}"/>`) + leg(x, 0, 0, stone ?? mast) + masonry(x)).join('') +
      line(cable(0, 0), 11, paint) + boat(look.boatX ?? 812, y0 + 88, 1.05)
  );
}

export function stayed(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, paint = look.paint ?? INK, cable = look.cable ?? INK;
  const ratio = b.tower && b.span ? b.tower / b.span : 0.34;
  const T = clamp(600 * ratio * 1.9, 380, 500), top = y0 - T, road = y0 - T * clamp(b.under && b.tower ? b.under / b.tower : 0.36, 0.28, 0.4), S = 580, xl = 800 - S / 2, xr = 800 + S / 2;
  let fan = '', fan2 = '';
  for (const x of [xl, xr]) for (const s of [-1, 1]) for (let i = 1; i <= 12; i++) {
    const at = x + s * i * (S / 2 / 12.4), y = top + 24 + (12 - i) * (road - top) * 0.045;
    fan += `M${x},${r(y)}L${r(at)},${road}`; fan2 += `M${x + 12},${r(y - 4)}L${r(at + 30)},${road - 12}`;
  }
  const pylon = (x) => poly([[x - 40, y0 + 8], [x - 12, top + (road - top) * 0.62], [x - 11, top - 16], [x + 13, top - 16], [x + 14, top + (road - top) * 0.62], [x + 42, y0 + 8], [x + 20, y0 + 8], [x + 2, road + 30], [x - 18, y0 + 8]], paint);
  return wrap(
    sun(look.sunX ?? 800, look.sunY ?? road - 90 - rand() * 50, 170, look.sunFill ?? RED) + back(rand, look.land ?? 'low', y0) + sea(rand, y0) + line(fan2, 2.4, cable, 'opacity="0.45"') +
      `<path d="M0,${road - 12}H${W}v14H0Z" fill="${INK2}"/>` + line(fan, 4.2, cable) + `<path d="M0,${road}H${W}v18H0Z" fill="${paint}"/>` + [xl, xr].map((x) => `<rect x="${x - 56}" y="${y0 - 12}" width="114" height="30" fill="${INK2}"/>` + pylon(x)).join('') +
      [120, 300, 1300, 1480].map((x) => `<rect x="${x - 9}" y="${road + 14}" width="18" height="${y0 - road - 4}" fill="${paint}"/>`).join('') + sail(804, y0 + 84, 1.1)
  );
}

const GROUND = { desert: { sky: '#e6e9ea', far: '#d3a58f', near: '#b9765c', deep: '#96543f', river: WATER }, forest: { sky: SKY, far: '#a9c4c2', near: '#5f8a78', deep: '#3d6656', river: WATER }, coast: { sky: SKY, far: FAR, near: '#7f9a7c', deep: '#5b7a5c', river: WATER } };
function gorge(rand, g, rim, floor, inner = 330) {
  const wall = (s) => { const x = (v) => (s < 0 ? v : W - v); return poly([[x(0), rim - 8], [x(inner - 70), rim], [x(inner - 16), rim + 70], [x(inner + 24), rim + 190], [x(inner + 110), floor - 130], [x(inner + 190), floor], [x(inner + 230), H], [x(0), H]], g.near) + poly([[x(0), rim + 120], [x(inner - 90), rim + 150], [x(inner - 20), rim + 260], [x(inner + 60), floor - 60], [x(inner + 140), H], [x(0), H]], g.deep); };
  return ridge(rand, rim + 120, 170, g.far) + `<rect y="${rim + 118}" width="${W}" height="${H}" fill="${g.far}"/>` + sea(rand, floor - 10, g.river) + wall(-1) + wall(1);
}
export function archDeck(b, look = {}) {
  const rand = rng(seedOf(b.slug)), g = GROUND[look.ground ?? 'forest'], road = 292, a = 372, z = W - a, foot = 560, crown = road + 34, paint = look.paint ?? INK;
  const arch = (t) => [(1 - t) ** 2 * a + 2 * t * (1 - t) * 800 + t * t * z, (1 - t) ** 2 * foot + 2 * t * (1 - t) * (2 * crown - foot) + t * t * foot];
  let posts = '', web = '', rib = '', rib2 = '';
  for (let i = 0; i <= 32; i++) { const [x, y] = arch(i / 32), y2 = y + 30 + 22 * Math.abs(i / 16 - 1); rib += `${i ? 'L' : 'M'}${r(x)},${r(y)}`; rib2 += `${i ? 'L' : 'M'}${r(x)},${r(y2)}`; if (i % 2 === 0) posts += `M${r(x)},${r(y)}V${road + 10}`; if (i) { const [px, py] = arch((i - 1) / 32); web += i % 2 ? `M${r(px)},${r(py)}L${r(x)},${r(y2)}` : `M${r(px)},${r(py + 30 + 22 * Math.abs((i - 1) / 16 - 1))}L${r(x)},${r(y)}`; } }
  for (let x = 60; x < a - 20; x += 62) posts += `M${x},${road + 10}V${road + 150}M${W - x},${road + 10}V${road + 150}`;
  return wrap(sun(look.sunX ?? 960, 210, 140, look.sunFill ?? RED) + gorge(rand, g, road + 26, 800) + line(posts, 9, paint) + (look.solid ? line(rib, 30, paint) : line(rib, 11, paint) + line(rib2, 11, paint) + line(web, 5, paint)) + `<path d="M0,${road - 8}H${W}v22H0Z" fill="${paint}"/>` + (look.solid ? '' : ''), g.sky);
}
export function trussDeck(b, look = {}) {
  const rand = rng(seedOf(b.slug)), g = GROUND[look.ground ?? 'forest'], road = 300, paint = look.paint ?? INK, n = 30, a = 250, z = W - a;
  let bot = '', web = '';
  const low = (t) => road + 34 + 150 * Math.max(0, 1 - Math.abs((t < 0.5 ? t : 1 - t) - 0.2) / 0.21) ** 1.4 + (t > 0.2 && t < 0.8 ? 10 : 0);
  for (let i = 0; i <= n; i++) { const t = i / n, x = a + t * (z - a), y = low(t); bot += `${i ? 'L' : 'M'}${r(x)},${r(y)}`; web += `M${r(x)},${road}V${r(y)}`; if (i) { const px = a + ((i - 1) / n) * (z - a); web += i % 2 ? `M${r(px)},${road}L${r(x)},${r(y)}` : `M${r(px)},${r(low((i - 1) / n))}L${r(x)},${road}`; } }
  const px = [a + 0.2 * (z - a), a + 0.8 * (z - a)];
  return wrap(sun(780, 196, 140, look.sunFill ?? RED) + gorge(rand, g, road + 24, 800, 300) + px.map((x) => poly([[x - 16, low(0.2)], [x + 16, low(0.2)], [x + 40, 770], [x - 40, 770]], look.pier ?? '#dfe6ea')).join('') + line(web, 5, paint) + line(bot, 11, paint) + `<path d="M0,${road - 12}H${W}v22H0Z" fill="${paint}"/>`, g.sky);
}
export function archThru(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, paint = look.paint ?? INK, two = look.two, ox = 30, oy = -12;
  const spans = two ? [[330, 800], [800, 1270]] : [[430, 1170]];
  const road = 470, crown = two ? 236 : 190;
  let out = '';
  for (const [dx, dy, c, w] of [[ox, oy, INK2, 0.75], [0, 0, paint, 1]]) for (const [a, z] of spans) {
    const m = (a + z) / 2, base = look.tied ? road : y0 - 20, q = 2 * crown - base, at = (t) => [(1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * z, (1 - t) ** 2 * base + 2 * t * (1 - t) * q + t * t * base];
    let rib = '', in2 = '', web = '', hang = '';
    for (let i = 0; i <= 28; i++) { const [x, y] = at(i / 28), yi = y + 42; rib += `${i ? 'L' : 'M'}${r(x + dx)},${r(y + dy)}`; in2 += `${i ? 'L' : 'M'}${r(x + dx)},${r(yi + dy)}`; if (y < road - 20 && i % (two ? 3 : 2) === 0) hang += `M${r(x + dx)},${r(yi + dy)}V${road + dy}`; if (i) { const [px, py] = at((i - 1) / 28); web += i % 2 ? `M${r(px + dx)},${r(py + dy)}L${r(x + dx)},${r(yi + dy)}` : `M${r(px + dx)},${r(py + 42 + dy)}L${r(x + dx)},${r(y + dy)}`; } }
    out += line(hang, 4 * w, c) + (look.solid ? line(rib, 26 * w, c) : line(rib, 13 * w, c) + line(in2, 10 * w, c) + line(web, 4.5 * w, c));
  }
  const piers = [...new Set(spans.flat())].map((x) => `<path d="M${x - 34},${look.tied || two ? road + 12 : y0 - 40}h${68 + ox}l12,${y0 + 14 - (look.tied || two ? road + 12 : y0 - 40)}h${-92 - ox}z" fill="${look.pier ?? '#cfd8de'}"/>`).join('');
  return wrap(sun(look.sunX ?? 800, look.sunY ?? 380, 150, look.sunFill ?? RED) + back(rand, look.land ?? 'hills', y0) + sea(rand, y0) + piers + `<path d="M0,${road + oy}H${W}v16H0Z" fill="${INK2}"/>` + out + `<path d="M0,${road}H${W}v20H0Z" fill="${paint}"/>` + [90, 240, 1360, 1510].map((x) => `<rect x="${x - 10}" y="${road + 16}" width="20" height="${y0 - road - 6}" fill="${paint}"/>`).join('') + boat(800, y0 + 92, 1.05));
}
export function trussThru(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, road = 470, paint = look.paint ?? INK, n = 36, a = 170, z = W - a, p1 = 0.27, ox = 28, oy = -12;
  const topAt = (t) => { const d = Math.min(Math.abs(t - p1), Math.abs(t - (1 - p1))), mid = t > p1 && t < 1 - p1; return road - 22 - (mid ? 96 : 0) - (mid ? 144 : 240) * Math.max(0, 1 - d / (mid ? 0.17 : p1)) ** 1.25; };
  const plane = (dx, dy, c, w) => { let top = '', web = ''; for (let i = 0; i <= n; i++) { const t = i / n, x = a + t * (z - a) + dx, y = topAt(t) + dy; top += `${i ? 'L' : 'M'}${r(x)},${r(y)}`; web += `M${r(x)},${road + dy}V${r(y)}`; if (i) { const u = (i - 1) / n, px = a + u * (z - a) + dx; web += i % 2 ? `M${r(px)},${road + dy}L${r(x)},${r(y)}` : `M${r(px)},${r(topAt(u) + dy)}L${r(x)},${road + dy}`; } } return line(web, 5 * w, c) + line(top, 12 * w, c); };
  const piers = [p1, 1 - p1].map((t) => { const x = a + t * (z - a); return poly([[x - 26, road + 10], [x + 26 + ox, road + 10], [x + 44 + ox, y0 + 14], [x - 44, y0 + 14]], look.pier ?? '#cfd8de'); }).join('');
  return wrap(sun(look.sunX ?? 800, 330, 150, look.sunFill ?? RED) + back(rand, look.land ?? 'hills', y0) + sea(rand, y0) + piers + plane(ox, oy, INK2, 0.75) + plane(0, 0, paint, 1) + `<path d="M0,${road}H${W}v20H0Z" fill="${paint}"/>` + [40, 130, 1470, 1560].map((x) => `<rect x="${x - 10}" y="${road + 16}" width="20" height="${y0 - road - 4}" fill="${paint}"/>`).join('') + boat(800, y0 + 92, 1.05));
}
function cypresses(rand, y) {
  let out = '';
  for (let x = 20; x < W; x += 36 + rand() * 44) {
    if (Math.abs(x - 930) < 70) continue;
    const k = 0.55 + rand() * 0.65, h = 170 * k, w = 26 * k;
    out += `<path d="M${r(x - 5 * k)},${y + 14}L${r(x - 2 * k)},${r(y - h * 0.5)}h${r(4 * k)}L${r(x + 5 * k)},${y + 14}Z" fill="#4b4a44"/><path d="M${r(x)},${r(y - h)}q${r(w)},${r(h * 0.28)} ${r(w * 0.8)},${r(h * 0.6)}q${r(-w * 0.4)},${r(-h * 0.08)} ${r(-w * 0.8)},0q${r(-w * 0.4)},${r(-h * 0.08)} ${r(-w * 0.8)},0q${r(-w * 0.2)},${r(-h * 0.34)} ${r(w * 0.8)},${r(-h * 0.6)}z" fill="${rand() > 0.4 ? '#4f7364' : '#6b8a75'}"/>`;
  }
  return out;
}
/** a causeway running to the horizon */
export function causeway(b, look = {}) {
  const rand = rng(seedOf(b.slug)), hz = 372, vx = look.vx ?? 930, col = look.water ?? WATER, wv = look.wave ?? WAVE;
  const deck = (x0, x1, face, clip = 0) => {
    const at = (x, k) => [vx + (x - vx) * k, hz + (H + 40 - hz) * k];
    const far = 0.012, L = [at(x0, 1), at(x1, 1), at(x1, far), at(x0, far)];
    let piers = '';
    for (let k = 1.15; k > 0.02; k *= 0.78) { const [px, py] = at(x0, k), w = 46 * k; piers += poly([[px - w, py + 30 * k], [px + w * 0.2, py + 30 * k], [px + w * 0.2, py + 330 * k], [px - w, py + 330 * k]], INK2); }
    const [ax, ay] = at(x0, 1), [bx, by] = at(x0, far);
    const side = poly([[ax, ay], [bx, by], [bx, by + 78 * far], [ax, ay + 78]], INK);
    let dash = '';
    for (let k = 1; k > 0.03; k *= 0.84) { const k2 = k * 0.93, m = (x0 + x1) / 2, w = 6; const p = (x, q) => at(x, q); dash += poly([p(m - w, k), p(m + w, k), p(m + w, k2), p(m - w, k2)], WHITE); }
    return (face ? piers + side : '') + poly(L, look.road ?? '#5d6c79') + poly([at(x0, 1), at(x0 + 22, 1), at(x0 + 22, far), at(x0, far)], '#e8eef2') + poly([at(x1 - 22, 1), at(x1, 1), at(x1, far), at(x1 - 22, far)], '#e8eef2') + dash;
  };
  const twin = look.twin !== false;
  const at = (x, k) => [vx + (x - vx) * k, hz + (H + 40 - hz) * k];
  const car = (x, k, fill) => { const [cx, cy] = at(x, k), s = k * 1.5; return `<g transform="translate(${r(cx)},${r(cy)}) scale(${r(s * 100) / 100})"><path d="M-40,0v-34l10,-30h60l10,30v34z" fill="${fill}"/><path d="M-24,-36l6,-20h36l6,20z" fill="#dce9f1"/><rect x="-38" y="-2" width="16" height="10" fill="${INK}"/><rect x="22" y="-2" width="16" height="10" fill="${INK}"/></g>`; };
  return wrap(sun(vx + (look.sunDx ?? 0), hz - 40, 175, look.sunFill ?? RED) + (look.land ? ridge(rand, hz, 46, NEAR) : '') + sea(rand, hz, col, wv) + (look.swamp ? cypresses(rand, hz) : '') + (look.isle ? `<path d="M${vx - 210},${hz + 8}Q${vx - 150},${hz - 34} ${vx - 40},${hz - 30}H${vx + 60}Q${vx + 160},${hz - 32} ${vx + 220},${hz + 8}Z" fill="#8d8277"/>` : '') + (twin ? deck(1180, 1760, true) : '') + deck(150, 760, true) + car(330, 0.42, RED) + car(600, 0.7, WHITE) + car(330, 0.17, INK) + (twin ? car(1330, 0.33, WHITE) : ''));
}
export function floating(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 560, road = 520;
  let p = '';
  for (let x = -40; x < W; x += 150) p += `<rect x="${x}" y="${road + 14}" width="138" height="62" fill="#cfd8de"/><rect x="${x}" y="${road + 58}" width="138" height="18" fill="${INK2}"/>`;
  return wrap(sun(860, 380, 160, look.sunFill ?? RED) + ridge(rand, y0, 330, FAR) + ridge(rand, y0, 160, NEAR) + sea(rand, y0) + p + `<path d="M0,${road}H${W}v18H0Z" fill="${INK}"/>` + `<g transform="translate(560,${road})">${vehicle(RED)}</g><g transform="translate(800,${road})">${vehicle(INK)}</g><g transform="translate(1010,${road})">${vehicle(WHITE)}</g>`);
}
const vehicle = (fill) => `<path d="M0,-4v-26l22,-4l20,-26h62l22,26l20,4v26z" fill="${fill}"/><path d="M46,-34l12,-18h40l14,18z" fill="#bfd4df"/><circle cx="32" cy="-2" r="13" fill="${INK}"/><circle cx="114" cy="-2" r="13" fill="${INK}"/>`;
export function stoneArches(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, road = 400, n = look.n ?? 5, a = look.a ?? 240, z = W - a, w = (z - a) / n, stone = look.stone ?? '#a99f95', dark = look.dark ?? '#857b72';
  let cut = '', ring = '';
  for (let i = 0; i < n; i++) { const x0 = a + i * w + 22, x1 = a + (i + 1) * w - 22, m = (x0 + x1) / 2, up = look.up ?? 0.92; const d = `M${r(x0)},${y0 + 4}V${r(y0 - 34)}Q${r(x0)},${r(y0 - (y0 - road) * up)} ${r(m)},${r(y0 - (y0 - road) * up)}Q${r(x1)},${r(y0 - (y0 - road) * up)} ${r(x1)},${r(y0 - 34)}V${y0 + 4}Z`; cut += d; ring += d; }
  let joints = ''; for (let y = road + 26; y < y0; y += 34) for (let x = (Math.floor(y / 34) % 2) * 40; x < W; x += 80) joints += `M${x},${y}h54`;
  return wrap(sun(look.sunX ?? 960, 300, 150, look.sunFill ?? RED) + back(rand, look.land ?? 'hills', y0, FAR, look.near ?? NEAR) + sea(rand, y0) + `<path fill-rule="evenodd" d="M0,${road}Q800,${road - (look.hump ?? 40)} ${W},${road}V${y0 + 4}H0Z${cut}" fill="${stone}"/>` + `<clipPath id="k"><path clip-rule="evenodd" d="M0,${road}Q800,${road - (look.hump ?? 40)} ${W},${road}V${y0 + 4}H0Z${cut}"/></clipPath><g clip-path="url(#k)">${line(joints, 3, dark, 'opacity="0.55"')}</g>` + line(ring, 12, dark) + line(`M0,${road - 4}Q800,${road - 4 - (look.hump ?? 40)} ${W},${road - 4}`, 20, dark) + (look.trees ? tree(170, road + 6, 1.5) + tree(1430, road + 6, 1.7) : '') + (look.boat === false ? '' : sail(800, y0 + 86, 1)));
}
const tree = (x, y, k = 1, fill = '#3f6b58') => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-7" y="-60" width="14" height="62" fill="${INK2}"/><circle cx="0" cy="-104" r="56" fill="${fill}"/><circle cx="-38" cy="-78" r="36" fill="${fill}"/><circle cx="38" cy="-76" r="38" fill="${fill}"/></g>`;
const fir = (x, y, k = 1, fill = '#2f5747') => `<g transform="translate(${x},${y}) scale(${k})"><rect x="-6" y="-20" width="12" height="22" fill="${INK2}"/><path d="M0,-190l44,70h-22l36,56h-26l40,52h-144l40,-52h-26l36,-56h-22z" fill="${fill}"/></g>`;
export function covered(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 700, floor = 560, a = 400, z = 1200;
  let boards = ''; for (let x = a + 16; x < z; x += 20) boards += `M${x},${floor - 6}V${362}`;
  let win = ''; for (let x = a + 90; x < z - 90; x += 120) win += `<rect x="${x}" y="396" width="58" height="40" fill="${INK}"/>`;
  return wrap(sun(1010, 260, 135, WHITE) + ridge(rand, 640, 260, FAR) + ridge(rand, 640, 130, '#7ea08c') + fir(150, 640, 1.5) + fir(1480, 640, 1.65) + tree(290, 640, 1.35) + tree(1335, 640, 1.25, '#b8552f') + sea(rand, y0 - 40) + poly([[0, 600], [330, 596], [430, 700], [470, 900], [0, 900]], '#5f8a62') + poly([[W, 600], [1270, 596], [1170, 700], [1130, 900], [W, 900]], '#5f8a62') + poly([[330, 566], [452, 566], [470, 760], [350, 760]], '#a59b90') + poly([[1148, 566], [1270, 566], [1250, 760], [1130, 760]], '#a59b90') + `<rect x="${a}" y="356" width="${z - a}" height="${floor - 356}" fill="#a5302b"/>` + line(boards, 3, '#7d211f') + win + `<rect x="${a - 24}" y="${floor - 8}" width="${z - a + 48}" height="26" fill="${INK}"/>` + poly([[a - 46, 366], [a + 30, 268], [z - 30, 268], [z + 46, 366]], INK) + line(`M${a + 30},270H${z - 30}`, 8, INK2));
}
export function beam(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, road = 430, paint = look.paint ?? INK;
  return wrap(sun(look.sunX ?? 760, 330, 160, look.sunFill ?? RED) + back(rand, look.land ?? 'hills', y0) + sea(rand, y0) + [90, 370, 650, 930, 1210, 1490].map((x) => poly([[x - 60, road + 58], [x + 60, road + 58], [x + 44, road + 84], [x + 22, road + 84], [x + 26, y0 + 12], [x - 26, y0 + 12], [x - 22, road + 84], [x - 44, road + 84]], '#cfd8de')).join('') + `<path d="M0,${road}H${W}v20H0Z" fill="${paint}"/><path d="M0,${road + 18}H${W}v42H0Z" fill="${look.under ?? INK2}"/>` + line(`M0,${road - 26}H${W}`, 7, paint) + line(Array.from({ length: 33 }, (_, i) => `M${i * 50},${road}v-28`).join(''), 5, paint) + `<g transform="translate(520,${road})">${vehicle(RED)}</g><g transform="translate(880,${road})">${vehicle(INK)}</g>` + boat(800, y0 + 92, 1));
}
export function drawbridge(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, road = 500;
  const leaf = (s) => { const x = (v) => (s < 0 ? v : W - v); let web = ''; const A = [x(560), road], B = [x(700), 190]; for (let i = 0; i < 8; i++) { const t = i / 8, u = (i + 1) / 8, p = (k, o) => [A[0] + (B[0] - A[0]) * k - (s < 0 ? -1 : 1) * o * 0.91, A[1] + (B[1] - A[1]) * k + o * 0.41]; web += `M${p(t, 0).map(r)}L${p(u, 54 * (1 - u) + 14).map(r)}M${p(t, 54 * (1 - t) + 14).map(r)}L${p(u, 0).map(r)}`; } const q = (k, o) => [A[0] + (B[0] - A[0]) * k + (s < 0 ? 1 : -1) * o * 0.91, A[1] + (B[1] - A[1]) * k + o * 0.41]; return line(web, 6, INK) + line(`M${A}L${B}`, 20, INK) + line(`M${q(0, 68).map(r)}L${q(1, 14).map(r)}`, 10, INK) + `<path d="M${x(430)},${road - 150}h${s < 0 ? 96 : -96}v${y0 - road + 170}h${s < 0 ? -96 : 96}z" fill="#cfd8de"/>` + poly([[x(414), road - 150], [x(542), road - 150], [x(478), road - 218]], RED) + `<rect x="${Math.min(x(456), x(500))}" y="${road - 120}" width="44" height="50" fill="${INK}"/>` + `<path d="M${x(0)},${road}H${x(560)}v24H${x(0)}z" fill="${INK}"/>` + `<rect x="${Math.min(x(120), x(150))}" y="${road + 20}" width="30" height="${y0 - road - 6}" fill="${INK2}"/>`; };
  return wrap(sun(800, 330, 150, look.sunFill ?? RED) + back(rand, 'city', y0) + sea(rand, y0) + leaf(-1) + leaf(1) + sail(800, y0 + 40, 2.7));
}
export function swing(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 640;
  // seen from above: the channel runs up the picture, the span turned along it
  let web = ''; for (let i = 0; i < 12; i++) { const y = 170 + i * 46.7; web += `M752,${r(y)}L848,${r(y + 46.7)}M848,${r(y)}L752,${r(y + 46.7)}M752,${r(y)}H848`; }
  let wv = ''; for (let y = 30; y < H; y += 46) for (let x = 460 + rand() * 60; x < 1120; x += 120 + rand() * 90) wv += `M${r(x)},${y}h${r(24 + rand() * 30)}`;
  const land = '#a9c0a0';
  return wrap(`<rect width="${W}" height="${H}" fill="${WATER}"/>` + line(wv, 5, WAVE, 'stroke-linecap="round" opacity="0.7"') + poly([[0, 0], [430, 0], [400, 300], [440, 620], [410, 900], [0, 900]], land) + poly([[W, 0], [1170, 0], [1200, 260], [1160, 560], [1190, 900], [W, 900]], land) + `<path d="M0,405H470v90H0zM1130,405H1600v90H1130z" fill="#5d6c79"/>` + line('M0,450H470M1130,450H1600', 6, WHITE, 'stroke-dasharray="40 30"') + `<circle cx="800" cy="450" r="104" fill="#cfd8de"/><circle cx="800" cy="450" r="104" fill="none" stroke="${INK2}" stroke-width="10"/><rect x="740" y="160" width="120" height="580" fill="#5d6c79"/>` + line(web, 7, INK) + line('M746,160V740M854,160V740', 18, INK) + line('M1010,330A240,240 0 0 0 890,232', 14, RED) + poly([[872, 226], [922, 214], [906, 262]], RED) + sail(560, 700, 1.7));
}
export function truss(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 690, road = 540, top = 300, a = 330, z = 1270, n = 8, ox = 40, oy = -18;
  const plane = (dx, dy, c, w) => { let d = `M${a + dx},${road + dy}L${a + (z - a) / n + dx},${top + dy}H${z - (z - a) / n + dx}L${z + dx},${road + dy}`, web = ''; for (let i = 1; i < n; i++) { const x = a + (i * (z - a)) / n + dx; web += `M${r(x)},${top + dy}V${road + dy}`; if (i < n / 2) web += `M${r(x)},${top + dy}L${r(x + (z - a) / n)},${road + dy}`; if (i > n / 2) web += `M${r(x)},${top + dy}L${r(x - (z - a) / n)},${road + dy}`; } return line(web, 11 * w, c) + line(d, 19 * w, c, 'stroke-linejoin="round"'); };
  let cross = ''; for (let i = 1; i < n; i++) { const x = a + (i * (z - a)) / n; cross += `M${x},${top}L${x + ox},${top + oy}`; }
  return wrap(sun(look.sunX ?? 960, 270, 150, look.sunFill ?? RED) + ridge(rand, y0, 330, FAR) + ridge(rand, y0, 170, '#7ea08c') + fir(140, 700, 1.6) + fir(1490, 700, 1.5) + sea(rand, y0) + poly([[0, 560], [270, 560], [360, 700], [380, 760], [0, 760]], '#5f8a62') + poly([[W, 560], [1330, 560], [1240, 700], [1220, 760], [W, 760]], '#5f8a62') + poly([[268, 562], [366, 562], [380, 770], [280, 770]], '#cfd8de') + poly([[1234, 562], [1332, 562], [1320, 770], [1220, 770]], '#cfd8de') + plane(ox, oy, INK2, 0.8) + line(cross, 8, INK2) + `<path d="M0,${road}H${W}v24H0Z" fill="${INK}"/>` + `<g transform="translate(700,${road})">${vehicle(RED)}</g>` + plane(0, 0, INK, 1));
}
export function culvert() {
  const rand = rng(5);
  return wrap(sun(1000, 250, 140) + ridge(rand, 470, 200, FAR) + ridge(rand, 470, 90, '#7ea08c') + `<rect y="460" width="${W}" height="440" fill="#5f8a62"/>` + `<path d="M0,452H1600v36H0z" fill="#5d6c79"/>` + poly([[340, 520], [1260, 520], [1400, 800], [200, 800]], '#cfd8de') + '<path d="M470,800V660a110,110 0 0 1 220,0V800zM910,800V660a110,110 0 0 1 220,0V800z" fill="#17212b"/>' + `<rect y="792" width="${W}" height="108" fill="${WATER}"/>` + line('M200,830h90M520,846h130M940,840h120M1240,860h110M340,880h80M760,874h100', 6, WAVE, 'stroke-linecap="round"') + `<g transform="translate(720,456)">${vehicle(RED)}</g>`);
}
export function trestle(b = { slug: 'trestle' }, look = {}) {
  const rand = rng(seedOf(b.slug)), road = 330, floor = 790;
  let bents = '';
  for (let x = 300; x <= 1300; x += 100) { const h = clamp(floor - 60 - 0.00115 * (x - 800) ** 2, road + 60, 780), k = (h - road) * 0.13; bents += `M${x - 16},${road + 14}L${r(x - 16 - k)},${r(h)}M${x + 16},${road + 14}L${r(x + 16 + k)},${r(h)}M${x},${road + 14}V${r(h)}`; for (let y = road + 100; y < h - 20; y += 92) { const w = 16 + ((y - road) * k) / (h - road); bents += `M${r(x - w - 6)},${y}H${r(x + w + 6)}M${r(x - w)},${y}L${r(x + w)},${Math.min(y + 86, r(h))}M${r(x + w)},${y}L${r(x - w)},${Math.min(y + 86, r(h))}`; } }
  const t = `<g transform="translate(560,${road - 4})" fill="${INK}"><path d="M0,-6v-52h86v-30h46v30h34v52z"/><path d="M96,-88v-22h24v22z" fill="${RED}"/><path d="M-150,-6v-46h138v46zM-300,-6v-46h138v46z" fill="${RED}"/><g fill="${INK}">${[-280, -190, -130, -40, 20, 62, 120, 150].map((x) => `<circle cx="${x}" cy="-3" r="13"/>`).join('')}</g></g>`;
  return wrap(sun(960, 230, 145, look.sunFill ?? WHITE) + ridge(rand, 520, 240, FAR) + `<rect y="518" width="${W}" height="400" fill="${NEAR}"/>` + `<path d="M0,${road + 20}H190Q300,${road + 60} 380,560Q520,800 800,804Q1080,800 1220,560Q1300,${road + 60} 1410,${road + 20}H1600V900H0Z" fill="#5f8a62"/>` + fir(90, road + 30, 1.2) + fir(1500, road + 30, 1.3) + fir(420, 640, 0.9) + fir(1190, 640, 0.95) + line(bents, 9, INK) + `<path d="M0,${road}H${W}v20H0Z" fill="${INK}"/>` + line(`M0,${road + 32}H${W}`, 5, INK2) + t);
}
export function viaduct(b = { slug: 'viaduct' }) {
  return stoneArches(b, { n: 7, a: 60, stone: '#c3b8ab', dark: '#8d8277', hump: 0, up: 0.86, land: 'hills', near: '#7ea08c', boat: false, sunX: 800 });
}
/** a page's own motif */
export function pin() {
  const roads = 'M-20,250C300,210 420,330 640,300S1100,120 1620,170M180,920C260,700 420,640 520,470S700,180 760,-20M1000,920C1010,760 1130,690 1240,560S1380,260 1370,-20M-20,690C300,640 560,740 800,700S1300,640 1620,720';
  return wrap(`<rect width="${W}" height="${H}" fill="#eef3f6"/>` + line('M-40,560C240,470 420,560 640,520S980,330 1180,360S1460,480 1660,420', 150, '#8fc0d4') + line(roads, 26, '#c5d1d9') + line(roads, 18, WHITE) + `<g fill="none" stroke="${INK}" stroke-width="9">` + [[520, 470, -58], [1240, 560, -52]].map(([x, y, a]) => `<g transform="translate(${x + 26},${y + 24}) rotate(${a + 90})"><path d="M-22,-92V92M22,-92V92"/></g>`).join('') + '</g>' + `<path d="M800,650C640,470 610,410 610,330a190,190 0 0 1 380,0C990,410 960,470 800,650Z" fill="${RED}"/>` + `<circle cx="800" cy="330" r="128" fill="${WHITE}"/>` + `<g fill="none" stroke="${INK}"><path d="M690,372H910" stroke-width="16"/><path d="M748,250V408M852,250V408" stroke-width="13"/><path d="M690,350Q730,330 748,262Q800,400 852,262Q870,330 910,350" stroke-width="8"/></g>`, '#eef3f6');
}
export function traffic() {
  const rand = rng(77); let out = '';
  const row = (y, dir, k) => { let g = ''; for (let x = -60 + rand() * 60; x < W; x += (190 + rand() * 60) * k) { const f = rand() > 0.72 ? RED : rand() > 0.5 ? INK : WHITE; g += `<g transform="translate(${r(x + (dir < 0 ? 146 * k : 0))},${y}) scale(${dir * k},${k})">${vehicle(f)}</g>`; } return g; };
  const deck = (y, k) => `<path d="M0,${y}H${W}v${34 * k}H0Z" fill="${INK}"/><path d="M0,${y - 26 * k}H${W}" stroke="#cfd8de" stroke-width="${8 * k}"/>`;
  out += skyline(rand, 560, 320, FAR) + skyline(rand, 560, 170, NEAR);
  out += [180, 620, 1060, 1500].map((x) => `<rect x="${x - 34}" y="330" width="68" height="260" fill="#aebcc6"/>`).join('') + row(300, -1, 0.72) + deck(300, 0.8) + [60, 520, 980, 1440].map((x) => `<rect x="${x - 44}" y="560" width="88" height="360" fill="#cfd8de"/>`).join('') + row(540, 1, 1) + deck(540, 1) + `<rect y="800" width="${W}" height="100" fill="#5d6c79"/>` + row(866, -1, 1.45);
  return wrap(sun(800, 190, 120) + out);
}
export function worn() {
  const rand = rng(31), road = 420, y0 = 690;
  const barrier = (x, k) => `<g transform="translate(${x},${road}) scale(${k})"><path d="M20,0V-120M210,0V-120" stroke="${INK}" stroke-width="12"/><rect x="0" y="-122" width="230" height="40" fill="${WHITE}"/><path d="M8,-82l34,-40h30l-34,40zM76,-82l34,-40h30l-34,40zM144,-82l34,-40h30l-34,40z" fill="${RED}"/><rect x="0" y="-122" width="230" height="40" fill="none" stroke="${INK}" stroke-width="5"/></g>`;
  return wrap(sun(980, 250, 140) + ridge(rand, y0, 300, FAR) + ridge(rand, y0, 140, '#7ea08c') + sea(rand, y0) + poly([[600, road + 50], [720, road + 50], [740, y0 + 30], [580, y0 + 30]], '#b9b1a8') + poly([[1240, road + 50], [1360, road + 50], [1380, y0 + 30], [1220, y0 + 30]], '#b9b1a8') + poly([[60, road + 50], [180, road + 50], [200, y0 + 30], [40, y0 + 30]], '#b9b1a8') + `<path d="M0,${road}H${W}v58H0Z" fill="#a59b90"/>` + poly([[0, road + 58], [W, road + 58], [W, road + 70], [0, road + 70]], '#8a5a44') + line(`M640,${road + 60}l24,60l-20,46l30,62M700,${road + 90}l-20,50l24,40M880,${road}l18,28l-14,30M1010,${road + 58}l-16,-30l20,-28M1300,${road + 70}l-18,70l22,56l-14,60M340,${road + 58}l14,-26l-18,-32`, 7, INK) + poly([[780, road + 58], [862, road + 58], [842, road + 34], [802, road + 38]], INK2) + line('M800,478v36M822,478v24M842,478v30', 5, '#8a5a44') + barrier(560, 1.35) + barrier(900, 1.35));
}
export function heights() {
  const rand = rng(12), y0 = 720;
  const tower = (x, h, w, c) => poly([[x - w, y0 + 8], [x - w * 0.62, y0 - h], [x + w * 0.62, y0 - h], [x + w, y0 + 8]], c) + line(`M${x - 400},${y0 - h * 0.3}Q${x - 120},${y0 - h * 0.42} ${x},${y0 - h}Q${x + 120},${y0 - h * 0.42} ${x + 400},${y0 - h * 0.3}`, 9, c);
  const lib = `<g transform="translate(1130,${y0 + 2}) scale(2.6)" fill="${NEAR}"><path d="M-15,0h30l-3,-8h-24zM-10,-8h20l-2,-38h-16zM-11,-46h22v-4h-22z"/><path d="M-8,-50h16l-2,-20q0,-9 -5,-12l-1,-3a4.2,4.2 0 1 0 -5,-1l-1,4q-3,3 -3,12z"/><path d="M-5,-79l-6,-15h-1.6v-3.4h1.2l1.4,-2.6l1.4,2.6h1.2v3.4h-1l6,12z"/></g>`;
  return wrap(sun(560, 300, 140) + ridge(rand, y0, 200, FAR) + sea(rand, y0) + tower(1010, 470, 24, '#8ea3b3') + tower(590, 540, 26, INK2) + lib + tower(800, 640, 32, '#b5402c') + `<path d="M0,${y0 - 192}H${W}v18H0Z" fill="#b5402c"/>` + boat(800, y0 + 80, 1));
}
export function steep() {
  const rand = rng(99), y0 = 640;
  let wv = ''; for (let j = 0; j < 7; j++) { const y = y0 + 24 + j * 40; let d = `M-20,${y}`; for (let x = -20; x < W; x += 90) d += `q22,-30 45,0t45,0`; wv += line(d, 6 + j, WAVE, 'opacity="0.8"'); }
  let piers = ''; for (const x of [520, 640, 980, 1100]) { const t = (x - 420) / 760, y = 470 - 300 * Math.sin(Math.PI * t) ** 1.2; piers += poly([[x - 12, y], [x + 12, y], [x + 20, y0 + 20], [x - 20, y0 + 20]], INK2); }
  return wrap(`<g fill="${NEAR}"><ellipse cx="300" cy="170" rx="230" ry="60"/><ellipse cx="480" cy="140" rx="170" ry="62"/><ellipse cx="1290" cy="190" rx="260" ry="58"/><ellipse cx="1120" cy="150" rx="150" ry="52"/></g>` + sun(800, 330, 130) + `<rect y="${y0}" width="${W}" height="${H - y0}" fill="#1f5166"/>` + wv + piers + line('M-20,560H330C470,560 520,180 800,170S1130,560 1270,560H1620', 34, INK) + line('M-20,528H330C460,528 512,148 800,138S1140,528 1270,528H1620', 7, INK) + `<g transform="translate(560,356) rotate(-52) scale(0.8)">${vehicle(RED)}</g>`, '#c9dae4');
}
export function four() {
  const cell = (x, y, body) => `<g transform="translate(${x},${y})"><rect x="0" y="230" width="660" height="120" fill="${WATER}"/><path d="M40,262h70M210,290h90M420,268h80M560,300h60M120,322h80M380,330h90" stroke="${WAVE}" stroke-width="6" stroke-linecap="round"/>${body}</g>`;
  const deck = `<path d="M0,170H660v16H0Z" fill="${INK}"/>`;
  const a = line('M20,170Q110,150 180,20Q330,330 480,20Q550,150 640,170', 9) + line(Array.from({ length: 13 }, (_, i) => { const t = (i + 1) / 14, x = 180 + t * 300; return `M${r(x)},${r((1 - t) ** 2 * 20 + 2 * t * (1 - t) * 330 + t * t * 20)}V170`; }).join(''), 3) + line('M180,8V250M480,8V250', 22) + deck;
  const c = line('M80,240Q330,-130 580,240', 20) + line(Array.from({ length: 9 }, (_, i) => { const t = 0.18 + i * 0.08, x = (1 - t) ** 2 * 80 + 2 * t * (1 - t) * 330 + t * t * 580, y = (1 - t) ** 2 * 240 - 260 * t * (1 - t) + t * t * 240; return `M${r(x)},${r(y)}V170`; }).join(''), 5) + deck;
  const t = line('M60,170L130,50H530L600,170M130,50L200,170L265,50L330,170L395,50L460,170L530,50', 12) + line('M60,180V250M600,180V250', 26, '#cfd8de') + deck;
  const s = line([200, 460].flatMap((x) => [1, 2, 3, 4, 5].flatMap((i) => [-1, 1].map((d) => `M${x},${10 + (5 - i) * 16}L${x + d * i * 25},170`))).join(''), 5) + line('M200,-6V250M460,-6V250', 20) + deck;
  return wrap(`<rect width="${W}" height="${H}" fill="${SKY}"/>` + sun(800, 420, 120) + cell(110, 60, a) + cell(830, 60, c) + cell(110, 500, t) + cell(830, 500, s));
}
export function pair() {
  const y0 = 690, one = (T, S, road, c, w) => { const top = y0 - T, a = 800 - S / 2, z = 800 + S / 2; return line(`M${a - 420},${road}Q${a - 150},${r(road - (road - top) * 0.2)} ${a},${top}Q800,${2 * (road - 14) - top} ${z},${top}Q${z + 150},${r(road - (road - top) * 0.2)} ${z + 420},${road}`, w, c) + line(`M0,${road}H${W}`, w * 1.5, c) + line(`M${a},${top - 10}V${y0 + 8}M${z},${top - 10}V${y0 + 8}`, w * 2.4, c); };
  const rand = rng(3);
  return wrap(ridge(rand, y0, 150, FAR) + sea(rand, y0) + one(560, 760, y0 - 170, INK, 11) + one(300, 430, y0 - 100, RED, 9), '#eef3f6');
}
export function hundred(poor = 7) {
  let g = ''; for (let i = 0; i < 100; i++) { const x = 392 + (i % 10) * 83, y = 62 + Math.floor(i / 10) * 80, c = i < poor ? RED : INK; g += `<g transform="translate(${x},${y})" fill="none" stroke="${c}"><path d="M0,42H70" stroke-width="7"/><path d="M4,42Q35,2 66,42" stroke-width="6"/><path d="M8,42V60M62,42V60" stroke-width="6"/></g>`; }
  return wrap(g, WHITE);
}
export function river() {
  const d = 'M560,-40C520,120 760,170 720,330S520,520 660,640S960,700 900,940';
  return wrap(`<rect width="${W}" height="${H}" fill="#e4ede3"/>` + line('M720,330C900,300 1080,240 1240,60M660,640C500,650 360,720 180,700M590,60C420,90 300,40 150,120', 34, '#8fc0d4') + line(d, 120, '#8fc0d4') + line(d, 100, '#5b9cb6') + [[640, 130, 62], [722, 300, 8], [596, 470, -28], [730, 676, -58], [904, 800, 4]].map(([x, y, a], i) => `<g transform="translate(${x},${y}) rotate(${a})"><path d="M-130,0H130" stroke="${INK}" stroke-width="30"/><path d="M-130,0H130" stroke="${WHITE}" stroke-width="4" stroke-dasharray="16 12"/><circle r="30" fill="${i === 1 ? RED : INK}" stroke="${WHITE}" stroke-width="7"/></g>`).join(''), '#e4ede3');
}
export function lens() {
  const rand = rng(8), y0 = 668;
  const inner = suspension({ slug: 'lens', span: 2000, tower: 460, under: 170 }).replace(/^<svg[^>]*>|<\/svg>$/g, '');
  return wrap(`<clipPath id="l"><circle cx="760" cy="410" r="300"/></clipPath><g opacity="0.35">${inner}</g><g clip-path="url(#l)"><g transform="translate(-152,-82) scale(1.2)">${inner}</g></g><circle cx="760" cy="410" r="300" fill="none" stroke="${INK}" stroke-width="34"/><path d="M985,640L1190,850" stroke="${INK}" stroke-width="66" stroke-linecap="round"/><path d="M1040,696L1190,850" stroke="${RED}" stroke-width="40" stroke-linecap="round"/>`);
}

/** flat steel arches on stone piers, two decks: the Eads Bridge */
export function eads(b, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, road = 356, xs = [90, 560, 1040, 1510], paint = look.paint ?? INK;
  let ribs = '', posts = '';
  for (let i = 0; i < 3; i++) {
    const a = xs[i] + 40, z = xs[i + 1] - 40, m = (a + z) / 2, foot = 560, crown = road + 62, at = (t) => [(1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * z, (1 - t) ** 2 * foot + 2 * t * (1 - t) * (2 * crown - foot) + t * t * foot];
    ribs += line(`M${a},${foot}Q${m},${2 * crown - foot} ${z},${foot}`, 11, paint) + line(`M${a},${foot + 34}Q${m},${2 * crown - foot + 72} ${z},${foot + 34}`, 11, paint);
    for (let j = 0; j <= 20; j++) { const [x, y] = at(j / 20), y2 = y + 34 + 2 * (j / 20) * (1 - j / 20) * 4; posts += `M${r(x)},${road + 40}V${r(y)}`; if (j < 20) { const [nx, ny] = at((j + 1) / 20); posts += j % 2 ? `M${r(x)},${r(y)}L${r(nx)},${r(ny + 36)}` : `M${r(x)},${r(y2)}L${r(nx)},${r(ny)}`; } }
  }
  return wrap(sun(800, 300, 150, look.sunFill ?? RED) + back(rand, 'city', y0) + sea(rand, y0) + line(posts, 5, paint) + ribs + xs.map((x) => `<path d="M${x - 44},${road + 16}h88l10,${y0 - road}h-108z" fill="#a8977f"/><path d="M${x - 56},590h112v24h-112z" fill="#8a7a64"/>`).join('') + `<path d="M0,${road}H${W}v14H0ZM0,${road + 34}H${W}v14H0Z" fill="${paint}"/>` + line(Array.from({ length: 54 }, (_, i) => `M${i * 30 + 8},${road}v40`).join(''), 4, paint) + boat(800, y0 + 92, 1.05));
}
/** a suspension bridge over a canyon: the Royal Gorge */
export function suspensionGorge(b, look = {}) {
  const rand = rng(seedOf(b.slug)), g = GROUND[look.ground ?? 'desert'], road = 330, xl = 470, xr = 1130, top = 130, paint = look.paint ?? INK;
  let hang = '';
  for (let i = 1; i < 36; i++) { const t = i / 36; hang += `M${r(xl + t * (xr - xl))},${r((1 - t) ** 2 * top + 2 * t * (1 - t) * (2 * (road - 18) - top) + t * t * top)}V${road}`; }
  const tower = (x) => line(`M${x - 15},${road + 60}L${x - 9},${top - 8}M${x + 15},${road + 60}L${x + 9},${top - 8}`, 9, paint) + line([0, 1, 2, 3].map((i) => `M${x - 13},${road + 30 - i * 56}L${x + 11},${road - 26 - i * 56}M${x + 13},${road + 30 - i * 56}L${x - 11},${road - 26 - i * 56}`).join(''), 4, paint);
  return wrap(sun(800, 190, 130, look.sunFill ?? RED) + gorge(rand, g, road + 34, 826, 350) + line(hang, 3, paint) + `<path d="M0,${road}H${W}v14H0Z" fill="${paint}"/>` + tower(xl) + tower(xr) + line(`M130,${road}L${xl},${top}Q800,${2 * (road - 18) - top} ${xr},${top}L1470,${road}`, 9, paint), g.sky);
}
/** a vertical lift bridge, raised */
export function lift(b = { slug: 'lift' }, look = {}) {
  const rand = rng(seedOf(b.slug)), y0 = 668, road = 540, up = 300, x1 = 480, x2 = 1120;
  const tower = (x) => { let w = ''; for (let y = 130; y < y0 - 20; y += 70) w += `M${x - 30},${y}L${x + 30},${y + 70}M${x + 30},${y}L${x - 30},${y + 70}M${x - 30},${y}H${x + 30}`; return line(w, 5, INK) + line(`M${x - 30},120V${y0 + 10}M${x + 30},120V${y0 + 10}`, 13, INK) + `<path d="M${x - 46},104h92v22h-92z" fill="${INK}"/><circle cx="${x}" cy="92" r="26" fill="none" stroke="${INK}" stroke-width="9"/><rect x="${x - 22}" y="430" width="44" height="86" fill="${RED}"/>`; };
  let web = ''; for (let i = 0; i < 10; i++) { const w = (x2 - x1 - 80) / 10, x = x1 + 40 + i * w; web += i % 2 ? `M${r(x)},${up}L${r(x + w)},${up - 84}` : `M${r(x)},${up - 84}L${r(x + w)},${up}`; web += `M${r(x)},${up}V${up - 84}`; }
  return wrap(sun(800, 330, 140, look.sunFill ?? RED) + back(rand, 'city', y0) + sea(rand, y0) + `<path d="M0,${road}H${x1 - 30}v22H0zM${x2 + 30},${road}H${W}v22H${x2 + 30}z" fill="${INK}"/>` + [80, 270, 1330, 1520].map((x) => `<rect x="${x - 12}" y="${road + 18}" width="24" height="${y0 - road - 6}" fill="${INK2}"/>`).join('') + line(`M${x1},100L${x1 + 44},${up - 84}M${x2},100L${x2 - 44},${up - 84}`, 5, INK2) + line(web, 7, INK) + line(`M${x1 + 40},${up - 84}H${x2 - 40}`, 14, INK) + `<path d="M${x1 + 34},${up}H${x2 - 34}v22H${x1 + 34}z" fill="${INK}"/>` + tower(x1) + tower(x2) + sail(800, y0 + 46, 2.9));
}
/** a city from above, its streets and the bridges over its river */
export function city() {
  let blocks = '';
  const inRiver = (x) => 450 + 90 * Math.sin((x + 200) / 330);
  for (let x = -20; x < W; x += 74) for (let y = -20; y < H; y += 60) { const m = inRiver(x + 32); if (y + 50 < m - 78 || y > m + 78) blocks += `<rect x="${x}" y="${y}" width="62" height="48" fill="${(x * 7 + y * 13) % 11 < 2 ? '#bcd3bf' : '#cfdae1'}"/>`; }
  let d = `M-40,${r(inRiver(-40))}`; for (let x = 0; x <= W + 40; x += 40) d += `L${x},${r(inRiver(x))}`;
  const bridges = [128, 350, 572, 794, 1016, 1238, 1460].map((x, i) => `<g transform="translate(${x + 5},${r(inRiver(x + 5))})"><path d="M-13,-92V92M13,-92V92" stroke="${INK}" stroke-width="8" fill="none"/><rect x="-11" y="-92" width="22" height="184" fill="${i === 3 ? RED : '#5d6c79'}"/><path d="M0,-86V86" stroke="${WHITE}" stroke-width="3" stroke-dasharray="14 10"/></g>`).join('');
  return wrap(`<rect width="${W}" height="${H}" fill="#f3f6f8"/>` + blocks + line(d, 132, '#8fc0d4') + line(d, 118, '#5b9cb6') + bridges, '#f3f6f8');
}
/** the old stone and the new concrete: two rows of arches on the coast */
export function coastArches(b = { slug: 'oregon-coast' }) {
  const rand = rng(seedOf(b.slug)), y0 = 668, road = 452, c = '#d9d5cb', dark = '#a8a294';
  const m = 800, a = 470, z = 1130, crown = 208, foot = 640;
  let hang = ''; for (let i = 5; i < 28; i++) { const t = i / 32, x = (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * z, y = (1 - t) ** 2 * foot + 2 * t * (1 - t) * (2 * crown - foot) + t * t * foot; if (y < road - 24) hang += `M${r(x)},${r(y)}V${road}`; }
  let small = ''; for (const x of [40, 180, 320, 1140, 1280, 1420]) small += `M${x + 12},${y0}V570Q${x + 70},470 ${x + 128},570V${y0}Z`;
  return wrap(sun(800, 360, 150) + ridge(rand, y0, 280, '#9dbbb4') + ridge(rand, y0, 130, '#6f9584') + sea(rand, y0) + `<path fill-rule="evenodd" d="M0,${road}H470V${y0 + 8}H0ZM1130,${road}H${W}V${y0 + 8}H1130Z${small}" fill="${c}"/>` + line(hang, 8, c) + line(`M${a},${foot}Q${m},${2 * crown - foot} ${z},${foot}`, 34, c) + line(`M${a},${foot}Q${m},${2 * crown - foot + 34} ${z},${foot}`, 6, dark) + `<path d="M0,${road - 6}H${W}v26H0Z" fill="${c}"/><path d="M0,${road + 20}H${W}v7H0Z" fill="${dark}"/>` + [a, z].map((x) => `<path d="M${x - 30},${road - 70}h60v${y0 - road + 84}h-60z" fill="${c}"/><path d="M${x - 30},${road - 70}h60l-10,-22h-40z" fill="${dark}"/>`).join('') + boat(800, y0 + 92, 1.05));
}
/** no bridge, all of them: a dot for each, the poor ones in red */
export const dots = (pts, { size = 3, alpha = 0.6, box = [800, 450, 860, 820] } = {}) => ({ dots: pts, size, alpha, box });
