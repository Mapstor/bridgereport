import 'server-only';
import { readFileSync } from 'fs';
import { join } from 'path';
import { crossing, type Crossing, type Raw } from './state-lists';
import { typeUrl, type TypeSlug } from './type-data';

// Every design the inventory knows, counted (data/types.json from scripts/build_topics.py),
// and the families people sort bridges into.

export interface DesignStats {
  code: string;
  n: number;
  poor: number;
  /** medians, feet */
  length: number | null;
  span: number | null;
  /** average year built of those standing */
  year: number | null;
  periods: number[];
  /** longest spans, whole crossings */
  top: Crossing[];
}

export interface Family extends Omit<DesignStats, 'code' | 'length' | 'span' | 'year'> {
  key: string;
  designs: DesignStats[];
}

export const FAMILIES: Record<string, string[]> = {
  beam: ['Stringer/Multi-beam or Girder', 'Slab', 'Box Beam - Multiple', 'Tee Beam', 'Channel Beam', 'Box Beam - Single/Spread', 'Girder and Floorbeam', 'Segmental Box Girder', 'Orthotropic'],
  culvert: ['Culvert'],
  truss: ['Truss - Thru', 'Truss - Deck'],
  arch: ['Arch - Deck', 'Arch - Thru'],
  frame: ['Frame'],
  movable: ['Movable - Bascule', 'Movable - Lift', 'Movable - Swing'],
  suspension: ['Suspension'],
  stayed: ['Cable-Stayed'],
};

/** families with a page of their own */
export const FAMILY_PAGE: Record<string, TypeSlug> = { beam: 'beam', truss: 'truss', arch: 'arch', suspension: 'suspension', stayed: 'cable-stayed', movable: 'drawbridge' };

/** the page that explains a design */
export const typePath = (design: string | null | undefined): string | null => {
  const f = Object.entries(FAMILIES).find(([, l]) => l.includes(design ?? ''))?.[0];
  if (!f) return null;
  if (design === 'Movable - Swing') return typeUrl('swing');
  return FAMILY_PAGE[f] ? typeUrl(FAMILY_PAGE[f]) : `/types-of-bridges#${f}`;
};

let data: { total: number; periods: [number, number][]; designs: Map<string, DesignStats> } | null = null;

export function bridgeTypes() {
  if (!data) {
    const j = JSON.parse(readFileSync(join(process.cwd(), 'data', 'types.json'), 'utf-8')) as {
      total: number;
      periods: [number, number][];
      types: Record<string, { n: number; poor: number; length: number | null; span: number | null; year: number | null; periods: number[]; top: Raw[] }>;
    };
    data = {
      total: j.total,
      periods: j.periods,
      designs: new Map(Object.entries(j.types).map(([code, v]) => [code, { code, ...v, top: v.top.map(crossing).sort((a, b) => (b.maxSpanFt ?? 0) - (a.maxSpanFt ?? 0)) }])),
    };
  }
  return data;
}

export function family(key: string): Family {
  const designs = FAMILIES[key].map((c) => bridgeTypes().designs.get(c)).filter((d): d is DesignStats => !!d);
  const top = designs.flatMap((d) => d.top).sort((a, b) => (b.maxSpanFt ?? 0) - (a.maxSpanFt ?? 0));
  return {
    key,
    designs,
    n: designs.reduce((a, d) => a + d.n, 0),
    poor: designs.reduce((a, d) => a + d.poor, 0),
    periods: bridgeTypes().periods.map((_, i) => designs.reduce((a, d) => a + d.periods[i], 0)),
    top: top.filter((b, i) => top.findIndex((x) => x.id === b.id) === i),
  };
}
