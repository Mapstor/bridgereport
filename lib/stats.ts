import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';

// National figures from scripts/build_stats.py.

/** label, bridges, of them poor, closed, crossings a day, median year built, miles */
export type StatRow = [string | number, number, number, number, number, number | null, number];
type Three = { good: number; fair: number; poor: number };

export interface Stats extends Three {
  year: number;
  total: number;
  miles: number;
  medianFt: number;
  deckSqMi: number;
  /** percent of deck area and of crossings */
  area: Three;
  crossed: Three;
  crossings: number;
  overPoor: number;
  trucks: number;
  top1: number;
  medianAdt: number;
  age: number;
  medianYear: number;
  over50: number;
  over100: number;
  since2015: number;
  /** built in a year, on average over the ten years to two years before the release */
  perYear: number;
  rebuilt: number;
  poorOpen: number;
  posted: number;
  closed: number;
  /** filed as toll bridges; on toll roads */
  toll: number;
  tollRoad: number;
  oneLane: number;
  walk: number;
  under: Record<'water' | 'road' | 'rail' | 'other', number>;
  register: number;
  scour: number;
  freq: Record<'12' | '24' | '48', number>;
  /** percent rated poor among those inspected every 12 months */
  poor12: number;
  /** on Interstates, built in the 1960s */
  interstate60s: number;
  span1000: number;
  decades: StatRow[];
  owners: StatRow[];
  roads: StatRow[];
  materials: StatRow[];
  lengths: StatRow[];
  volumes: StatRow[];
}

let data: Stats | null = null;
export const usStats = (): Stats => (data ??= JSON.parse(readFileSync(join(process.cwd(), 'data', 'stats.json'), 'utf-8')) as Stats);
