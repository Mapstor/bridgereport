import 'server-only';
import fs from 'fs';
import path from 'path';

// Projection parameters for the "every bridge" maps rendered by scripts/render_ink_maps.py.
// project() returns CSS pixels in the image's own frame, so SVG marks land on the right dots.

export interface InkMapMeta {
  key: string; // image name in public/maps
  w: number;
  h: number;
  mapped: number;
  poor: number;
  project: (lon: number, lat: number) => [number, number];
}

interface Raw {
  w: number;
  h: number;
  pad: number;
  s: number;
  minx: number;
  maxy: number;
  lon0: number;
  lat0: number;
  p1: number;
  p2: number;
  mapped: number;
  poor: number;
}

let all: Record<string, Raw> | null = null;

export function getInkMap(code: string): InkMapMeta | null {
  if (!all) all = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'geo', 'inkmaps.json'), 'utf-8'));
  const m = all![code.toUpperCase()];
  if (!m) return null;
  const R = Math.PI / 180;
  const n = (Math.sin(m.p1 * R) + Math.sin(m.p2 * R)) / 2;
  const c = Math.cos(m.p1 * R) ** 2 + 2 * n * Math.sin(m.p1 * R);
  const rho = (lat: number) => Math.sqrt(c - 2 * n * Math.sin(lat * R)) / n;
  const rho0 = rho(m.lat0);
  const ak = code.toUpperCase() === 'AK';
  const project = (lon: number, lat: number): [number, number] => {
    const l = ak && lon > 0 ? lon - 360 : lon;
    const th = n * (l - m.lon0) * R;
    const rh = rho(lat);
    const x = rh * Math.sin(th);
    const y = rho0 - rh * Math.cos(th);
    return [m.pad + (x - m.minx) * m.s, m.pad + (m.maxy - y) * m.s];
  };
  return { key: code.toLowerCase(), w: m.w, h: m.h, mapped: m.mapped, poor: m.poor, project };
}
