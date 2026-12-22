/**
 * Data access layer for BridgeReport.org
 * Reads JSON files from the data/ directory at build time
 *
 * NOTE: This module uses Node.js fs module and is for SERVER-SIDE only.
 * For client components, import formatting functions from '@/lib/format' instead.
 */

import { readFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';

// Re-export formatting utilities for backwards compatibility (server-side only)
export { formatNumber, formatPct, slugify } from './format';
import type {
  NationalSummary,
  StateSummary,
  CitySummary,
  Bridge,
  RankingState,
  RankingBridge,
  CodeLookups,
  SitemapState,
} from '@/types';

// =============================================================================
// PATH UTILITIES
// =============================================================================

/** Base path to data directory */
const DATA_DIR = join(process.cwd(), 'data');

/** Get path to a data file */
function dataPath(...segments: string[]): string {
  return join(DATA_DIR, ...segments);
}

/** Read and parse JSON file, returns null if not found */
function readJson<T>(path: string): T | null {
  try {
    const content = readFileSync(path, 'utf-8');
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

// =============================================================================
// NATIONAL DATA
// =============================================================================

/** Get national summary statistics */
export function getNational(): NationalSummary | null {
  return readJson<NationalSummary>(dataPath('national.json'));
}

// =============================================================================
// STATE DATA
// =============================================================================

/** Get a single state's summary by abbreviation (e.g., "TX", "CA") */
export function getState(abbr: string): StateSummary | null {
  const normalized = abbr.toUpperCase();
  return readJson<StateSummary>(dataPath('states', `${normalized}.json`));
}

/** Get all state summaries */
export function getAllStates(): StateSummary[] {
  const statesDir = dataPath('states');
  const files = readdirSync(statesDir).filter(f => f.endsWith('.json'));

  const states: StateSummary[] = [];
  for (const file of files) {
    const state = readJson<StateSummary>(join(statesDir, file));
    if (state) {
      states.push(state);
    }
  }

  return states.sort((a, b) => a.stateName.localeCompare(b.stateName));
}

/** Get list of all state abbreviations */
export function getAllStateAbbrs(): string[] {
  const statesDir = dataPath('states');
  return readdirSync(statesDir)
    .filter(f => f.endsWith('.json'))
    .map(f => f.replace('.json', ''));
}

// =============================================================================
// BRIDGE DATA
// =============================================================================

/** Permanent redirect target for a bridge that left the inventory and was replaced (scripts/carry_pages.py) */
export function getBridgeRedirect(id: string): string | null {
  const redirects = readJson<Record<string, string>>(dataPath('meta', 'redirects.json'));
  return redirects?.[id] ?? null;
}

/** Record ids of the bridge pages listed in a state's sitemap (scripts/build_records.py) */
export function getSitemapBridgeIds(state: string): string[] {
  const all = readJson<Record<string, string[]>>(dataPath('meta', 'sitemap-bridges.json'));
  return all?.[state.toUpperCase()] ?? [];
}

// =============================================================================
// RANKING DATA
// =============================================================================

/** Ranking types available */
export type RankingType =
  | 'worst_states'
  | 'best_states'
  | 'longest_bridges'
  | 'oldest_bridges'
  | 'most_trafficked'
  | 'worst_condition'
  | 'longest_span'
  | 'historic_bridges';

/** Get state rankings */
export function getStateRanking(type: 'worst_states' | 'best_states'): RankingState[] {
  const data = readJson<RankingState[]>(dataPath('rankings', `${type}.json`));
  return data || [];
}

/** Build facts for the rankings rebuilt from the full inventory (scripts/build_full_rankings.py) */
export interface RankingsMeta {
  records: number;
  with_adt: number;
  traffic_lane_day_max: number;
  traffic_dropped: number;
  historic_total: number;
  historic_dropped: number;
  /** records whose daily count no road that wide can carry */
  traffic_implausible: string[];
  oldest_dropped: number;
  oldest_dropped_by_material: Record<string, number>;
  /** bridges filed for a few years around the round ones */
  year_counts: Record<string, number>;
  /** round years left out of the oldest list */
  oldest_round: number;
}
export function getRankingsMeta(): RankingsMeta | null {
  return readJson<RankingsMeta>(dataPath('rankings', 'rankings_meta.json'));
}

let implausible: Set<string> | null = null;
/** false for placeholder counts and those above what the bridge's lanes can carry */
export function adtHolds(b: { id: string; adt?: number | null }): boolean {
  implausible ??= new Set(getRankingsMeta()?.traffic_implausible ?? []);
  return !!b.adt && b.adt < 999999 && !implausible.has(b.id);
}

/** Get bridge rankings */
export function getBridgeRanking(
  type: 'longest_bridges' | 'oldest_bridges' | 'most_trafficked' | 'worst_condition' | 'longest_span' | 'historic_bridges'
): RankingBridge[] {
  const data = readJson<RankingBridge[]>(dataPath('rankings', `${type}.json`));
  return data || [];
}

/** Get paginated bridge ranking data (for server-side initial load) */
export function getBridgeRankingPaginated(
  type: 'longest_bridges' | 'oldest_bridges' | 'most_trafficked' | 'worst_condition' | 'longest_span' | 'historic_bridges',
  limit: number = 100
): { bridges: RankingBridge[]; total: number } {
  const data = readJson<RankingBridge[]>(dataPath('rankings', `${type}.json`));
  if (!data) return { bridges: [], total: 0 };
  return {
    bridges: data.slice(0, limit),
    total: data.length,
  };
}

/** Get worst condition stats without loading full dataset */
export interface WorstStats {
  total: number;
  rating0: number;
  rating1: number;
  rating2: number;
  rating3: number;
  /** per rating 0..3: filed closed (item 41 K), bypassed by a temporary bridge (E), carrying traffic (A B D P R) */
  closed?: number[];
  temporary?: number[];
  carrying?: number[];
}
export function getWorstConditionStats(): WorstStats {
  // Try to read from a pre-computed stats file first
  const statsPath = dataPath('rankings', 'worst_condition_stats.json');
  const stats = readJson<WorstStats>(statsPath);
  if (stats) return stats;

  // Fall back to computing from full data (only happens once if stats file doesn't exist)
  const data = readJson<RankingBridge[]>(dataPath('rankings', 'worst_condition.json'));
  if (!data) return { total: 0, rating0: 0, rating1: 0, rating2: 0, rating3: 0 };

  return {
    total: data.length,
    rating0: data.filter(b => b.lowestRating === 0).length,
    rating1: data.filter(b => b.lowestRating === 1).length,
    rating2: data.filter(b => b.lowestRating === 2).length,
    rating3: data.filter(b => b.lowestRating === 3).length,
  };
}

// =============================================================================
// METADATA & CODE LOOKUPS
// =============================================================================

/** Get code lookup tables */
export function getMeta(): CodeLookups | null {
  return readJson<CodeLookups>(dataPath('meta', 'all_codes.json'));
}

/** Get sitemap states list */
export function getSitemapStates(): SitemapState[] {
  const data = readJson<SitemapState[]>(dataPath('meta', 'sitemap_states.json'));
  return data || [];
}

// =============================================================================
// FIPS NAME LOOKUPS
// =============================================================================

// Cache for FIPS lookups (loaded once per build)
let countyNames: Record<string, string> | null = null;

/** Get county name from state and county FIPS */
export function getCountyName(state: string, countyFips: string): string | null {
  if (!countyNames) {
    countyNames = readJson<Record<string, string>>(dataPath('meta', 'fips_counties.json')) || {};
  }

  const normalized = state.toUpperCase();
  const normalizedFips = countyFips.padStart(3, '0');
  const key = `${normalized}-${normalizedFips}`;

  return countyNames[key] || null;
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/** Convert state abbreviation to full name */
export function getStateName(abbr: string): string | null {
  const meta = getMeta();
  if (!meta) return null;
  return meta.stateNames[abbr.toUpperCase()] || null;
}

// =============================================================================
// COVERED BRIDGES
// =============================================================================

/** Covered bridge summary for listings */
export interface CoveredBridgeSummary {
  id: string;
  structureNumber: string;
  state: string;
  stateName: string;
  countyFips: string;
  countyName: string | null;
  facilityCarried: string | null;
  featuresIntersected: string | null;
  location: string | null;
  yearBuilt: number | null;
  lengthFt: number | null;
  conditionCategory: string | null;
  lowestRating: number | null;
  historical: string | null;
  historicalName: string | null;
  lat: number | null;
  lon: number | null;
  maxSpanFt: number | null;
  designTypeName: string | null;
  adt: number | null;
}

/** Pre-computed covered bridges data cache */
let coveredBridgesCache: {
  total: number;
  byState: Array<{ state: string; stateName: string; count: number }>;
  bridges: CoveredBridgeSummary[];
} | null = null;

/** Load pre-computed covered bridges data */
function loadCoveredBridgesData(): typeof coveredBridgesCache {
  if (coveredBridgesCache) return coveredBridgesCache;

  const data = readJson<{
    total: number;
    byState: Array<{ state: string; stateName: string; count: number }>;
    bridges: CoveredBridgeSummary[];
  }>(dataPath('rankings', 'covered_bridges.json'));

  if (data) {
    coveredBridgesCache = data;
    return data;
  }

  // Fallback to empty if file doesn't exist
  return { total: 0, byState: [], bridges: [] };
}

/** Get all covered bridges for a state */
export function getCoveredBridgesForState(state: string): CoveredBridgeSummary[] {
  const normalized = state.toUpperCase();
  const data = loadCoveredBridgesData();
  if (!data) return [];

  // Filter bridges for this state
  return data.bridges.filter(b => b.state === normalized);
}

/** Get covered bridge count for a state (faster than loading all) */
export function getCoveredBridgeCountForState(state: string): number {
  const normalized = state.toUpperCase();
  const data = loadCoveredBridgesData();
  if (!data) return 0;

  // Look up in byState array for O(1) lookup
  const stateData = data.byState.find(s => s.state === normalized);
  return stateData?.count || 0;
}

/** Get all covered bridges nationally with counts per state */
export function getAllCoveredBridges(): {
  total: number;
  byState: Array<{ state: string; stateName: string; count: number }>;
  bridges: CoveredBridgeSummary[];
} {
  const data = loadCoveredBridgesData();
  return data || { total: 0, byState: [], bridges: [] };
}

let names_: Record<string, string> | null = null;
/** every state and territory in the inventory by its two letters, with "Washington, D.C." for DC */
export function stateNameMap(): Record<string, string> {
  return (names_ ??= Object.fromEntries(getAllStateAbbrs().map((st) => [st, st === 'DC' ? 'Washington, D.C.' : getStateName(st) ?? st])));
}
