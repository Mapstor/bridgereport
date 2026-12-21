'use client';

import { useState, useMemo } from 'react';
import Link from '@/components/Link';
import { useRouter } from 'next/navigation';
import ConditionBadge from './ConditionBadge';
import { formatNumber } from '@/lib/format';
import type { BridgeSlim, ConditionCategory } from '@/types';

type SortField = 'condition' | 'yearBuilt' | 'adt' | 'lengthFt' | 'material';
type SortDirection = 'asc' | 'desc';

interface CountyBridgeTableProps {
  bridges: BridgeSlim[];
  state: string;
  defaultSort?: SortField;
  /** Cap initial server-rendered rows to keep HTML payload manageable on large cities
   * (Houston has 2,428 bridges → 3MB HTML uncapped). Users can expand client-side. */
  initialDisplayCount?: number;
  /** When provided alongside `totalCount > bridges.length`, the "Show all" button
   * fetches /api/cities/{state}/{slug}/bridges instead of relying on client-side
   * data already shipped. This means the initial RSC payload only ships the visible
   * 100 bridges, dramatically reducing transfer size for big cities. */
  slug?: string;
  totalCount?: number;
}

// Convert condition to numeric value for sorting (poor = 1, fair = 2, good = 3)
function conditionToNumber(condition: ConditionCategory | null): number {
  if (condition === 'poor') return 1;
  if (condition === 'fair') return 2;
  if (condition === 'good') return 3;
  return 0; // null/unknown
}

