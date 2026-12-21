'use client';

import Link from '@/components/Link';
import { useState } from 'react';
import { STATES } from '@/lib/states';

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
          <nav aria-label="Site" className="hidden md:flex items-center space-x-6">
            <Link
              href="/"
              className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
            >
              Home
            </Link>

            <Link
              href="/rankings"
              className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
            >
              Rankings
            </Link>

            <Link
              href="/covered-bridges"
              className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
            >
              Covered Bridges
            </Link>

            <Link
              href="/bridges-near-me"
              className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
            >
              Near Me
            </Link>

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
          </nav>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
            className="md:hidden p-2 text-ink hover:text-pencil"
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

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-rule">
            <nav className="flex flex-col space-y-3">
              <Link
                href="/"
                className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                href="/rankings"
                className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Rankings
              </Link>
              <Link
                href="/covered-bridges"
                className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Covered Bridges
              </Link>
              <Link
                href="/bridges-near-me"
                className="text-ink text-[17px] font-medium underline decoration-1 underline-offset-4 hover:text-pencil"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Near Me
              </Link>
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
