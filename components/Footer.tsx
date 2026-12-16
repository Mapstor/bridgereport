import Link from 'next/link';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white text-ink border-t-2 border-ink">
      <div className="max-w-[1180px] mx-auto px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* About Section */}
          <div className="md:col-span-2">
            <div className="flex items-center mb-4">
              <span className="font-cond text-[26px] font-bold text-ink">BridgeReport.org</span>
            </div>
            <p className="text-sm text-ink-2 mb-4">
              Condition ratings for America&apos;s 624,193 highway bridges, from the 2025 National Bridge Inventory.
              Explore bridge infrastructure by state, county, or location.
            </p>
            <p className="text-xs text-ink-3">
              Data sourced from the Federal Highway Administration (FHWA) National Bridge Inventory (NBI).
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-cond text-xl font-bold text-ink mb-3">
              Quick Links
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/rankings" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  Bridge Rankings
                </Link>
              </li>
              <li>
                <Link href="/bridges-near-me" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  Bridges Near Me
                </Link>
              </li>
              <li>
                <Link href="/longest-bridges" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  Longest Bridges
                </Link>
              </li>
              <li>
                <Link href="/oldest-bridges" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  Oldest Bridges
                </Link>
              </li>
              <li>
                <Link href="/historic-bridges" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  Historic Bridges
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-cond text-xl font-bold text-ink mb-3">
              Company
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/about" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/methodology" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  Methodology
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil">
                  Contact
                </Link>
              </li>
              <li>
                <a
                  href="https://www.fhwa.dot.gov/bridge/nbi.cfm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm underline decoration-1 underline-offset-2 hover:text-pencil flex items-center"
                >
                  Data Source (FHWA)
                  <svg className="ml-1 h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-8 border-t border-rule">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-ink-3">
              &copy; {currentYear} BridgeReport.org. All rights reserved.
            </p>
            <div className="flex items-center gap-4 text-xs text-ink-3">
              <Link href="/privacy" className="underline decoration-1 underline-offset-2 hover:text-pencil">
                Privacy Policy
              </Link>
              <span className="text-ink-3">|</span>
              <Link href="/terms" className="underline decoration-1 underline-offset-2 hover:text-pencil">
                Terms of Use
              </Link>
            </div>
            <p className="text-xs text-ink-3 text-center md:text-right">
              Bridge inspection data is typically updated every 24 months. Conditions may have changed.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
