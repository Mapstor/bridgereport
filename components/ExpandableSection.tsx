'use client';

import { useState } from 'react';

interface ExpandableSectionProps {
  visibleCount: number;
  totalCount: number;
  children: React.ReactNode;
  label?: string;
}

export default function ExpandableSection({
  visibleCount,
  totalCount,
  children,
  label = 'bridges',
}: ExpandableSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const hiddenCount = totalCount - visibleCount;
  const needsExpansion = hiddenCount > 0;

  return (
    <div>
      <div className={!expanded && needsExpansion ? 'worst-bridges-collapsed' : undefined}>
        {children}
      </div>
      {needsExpansion && !expanded && (
        <div className="mt-4">
          <button
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-2 border-2 border-ink bg-ink px-5 py-2.5 font-cond text-xl font-bold text-white hover:border-pencil hover:bg-pencil"
          >
            Show all {totalCount} {label}
            <span className="text-sm font-normal text-white/80">({hiddenCount} more)</span>
          </button>
        </div>
      )}
      <style>{`
        .worst-bridges-collapsed tbody tr:nth-child(n+${visibleCount + 1}) {
          display: none;
        }
      `}</style>
    </div>
  );
}