export default function CountyBridgeTable({
  bridges: initialBridges,
  state,
  defaultSort = 'condition',
  initialDisplayCount = 100,
  slug,
  totalCount,
}: CountyBridgeTableProps) {
  const [sortField, setSortField] = useState<SortField>(defaultSort);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [allBridges, setAllBridges] = useState<BridgeSlim[] | null>(null);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);

  // Effective bridges in scope for sort/render. After lazy-fetch, replaces initial.
  const bridges = allBridges ?? initialBridges;
  // True total available — may be > initialBridges.length when caller did the slice.
  const knownTotal = totalCount ?? bridges.length;

  async function handleShowAll() {
    if (loading) return;
    // If we have everything client-side already, just expand display.
    if (!slug || initialBridges.length >= knownTotal) {
      setAllBridges(initialBridges);
      return;
    }
    setLoading(true);
    setFetchError(false);
    try {
      const res = await fetch(`/api/cities/${state.toLowerCase()}/${slug}/bridges`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { bridges: BridgeSlim[] };
      setAllBridges(data.bridges);
    } catch {
      setFetchError(true);
    } finally {
      setLoading(false);
    }
  }

  const sortedBridges = useMemo(() => {
    return [...bridges].sort((a, b) => {
      let comparison = 0;

      switch (sortField) {
        case 'condition':
          comparison = conditionToNumber(a.conditionCategory) - conditionToNumber(b.conditionCategory);
          break;
        case 'yearBuilt':
          comparison = (a.yearBuilt ?? 9999) - (b.yearBuilt ?? 9999);
          break;
        case 'adt':
          comparison = (a.adt ?? 0) - (b.adt ?? 0);
          break;
        case 'lengthFt':
          comparison = (a.lengthFt ?? 0) - (b.lengthFt ?? 0);
          break;
        case 'material':
          comparison = (a.materialName ?? '').localeCompare(b.materialName ?? '');
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [bridges, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Toggle direction if same field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new field with appropriate default direction
      setSortField(field);
      // Condition: worst first (asc), ADT/Length: highest first (desc), Year: oldest first (asc)
      setSortDirection(field === 'adt' || field === 'lengthFt' ? 'desc' : 'asc');
    }
  };

  const SortHeader = ({ field, label, align = 'left' }: { field: SortField; label: string; align?: 'left' | 'right' }) => {
    const isActive = sortField === field;
    return (
      <th
        className={`px-4 py-3 text-[15px] font-semibold cursor-pointer hover:bg-[#f5f7f9] select-none ${
          align === 'right' ? 'text-right' : 'text-left'
        } ${isActive ? 'text-pencil' : 'text-ink'}`}
        onClick={() => handleSort(field)}
      >
        <span className="inline-flex items-center gap-1">
          {label}
          {isActive && (
            <span className="text-pencil">
              {sortDirection === 'asc' ? '↑' : '↓'}
            </span>
          )}
        </span>
      </th>
    );
  };

  if (bridges.length === 0) {
    return (
      <div className="py-8 text-center text-ink-2">
        No bridges found in this county.
      </div>
    );
  }

  // If lazy-fetch loaded everything, show the full sorted set. Otherwise show the
  // initial slice the caller passed (already capped to ~100 server-side).
  const fullyLoaded = allBridges !== null;
  const visibleBridges = fullyLoaded ? sortedBridges : sortedBridges.slice(0, initialDisplayCount);
  const hiddenCount = knownTotal - visibleBridges.length;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="border-b-2 border-ink">
          <tr>
            <th className="px-4 py-3 text-[15px] font-semibold text-ink">
              Bridge
            </th>
            <SortHeader field="condition" label="Condition" />
            <SortHeader field="yearBuilt" label="Year" />
            <SortHeader field="material" label="Material" />
            <SortHeader field="lengthFt" label="Length" align="right" />
            <SortHeader field="adt" label="ADT" align="right" />
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {visibleBridges.map((bridge) => (
            <tr
              key={bridge.id}
              className={(bridge as BridgeSlim & { hasPage?: boolean }).hasPage === false ? undefined : 'cursor-pointer hover:bg-[#f5f7f9]'}
              onClick={
                (bridge as BridgeSlim & { hasPage?: boolean }).hasPage === false
                  ? undefined
                  : (e) => {
                      if ((e.target as HTMLElement).closest('a')) return;
                      router.push(`/bridge/${state.toLowerCase()}/${encodeURIComponent(bridge.id)}`);
                    }
              }
            >
              <td className="px-4 py-3">
                {(bridge as BridgeSlim & { hasPage?: boolean }).hasPage === false ? (
                  <div>
                    <p className="text-sm font-medium text-ink">{bridge.facilityCarried || 'Unknown Road'}</p>
                    <p className="text-xs text-ink-2">over {bridge.featuresIntersected || 'Unknown'}</p>
                  {bridge.location && <p className="mt-0.5 text-xs text-ink-3">{bridge.location}</p>}
                  </div>
                ) : (
                  <Link href={`/bridge/${state.toLowerCase()}/${encodeURIComponent(bridge.id)}`} className="group">
                    <p className="text-sm font-medium text-ink underline decoration-1 underline-offset-2 group-hover:text-pencil">{bridge.facilityCarried || 'Unknown Road'}</p>
                    <p className="text-xs text-ink-2">over {bridge.featuresIntersected || 'Unknown'}</p>
                  {bridge.location && <p className="mt-0.5 text-xs text-ink-3">{bridge.location}</p>}
                  </Link>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <ConditionBadge condition={bridge.conditionCategory} size="sm" />
                  {bridge.lowestRating !== null && (
                    <span className="text-xs text-ink-3">
                      ({bridge.lowestRating})
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 text-[15px] tabular-nums text-ink">
                {bridge.yearBuilt || '—'}
              </td>
              <td className="px-4 py-3 text-[15px] text-ink-2">
                {bridge.materialName || '—'}
              </td>
              <td className="px-4 py-3 text-right text-[15px] tabular-nums text-ink">
                {bridge.lengthFt ? `${formatNumber(Math.round(bridge.lengthFt))} ft` : '—'}
              </td>
              <td className="px-4 py-3 text-right text-[15px] tabular-nums text-ink">
                {bridge.adt ? formatNumber(bridge.adt) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {hiddenCount > 0 ? (
        <div className="px-4 py-3 border-t border-rule flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-ink-2">
            Showing {formatNumber(visibleBridges.length)} of {formatNumber(knownTotal)} bridges
            {fetchError && (
              <span className="ml-2 text-pencil">· Failed to load — retry?</span>
            )}
          </span>
          <button
            type="button"
            onClick={handleShowAll}
            disabled={loading}
            className="font-cond text-lg font-bold text-ink underline decoration-1 underline-offset-2 hover:text-pencil disabled:text-ink-3 disabled:cursor-wait"
          >
            {loading ? 'Loading…' : `Show all ${formatNumber(knownTotal)} →`}
          </button>
        </div>
      ) : (
        <div className="px-4 py-2 text-xs text-ink-3 border-t border-rule">
          Showing {formatNumber(knownTotal)} bridges. Click column headers to sort.
        </div>
      )}
    </div>
  );
}
