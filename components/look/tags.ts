/** Places number tags beside their dots: each in the first free spot around it, inside the frame. */
export interface Tag<T> {
  item: T;
  /** the dot */
  ax: number;
  ay: number;
  /** the middle of the tag */
  x: number;
  y: number;
}

export function placeTags<T>(items: { item: T; x: number; y: number }[], w: number, h: number, R: number): Tag<T>[] {
  const placed: { x: number; y: number }[] = [];
  return items.map(({ item, x: ax, y: ay }) => {
    let best = { x: ax + 1.85 * R, y: ay - 1.85 * R };
    search: for (const d of [2, 3.08, 4.31, 5.69, 7.23]) {
      for (let a = 0; a < 12; a++) {
        const t = -Math.PI / 4 + (a * Math.PI) / 6;
        const x = ax + d * R * Math.cos(t);
        const y = ay + d * R * Math.sin(t);
        if (x < R + 2 || y < R + 2 || x > w - R - 2 || y > h - R - 2) continue;
        if (placed.every((q) => Math.hypot(q.x - x, q.y - y) > 2 * R + 4)) {
          best = { x, y };
          break search;
        }
      }
    }
    placed.push(best);
    return { item, ax, ay, ...best };
  });
}
