import 'server-only';
import fs from 'fs';
import path from 'path';

// Albers equal-area conic for the contiguous US, scaled so the lower 48 are 1000 units wide.
// Used at build time to draw SVG maps (no tiles, no client JavaScript).

type LonLat = [number, number];

const R = Math.PI / 180;
const LON0 = -96;
const LAT0 = 37.5;
const P1 = 29.5;
const P2 = 45.5;
const N = (Math.sin(P1 * R) + Math.sin(P2 * R)) / 2;
const C = Math.cos(P1 * R) ** 2 + 2 * N * Math.sin(P1 * R);
const rho = (lat: number) => Math.sqrt(C - 2 * N * Math.sin(lat * R)) / N;
const RHO0 = rho(LAT0);

function albersRaw(lon: number, lat: number): [number, number] {
  const th = N * (lon - LON0) * R;
  const rh = rho(lat);
  return [rh * Math.sin(th), RHO0 - rh * Math.cos(th)];
}

// Douglas-Peucker on an open polyline
function dp(pts: [number, number][], eps: number): [number, number][] {
  if (pts.length < 3) return pts;
  const [x1, y1] = pts[0];
  const [x2, y2] = pts[pts.length - 1];
  const den = Math.hypot(y2 - y1, x2 - x1) || 1e-12;
  let dmax = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const d = Math.abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1) / den;
    if (d > dmax) {
      dmax = d;
      idx = i;
    }
  }
  if (dmax > eps) return [...dp(pts.slice(0, idx + 1), eps).slice(0, -1), ...dp(pts.slice(idx), eps)];
  return [pts[0], pts[pts.length - 1]];
}

function simplifyRing(ring: [number, number][], eps: number) {
  const m = Math.floor(ring.length / 2);
  return [...dp(ring.slice(0, m + 1), eps).slice(0, -1), ...dp(ring.slice(m), eps)];
}

const toPath = (rings: [number, number][][], digits = 0) =>
  rings
    .filter((r) => r.length >= 3)
    .map((r) => 'M' + r.map(([x, y]) => `${x.toFixed(digits)},${y.toFixed(digits)}`).join('L') + 'Z')
    .join('');

export interface UsMap {
  width: number;
  height: number;
  statesPath: string;
  project: (lon: number, lat: number) => [number, number];
}

let usMap: UsMap | null = null;

export function getUsMap(): UsMap {
  if (usMap) return usMap;
  const geo = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'geo', 'us-states.json'), 'utf-8'));
  const feats = geo.features.filter(
    (f: { properties: { name: string } }) => !['Alaska', 'Hawaii', 'Puerto Rico'].includes(f.properties.name)
  );
  const rings: LonLat[][] = [];
  for (const f of feats) {
    const g = f.geometry;
    if (g.type === 'Polygon') rings.push(g.coordinates[0]);
    else for (const poly of g.coordinates) rings.push(poly[0]);
  }
  let minx = Infinity, maxx = -Infinity, maxy = -Infinity, miny = Infinity;
  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      const [x, y] = albersRaw(lon, lat);
      minx = Math.min(minx, x); maxx = Math.max(maxx, x);
      miny = Math.min(miny, y); maxy = Math.max(maxy, y);
    }
  }
  const s = 1000 / (maxx - minx);
  const project = (lon: number, lat: number): [number, number] => {
    const [x, y] = albersRaw(lon, lat);
    return [(x - minx) * s, (maxy - y) * s];
  };
  const projected = rings.map((ring) => simplifyRing(ring.map(([lon, lat]) => project(lon, lat)), 0.7));
  usMap = { width: 1000, height: Math.round((maxy - miny) * s), statesPath: toPath(projected), project };
  return usMap;
}

/** Natural Earth land clipped to a region (data/geo/*.json), projected into the US map's units. */
export function getRegionLand(file: string) {
  const { project } = getUsMap();
  const geo = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'geo', file), 'utf-8'));
  const [w, s, e, n] = geo.bbox as [number, number, number, number];
  const [x0, y1] = project(w, s);
  const [x1, y0] = project(e, n);
  const [xa] = project(w, n);
  const [xb, yb] = project(e, s);
  const left = Math.min(x0, xa);
  const right = Math.max(x1, xb);
  const top = Math.min(y0, project(w, n)[1]);
  const bottom = Math.max(y1, yb);
  const rings = (geo.rings as LonLat[][]).map((r) => r.map(([lon, lat]) => project(lon, lat)));
  return {
    viewBox: [left, top, right - left, bottom - top].map((v) => +v.toFixed(2)).join(' '),
    landPath: toPath(rings, 2),
  };
}

/** Each state outline as an SVG path in a given projection (for clickable overlays). */
export function statePaths(project: (lon: number, lat: number) => [number, number], eps = 0.8, only?: (name: string) => boolean) {
  const geo = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'geo', 'us-states.json'), 'utf-8'));
  const out: { name: string; d: string }[] = [];
  for (const f of geo.features as { properties: { name: string }; geometry: { type: string; coordinates: unknown } }[]) {
    if (only && !only(f.properties.name)) continue;
    const g = f.geometry;
    const polys = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as LonLat[][][];
    const rings = polys.map((p) => simplifyRing(p[0].map(([lon, lat]) => project(lon, lat)), eps));
    out.push({ name: f.properties.name, d: toPath(rings, 1) });
  }
  return out;
}
