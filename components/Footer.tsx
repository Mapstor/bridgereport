import Link from '@/components/Link';
import { STATES } from '@/lib/states';

const LISTS = [
  ['/us-bridge-statistics', 'US bridge statistics'],
  ['/rankings', 'Number of bridges by state'],
  ['/famous-bridges', 'Famous bridges'],
  ['/compare-bridges', 'Compare two bridges'],
  ['/longest-bridges', 'Longest bridges'],
  ['/tallest-bridges', 'Tallest bridges'],
  ['/longest-span-bridges', 'Longest suspension bridges'],
  ['/scariest-bridges', 'Scariest bridges'],
  ['/most-trafficked-bridges', 'Busiest bridges'],
  ['/worst-condition-bridges', 'Worst bridges'],
  ['/oldest-bridges', 'Oldest bridges'],
  ['/historic-bridges', 'Historic bridges'],
  ['/covered-bridges', 'Covered bridges'],
  ['/rivers', 'Bridges by river'],
  ['/florida-keys-bridges', 'Florida Keys bridges'],
  ['/types-of-bridges', 'Types of bridges'],
  ['/cities-with-the-most-bridges', 'Cities with the most bridges'],
  ['/bridges-near-me', 'Bridges near me'],
];

const SITE_PAGES = [
  ['/about', 'About'],
  ['/national-bridge-inventory', 'National Bridge Inventory'],
  ['/methodology', 'Bridge condition ratings'],
  ['/contact', 'Contact'],
  ['/privacy', 'Privacy policy'],
  ['/terms', 'Terms of use'],
];

const linkCls = 'underline decoration-1 underline-offset-2 hover:text-pencil';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white text-ink border-t-2 border-ink">
      <div className="max-w-[1180px] mx-auto px-6 py-10">
        <div className="grid grid-cols-1 gap-x-10 gap-y-9 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <h2 className="m-0 mb-3 font-cond text-xl font-bold">Bridges by state</h2>
            <ul className="m-0 grid list-none grid-cols-2 gap-x-5 gap-y-1.5 p-0 text-[15px] sm:grid-cols-3 lg:grid-cols-4">
              {STATES.map((st) => (
                <li key={st.abbr}>
                  <Link href={`/state/${st.abbr.toLowerCase()}`} className={linkCls}>{st.abbr === 'DC' ? 'Washington, D.C.' : st.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="m-0 mb-3 font-cond text-xl font-bold">National lists</h2>
            <ul className="m-0 list-none space-y-1.5 p-0 text-[15px]">
              {LISTS.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className={linkCls}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="m-0 mb-3 font-cond text-xl font-bold">This site</h2>
            <ul className="m-0 list-none space-y-1.5 p-0 text-[15px]">
              {SITE_PAGES.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className={linkCls}>{label}</Link>
                </li>
              ))}
              <li>
                <a href="https://www.fhwa.dot.gov/bridge/nbi.cfm" target="_blank" rel="noopener noreferrer" className={linkCls}>Data source: FHWA</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 border-t border-rule pt-6 text-[14px] leading-snug text-ink-3 md:flex-row md:justify-between md:gap-10">
          <p className="m-0 max-w-[640px]">
            BridgeReport.org: condition ratings for America&apos;s 624,193 highway bridges, from the Federal Highway Administration&apos;s 2025 National Bridge
            Inventory. Most bridges are inspected every 24 months, so conditions may have changed.
          </p>
          <p className="m-0 whitespace-nowrap">&copy; {currentYear} BridgeReport.org</p>
        </div>
      </div>
    </footer>
  );
}
