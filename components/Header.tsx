'use client';

import Link from '@/components/Link';
import { useState } from 'react';
import { STATES } from '@/lib/states';

// address, label in the bar, label in the phone menu, only on wide screens
const MENU: [string, string, string, boolean?][] = [
  ['/famous-bridges', 'Famous', 'Famous Bridges', true],
  ['/longest-bridges', 'Longest', 'Longest Bridges'],
  ['/types-of-bridges', 'Types', 'Types of Bridges', true],
  ['/covered-bridges', 'Covered Bridges', 'Covered Bridges'],
  ['/rankings', 'Bridges by State', 'Bridges by State'],
  ['/bridges-near-me', 'Near Me', 'Near Me'],
];
/** a plain link to the search page, so it works before any script has loaded */
const Search = ({ className }: { className: string }) => (
  <Link href="/search" aria-label="Search" title="Search" className={`text-ink hover:text-pencil ${className}`}>
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path strokeLinecap="round" d="M15.5 15.5L21 21" />
    </svg>
  </Link>
);

const linkCls = 'text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil';

export default function Header() {
  const [isStatesOpen, setIsStatesOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="bg-white border-b-2 border-ink">
      <div className="max-w-[1180px] mx-auto px-6">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="font-cond text-[26px] font-bold text-ink no-underline">
            BridgeReport.org
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Site" className="hidden md:flex items-center space-x-4 whitespace-nowrap lg:space-x-6">
            {MENU.map(([href, label, , wide]) => (
              <Link key={href} href={href} className={`${linkCls} ${wide ? 'hidden lg:inline' : ''}`}>
                {label === 'Covered Bridges' ? <>Covered<span className="hidden lg:inline"> Bridges</span></> : label}
              </Link>
            ))}

            {/* States Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsStatesOpen(!isStatesOpen)}
                onBlur={() => setTimeout(() => setIsStatesOpen(false), 150)}
                aria-expanded={isStatesOpen}
                className="flex items-center text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
              >
                States
                <svg
                  className={`ml-1 h-4 w-4 transition-transform ${isStatesOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isStatesOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border-2 border-ink py-2 z-50 max-h-96 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-1 px-2">
                    {STATES.map((state) => (
                      <Link
                        key={state.abbr}
                        href={`/state/${state.abbr.toLowerCase()}`}
                        className="px-3 py-1.5 text-sm text-ink hover:text-pencil hover:underline"
                      >
                        {state.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <Search className="-mr-2 p-2" />
          </nav>

          {/* Search and menu on a phone */}
          <div className="flex items-center gap-1 md:hidden">
          <Search className="p-2.5" />
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
            className="p-2.5 -mr-2 text-ink hover:text-pencil"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-rule">
            <nav className="flex flex-col space-y-3">
              {MENU.map(([href, , label]) => (
                <Link key={href} href={href} className={linkCls} onClick={() => setIsMobileMenuOpen(false)}>
                  {label}
                </Link>
              ))}
              <div className="pt-2 border-t border-rule">
                <p className="text-sm font-semibold text-ink mb-2">States</p>
                <div className="grid grid-cols-2 gap-1 max-h-64 overflow-y-auto">
                  {STATES.map((state) => (
                    <Link
                      key={state.abbr}
                      href={`/state/${state.abbr.toLowerCase()}`}
                      className="text-sm text-ink underline decoration-1 hover:text-pencil py-1"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {state.name}
                    </Link>
                  ))}
                </div>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
