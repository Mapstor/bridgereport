'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { bridgePath } from '@/lib/urls';
import RangePlan from '@/components/look/RangePlan';
import s from '@/components/look/look.module.css';
import type { Found, FoundBridge, Place } from '@/lib/near-types';

const FinderMap = dynamic(() => import('./FinderMap'), { ssr: false, loading: () => <div className="h-[420px] bg-[#f5f7f9]" /> });

type Tab = 'known' | 'near' | 'historic' | 'covered' | 'poor';
const TABS: Record<Tab, string> = { known: 'Well known', near: 'Nearest 50', historic: 'Historic', covered: 'Covered', poor: 'Rated poor' };
const ORDER: Record<string, Tab[]> = {
  known: ['known', 'near', 'covered', 'historic', 'poor'],
  covered: ['covered', 'historic', 'known', 'near'],
  historic: ['historic', 'covered', 'known', 'near'],
};
const COND = ['Poor', 'Fair', 'Good'];

function miles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
const far = (d: number) => (d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString('en-US'));
const milesText = (d: number) => `${far(d)} ${far(d) === '1.0' ? 'mile' : 'miles'}`;
const the = (n: string) => (/^(the |[A-Z]{1,3}-?\d|\d)/i.test(n) || / over /.test(n) ? n : `the ${n}`);

