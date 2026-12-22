'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from '@/components/Link';
import { bridgePath } from '@/lib/urls';
import s from '@/components/look/look.module.css';

/** [id, lat, lon, name, road, crossing, class, has a page] from /api/bridges/state/{st} */
type Row = [string, number, number, string, string, string, number, 0 | 1];

const CLASS = ['Poor', 'Fair', 'Good', 'Not rated'];
const COLOR = ['#c62828', '#8a96a3', '#17212b', '#b8c2cc'];
const PER_PAGE = 25;
/** more dots than this and the map draws the poor ones plus an even sample until zoomed in */
const MAX_DOTS = 4000;

const title = (r: Row) => r[3] || (r[5] ? `${r[4]} over ${r[5]}` : r[4]);
const fmt = (n: number) => n.toLocaleString('en-US');

// Search map of a state's bridges. The list is big (Texas: 57,000 bridges), so it loads when the
// reader gets near it, not with the page.
export default function StateBridgeExplorer({ stateAbbr, stateName, total }: { stateAbbr: string; stateName: string; total: number }) {
  const box = useRef<HTMLDivElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const map = useRef<import('leaflet').Map | null>(null);
  const layer = useRef<import('leaflet').LayerGroup | null>(null);
  const leaflet = useRef<typeof import('leaflet') | null>(null);
  const [near, setNear] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const [cls, setCls] = useState(-1);
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [sampled, setSampled] = useState(false);
  const [ready, setReady] = useState(false);

  // sent here by the lookup on /national-bridge-inventory: /state/tx?find=houston#find
  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get('find');
    if (!f) return;
    setQ(f.slice(0, 80));
    setNear(true);
  }, []);

  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: '500px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let on = true;
    fetch(`/api/bridges/state/${stateAbbr}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: { rows: Row[] }) => on && setRows(j.rows))
      .catch(() => on && setFailed(true));
    return () => {
      on = false;
    };
  }, [near, stateAbbr]);

  const found = useMemo(() => {
    if (!rows) return [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      if (cls >= 0 && r[6] !== cls) return false;
      if (!words.length) return true;
      const text = `${r[3]} ${r[4]} ${r[5]} ${r[0]}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [rows, q, cls]);

  useEffect(() => setPage(0), [q, cls]);

  // the map, once the rows are here
  useEffect(() => {
    if (!rows || !mapBox.current || map.current) return;
    let on = true;
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([L]) => {
      if (!on || !mapBox.current) return;
      leaflet.current = L;
      // frame the state without its few outlying positions (the Aleutians cross the date line)
      const cut = (v: number[]) => {
        const x = [...v].sort((a, b) => a - b);
        return [x[Math.floor(x.length * 0.004)], x[Math.ceil(x.length * 0.996) - 1]];
      };
      const [s0, s1] = cut(rows.map((r) => r[1]));
      const [w0, w1] = cut(rows.map((r) => r[2]));
      const m = L.map(mapBox.current, { preferCanvas: true, scrollWheelZoom: false }).fitBounds([
        [s0, w0],
        [s1, w1],
      ]);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
      layer.current = L.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    });
    return () => {
      on = false;
    };
  }, [rows]);

  useEffect(
    () => () => {
      map.current?.remove();
      map.current = null;
    },
    []
  );

  // dots: what stands inside the view
  useEffect(() => {
    const m = map.current;
    const L = leaflet.current;
    if (!m || !L) return;
    const draw = () => {
      const g = layer.current;
      if (!g) return;
      g.clearLayers();
      const b = m.getBounds().pad(0.05);
      const inside = found.filter((r) => r[1] > b.getSouth() && r[1] < b.getNorth() && r[2] > b.getWest() && r[2] < b.getEast());
      const poor = inside.filter((r) => r[6] === 0);
      const rest = inside.filter((r) => r[6] !== 0);
      const step = Math.max(1, Math.ceil(rest.length / Math.max(500, MAX_DOTS - poor.length)));
      const show = [...rest.filter((_, i) => i % step === 0), ...poor];
      const zoom = m.getZoom();
      for (const r of show) {
        const dot = L.circleMarker([r[1], r[2]], { radius: r[0] === picked ? 9 : zoom > 10 ? 6 : 3.5, color: r[0] === picked ? '#17212b' : '#fff', weight: r[0] === picked ? 3 : zoom > 10 ? 1.2 : 0.4, fillColor: COLOR[r[6]], fillOpacity: 0.85 });
        dot.bindPopup(() => {
          const el = document.createElement('div');
          const t = document.createElement(r[7] ? 'a' : 'p');
          if (r[7]) (t as HTMLAnchorElement).href = bridgePath(r[0]);
          t.textContent = title(r);
          t.style.cssText = `margin:0;font-weight:600;font-size:15px;color:#17212b;${r[7] ? 'text-decoration:underline' : ''}`;
          const c = document.createElement('p');
          c.textContent = r[6] === 3 ? 'Not rated' : `Rated ${CLASS[r[6]].toLowerCase()}`;
          c.style.cssText = `margin:4px 0 0;font-size:14px;color:${r[6] === 0 ? '#c62828' : '#3b4652'}`;
          el.append(t, c);
          return el;
        });
        g.addLayer(dot);
      }
      setSampled(step > 1);
    };
    draw();
    m.on('moveend', draw);
    return () => {
      m.off('moveend', draw);
    };
  }, [found, picked, ready]);

  const pages = Math.ceil(found.length / PER_PAGE);
  const shown = found.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const button = 'min-h-[44px] border-2 border-ink bg-white px-4 text-[16px] font-semibold hover:bg-[#f5f7f9] disabled:border-[#c9d2db] disabled:text-ink-3';

  return (
    <div ref={box} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_200px]">
        <label className="flex flex-col gap-1 text-[15px] text-ink-2">
          Road, water, bridge name or record number
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} className="min-h-[48px] border-2 border-ink bg-white px-3 text-[17px] text-ink" />
        </label>
        <label className="flex flex-col gap-1 text-[15px] text-ink-2">
          Rating
          <select value={cls} onChange={(e) => setCls(Number(e.target.value))} className="min-h-[48px] border-2 border-ink bg-white px-3 text-[17px] text-ink">
            <option value={-1}>All</option>
            <option value={0}>Poor</option>
            <option value={1}>Fair</option>
            <option value={2}>Good</option>
          </select>
        </label>
      </div>
      <p className="m-0 min-h-[26px] text-[17px] text-ink-2" aria-live="polite">
        {failed
          ? 'The list did not load. Reload the page to try again.'
          : rows
            ? `${fmt(found.length)} of ${fmt(rows.length)} mapped bridges${sampled ? '. The map shows every poor one and a sample of the others; zoom in to see all.' : '.'}`
            : `Loading ${fmt(total)} bridges in ${stateName}…`}
      </p>
      <div ref={mapBox} className="relative z-0 h-[420px] border-2 border-ink bg-[#eef2f6] md:h-[520px]" role="region" aria-label={`Map of bridges in ${stateName}`} />
      <div className="overflow-x-auto border-t-2 border-ink" style={{ minHeight: rows ? undefined : 480 }}>
        <table className={s.table} style={{ minWidth: 300 }}>
          <thead>
            <tr>
              <th scope="col" style={{ width: '78%' }}>Bridge</th>
              <th scope="col" style={{ width: '22%' }}>Rating</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r[0]}>
                <th scope="row" style={{ fontWeight: 600 }}>
                  {r[7] ? (
                    <Link href={bridgePath(r[0])} className="underline decoration-1 underline-offset-2 hover:text-pencil">{title(r)}</Link>
                  ) : (
                    <button
                      type="button"
                      className="text-left"
                      onClick={() => {
                        setPicked(r[0]);
                        map.current?.setView([r[1], r[2]], 14);
                        mapBox.current?.scrollIntoView({ block: 'center' });
                      }}
                    >
                      {title(r)} <span className="font-normal text-ink-3 underline decoration-1 underline-offset-2">show on map</span>
                    </button>
                  )}
                  {r[3] && <span className="block text-[14px] font-normal text-ink-3">{r[5] ? `${r[4]} over ${r[5]}` : r[4]}</span>}
                </th>
                <td style={{ color: r[6] === 0 ? '#c62828' : undefined, fontWeight: r[6] === 0 ? 700 : undefined }}>{CLASS[r[6]]}</td>
              </tr>
            ))}
            {rows && !shown.length && (
              <tr>
                <td colSpan={2}>No bridge matches. Try part of the road&apos;s or the water&apos;s name.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex flex-wrap items-center gap-3 text-[16px]">
          <button type="button" className={button} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <button type="button" className={button} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
          <span className="text-ink-2">Page {fmt(page + 1)} of {fmt(pages)}</span>
        </div>
      )}
    </div>
  );
}
