// Hundreds of linked dots as plain markup, in at most two dozen waves. As React elements with an
// animation each they doubled the page's weight and kept a phone busy for over a second
// (measured on /oldest-bridges, 2026-12-22).
export interface Dot {
  href: string;
  title: string;
  cx: number;
  cy: number;
  r: number;
  fill?: string;
  opacity?: number;
}

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;').replace(/"/g, '&quot;');
export const RED = { fill: '#c62828', opacity: 0.95 };
const num = (v: number) => String(Math.round(v * 10) / 10);

/** single quotes: the markup is in the page twice, the second time inside a string */
export const dotMarkup = (dots: Dot[]): string =>
  dots.map((d) => `<a href='${esc(d.href)}'><title>${esc(d.title)}</title><circle cx='${num(d.cx)}' cy='${num(d.cy)}' r='${num(d.r)}'${d.fill ? ` fill='${d.fill}'` : ''}${d.opacity ? ` fill-opacity='${d.opacity}'` : ''}/></a>`).join('');

/** dots that arrive together; `at` runs from 0 to 1, the order of the dots inside the drawing is kept */
export function waves<T>(dots: T[], at: (d: T) => number, most = 24): { at: number; dots: T[] }[] {
  const by = new Map<number, T[]>();
  for (const d of dots) {
    const k = Math.min(most - 1, Math.max(0, Math.floor(at(d) * most)));
    const l = by.get(k);
    if (l) l.push(d);
    else by.set(k, [d]);
  }
  return [...by].map(([k, l]) => ({ at: k / most, dots: l }));
}
