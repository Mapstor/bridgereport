import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { getRecord } from './records';

// Bridges the inventory files as several records end to end (data/curated/sections.json).

interface Section {
  name: string;
  /** length of the whole crossing: the records of the longer line added up */
  lengthFt: number;
  /** records along that line */
  parts: number;
}

let lines: Map<string, { name: string; lines: string[][] }> | null = null;

export function wholeBridge(id: string): Section | null {
  if (!lines) {
    lines = new Map();
    for (const c of JSON.parse(readFileSync(join(process.cwd(), 'data', 'curated', 'sections.json'), 'utf-8')).crossings as { name: string; lines: string[][] }[]) {
      for (const l of c.lines) for (const i of l) lines.set(i, c);
    }
  }
  const c = lines.get(id);
  if (!c) return null;
  const sums = c.lines.map((l) => ({ ft: l.reduce((a, i) => a + (getRecord(i)?.lengthFt ?? 0), 0), n: l.length }));
  const best = sums.reduce((a, b) => (b.ft > a.ft ? b : a));
  return { name: c.name, lengthFt: best.ft, parts: best.n };
}
