'use client';

import type { ReactNode } from 'react';

// The state header map is a picture; people click it expecting to explore. A click anywhere
// except on a ringed bridge (those are links) scrolls to the searchable map further down.
export default function MapJump({ to, children }: { to: string; children: ReactNode }) {
  return (
    <div
      className="cursor-pointer"
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a')) return;
        document.getElementById(to)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.replaceState(null, '', `#${to}`);
      }}
    >
      {children}
    </div>
  );
}
