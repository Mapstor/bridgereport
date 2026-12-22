'use client';

import { useEffect, useRef } from 'react';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import { bridgePath } from '@/lib/urls';
import type { FoundBridge } from '@/lib/near-types';

const INK = ['#c62828', '#8a96a3', '#17212b'];

// The found bridges on a street map. Pressing the map asks for a new search from that point.
export default function FinderMap({ bridges, lat, lon, onPick }: { bridges: (FoundBridge & { d: number })[]; lat: number; lon: number; onPick: (lat: number, lon: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    let gone = false;
    // the library and its style sheet only come with a map
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([L]) => {
      if (gone || !box.current) return;
      if (!map.current) {
        map.current = L.map(box.current, { scrollWheelZoom: false });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19 }).addTo(map.current);
        map.current.on('click', (e) => pick.current(e.latlng.lat, e.latlng.lng));
      }
      layer.current?.remove();
      const g = (layer.current = L.layerGroup().addTo(map.current));
      L.circleMarker([lat, lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#17212b', fillOpacity: 1 }).addTo(g).bindTooltip('Search point');
      for (const b of bridges) {
        const el = document.createElement('div');
        const name = document.createElement(b.page ? 'a' : 'strong');
        name.textContent = b.name;
        if (b.page) (name as HTMLAnchorElement).href = bridgePath(b.id);
        el.append(name, document.createElement('br'), `${b.d < 10 ? b.d.toFixed(1) : Math.round(b.d)} miles away${b.year ? `, built ${b.year}` : ''}`);
        L.circleMarker([b.lat, b.lon], { radius: 7, color: '#fff', weight: 2, fillColor: INK[b.cond] ?? '#17212b', fillOpacity: 0.95, bubblingMouseEvents: false }).addTo(g).bindPopup(el);
      }
      // a far-off covered bridge should not shrink the map to a continent: frame the nearest ones
      const near = [...bridges].sort((a, b) => a.d - b.d).slice(0, 12);
      map.current.fitBounds(L.latLngBounds([[lat, lon], ...near.map((b) => [b.lat, b.lon] as [number, number])]), { padding: [24, 24], maxZoom: 15 });
    });
    return () => {
      gone = true;
    };
  }, [bridges, lat, lon]);

  useEffect(
    () => () => {
      map.current?.remove();
      map.current = null;
      layer.current = null;
    },
    []
  );

  return <div ref={box} className="h-[420px] w-full cursor-crosshair border border-ink bg-[#f5f7f9]" />;
}