// Type a city or ZIP code, use the phone's position, or press the map: the best-known bridges
// around, the 50 nearest, and the covered, historic and poor ones.
export default function Finder({ lead = 'known', stateNames }: { lead?: 'known' | 'covered' | 'historic'; stateNames: Record<string, string> }) {
  const [q, setQ] = useState('');
  const [options, setOptions] = useState<Place[]>([]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [found, setFound] = useState<Found | null>(null);
  const [tab, setTab] = useState<Tab>(lead);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const typed = useRef('');
  const optionsFor = useRef('');
  const results = useRef<HTMLDivElement>(null);

  const search = useCallback((p: Place, typed: boolean) => {
    setPlace(p);
    setOpen(false);
    setNote('');
    setBusy(true);
    if (typed) setQ(p.label);
    // only a typed place goes into the address: a position does not
    window.history.replaceState(null, '', typed ? `?place=${encodeURIComponent(p.label)}` : window.location.pathname);
    fetch(`/api/near?lat=${p.lat.toFixed(2)}&lon=${p.lon.toFixed(2)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((f: Found) => {
        setFound(f);
        setTimeout(() => results.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
      })
      .catch(() => setNote('The search did not go through. Please try again.'))
      .finally(() => setBusy(false));
  }, []);

  const suggest = useCallback(async (text: string): Promise<Place[]> => {
    if (text.trim().length < 2) return [];
    const r = await fetch(`/api/places?q=${encodeURIComponent(text.trim())}`);
    return r.ok ? r.json() : [];
  }, []);

  // a shared link: ?place=Houston, TX
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('place');
    if (!p) return;
    setQ(p);
    suggest(p).then((l) => l[0] && search(l[0], true)).catch(() => {});
  }, [search, suggest]);

  const type = (text: string) => {
    setQ(text);
    setActive(0);
    typed.current = text;
    window.setTimeout(() => {
      if (typed.current !== text) return; // still typing
      suggest(text)
        .then((l) => {
          if (typed.current !== text) return;
          optionsFor.current = text;
          setOptions(l);
          setOpen(l.length > 0);
        })
        .catch(() => {});
    }, 130);
  };

  const go = async () => {
    const l = optionsFor.current === q && options.length ? options : await suggest(q).catch(() => []);
    typed.current = '';
    if (l.length) search(l[Math.min(active, l.length - 1)], true);
    else setNote(q.trim() ? `No city or ZIP code found for “${q.trim()}”. Try a nearby city, or press the map.` : 'Type a city or ZIP code first.');
  };

  const locate = () => {
    if (!navigator.geolocation) return setNote('This browser does not share a position. Type a city or ZIP code instead.');
    setBusy(true);
    setNote('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setQ('');
        search({ label: '', lat: coords.latitude, lon: coords.longitude }, false);
      },
      (e) => {
        setBusy(false);
        setNote(e.code === e.PERMISSION_DENIED ? 'Your browser did not share a position. Type a city or ZIP code instead.' : 'No position came back. Type a city or ZIP code instead.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const byDistance = useMemo(() => {
    if (!found || !place) return [];
    const l = found[tab].map((b) => ({ ...b, d: miles(place.lat, place.lon, b.lat, b.lon) }));
    return tab === 'known' ? l : l.sort((a, b) => a.d - b.d);
  }, [found, place, tab]);
  const first = byDistance[0];
  const near = place?.label ? place.label : 'you';
  const abroad = found && !found.near.length;

  return (
    <div className="flex flex-col gap-5">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className="flex max-w-[820px] flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="relative flex-1">
          <label htmlFor="finder-place" className="mb-1 block text-[15px] text-ink-2">
            City or ZIP code
          </label>
          <input
            id="finder-place"
            type="text"
            autoComplete="off"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={open}
            aria-controls="finder-options"
            aria-activedescendant={open ? `finder-option-${active}` : undefined}
            value={q}
            onChange={(e) => type(e.target.value)}
            onFocus={() => options.length > 0 && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 180)}
            onKeyDown={(e) => {
              if (!open) return;
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length);
              } else if (e.key === 'Escape') setOpen(false);
            }}
            className="min-h-[52px] w-full border-2 border-ink bg-white px-3 text-[18px] text-ink"
          />
          {open && (
            <ul id="finder-options" role="listbox" className="absolute left-0 right-0 top-full z-[1100] m-0 list-none border-2 border-t-0 border-ink bg-white p-0">
              {options.map((o, i) => (
                <li key={`${o.label}${o.lat}`} id={`finder-option-${i}`} role="option" aria-selected={i === active} className="m-0">
                  <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => search(o, true)} className={`block min-h-[44px] w-full border-0 px-3 text-left text-[17px] ${i === active ? 'bg-[#e8ecf0]' : 'bg-white hover:bg-[#f5f7f9]'}`}>
                    {o.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="submit" className="min-h-[52px] border-2 border-ink bg-ink px-6 font-cond text-xl font-bold text-white hover:border-pencil hover:bg-pencil">
          Find bridges
        </button>
        <button type="button" onClick={locate} className="min-h-[52px] border-2 border-ink bg-white px-5 font-cond text-xl font-bold text-ink hover:border-pencil hover:text-pencil">
          Use my location
        </button>
      </form>
      <p className="m-0 min-h-[24px] text-[17px]" role="status">
        {busy ? 'Looking…' : note && <span className="font-semibold text-pencil">{note}</span>}
      </p>

      {found && place && (
        <div ref={results} className="flex scroll-mt-20 flex-col gap-5">
          {abroad && !first ? (
            <p className="m-0 font-cond text-[28px] font-bold">No highway bridge of the US inventory is within 50 miles of there.</p>
          ) : (
            <>
              <p className="m-0 max-w-[1000px] font-cond text-[28px] font-bold leading-tight md:text-[40px]">
                {first && tab === 'known' ? (
                  <>
                    Well known near {near}: {the(first.name)}
                    {byDistance[1] && `${byDistance[2] ? ', ' : ' and '}${the(byDistance[1].name)}`}
                    {byDistance[2] && ` and ${the(byDistance[2].name)}`}.
                  </>
                ) : first ? (
                  <>
                    The nearest{tab === 'covered' ? ' covered' : tab === 'historic' ? ' listed historic' : tab === 'poor' ? ' poor-rated' : ''} bridge to {near} is {the(first.name)}, <span className="text-pencil">{milesText(first.d)}</span> away
                    {first.year && tab !== 'near' && tab !== 'poor' ? `, built in ${first.year}` : ''}.
                  </>
                ) : (
                  <>None within {tab === 'historic' ? 300 : 50} miles of {near}.</>
                )}
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Which bridges">
                {ORDER[lead].map((t) => (
                  <button key={t} type="button" aria-pressed={t === tab} onClick={() => setTab(t)} className={`min-h-[44px] border-2 border-ink px-4 text-[17px] font-semibold ${t === tab ? 'bg-ink text-white' : 'bg-white text-ink hover:border-pencil hover:text-pencil'}`}>
                    {TABS[t]}
                  </button>
                ))}
              </div>
              {found.within10 > 0 && (
                <p className="m-0 text-[17px] text-ink-2">
                  {found.within10.toLocaleString('en-US')} highway {found.within10 === 1 ? 'bridge stands' : 'bridges stand'} within ten miles.
                </p>
              )}
              {byDistance.length > 0 && (
                <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
                  <figure className="m-0 hidden border border-ink bg-white md:block">
                    <RangePlan
                      lat={place.lat}
                      lon={place.lon}
                      bridges={[...byDistance].sort((a, b) => a.d - b.d).map((b) => ({ id: b.id, state: b.st, lat: b.lat, lon: b.lon, name: b.name, distanceMiles: b.d, poor: b.cond === 0, hasPage: b.page }))}
                    />
                    <figcaption className="border-t border-rule px-3 py-2 text-[15px] text-ink-2">Plan, north up, centred on {near}. Red: rated poor. The red line runs to the nearest one.</figcaption>
                  </figure>
                  <div className="flex flex-col gap-2">
                    <FinderMap bridges={byDistance} lat={place.lat} lon={place.lon} onPick={(la, lo) => search({ label: '', lat: la, lon: lo }, false)} />
                    <p className="m-0 text-[15px] text-ink-2">Press the map to search from another point.</p>
                  </div>
                </div>
              )}
              {byDistance.length > 0 && <Results rows={byDistance} tab={tab} stateNames={stateNames} />}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Results({ rows, tab, stateNames }: { rows: (FoundBridge & { d: number })[]; tab: Tab; stateNames: Record<string, string> }) {
  const link = 'underline decoration-1 underline-offset-2 hover:text-pencil';
  return (
    <div className="overflow-x-auto border-t-2 border-ink">
      <table className={`${s.table} ${s.schedule}`}>
        <thead>
          <tr>
            <th scope="col">Bridge</th>
            <th scope="col" className={`${s.r} w-20 sm:w-[14%]`}>Distance</th>
            <th scope="col" className={`${s.r} ${s.wide} w-[10%]`}>Built</th>
            <th scope="col" className={`${s.r} ${s.wide} w-[12%]`}>Length</th>
            <th scope="col" className={`${s.wide} w-[12%]`}>Condition</th>
            <th scope="col" className="w-12 sm:w-[8%]">Map</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <th scope="row">
                {b.page ? (
                  <a href={bridgePath(b.id)} className={link}>
                    {b.name}
                  </a>
                ) : (
                  b.name
                )}
                <span className={s.under}>{[b.under, stateNames[b.st] ?? b.st].filter(Boolean).join(', ')}</span>
                <span className={`${s.under} ${s.narrow}`}>
                  {[b.year && `built ${b.year}`, b.cond >= 0 && `rated ${COND[b.cond].toLowerCase()}`].filter(Boolean).join(', ')}
                </span>
              </th>
              <td className={s.r}>{far(b.d)} mi</td>
              <td className={`${s.r} ${s.wide}`}>{b.year ?? '—'}</td>
              <td className={`${s.r} ${s.wide}`}>{b.ft ? `${b.ft.toLocaleString('en-US')} ft` : '—'}</td>
              <td className={`${s.wide} ${b.cond === 0 ? s.bad : ''}`}>{b.cond >= 0 ? COND[b.cond] : '—'}</td>
              <td>
                <a href={`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lon}`} target="_blank" rel="noopener nofollow" className={link} aria-label={`${b.name} on Google Maps`}>
                  Map
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {tab === 'covered' && (
        <p className="m-0 mt-3 text-[15px] text-ink-2">Bridges without a link are not in the federal road inventory: walkers only, private, or in a park. Check access before you go.</p>
      )}
    </div>
  );
}
