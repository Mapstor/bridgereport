'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import Link from '@/components/Link';
import type { SpatialBridgeEntry, NearbyBridge, ConditionCategory } from '@/types';
import DataSourceFooter from '@/components/DataSourceFooter';
import RangePlan from '@/components/look/RangePlan';
import look from '@/components/look/look.module.css';

// Dynamically import maps to avoid SSR issues
const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[350px] bg-[#f5f7f9] animate-pulse flex items-center justify-center">
      <p className="text-ink-2">Loading map…</p>
    </div>
  ),
});

const NearbyBridgesMap = dynamic(() => import('@/components/NearbyBridgesMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] bg-[#f5f7f9] animate-pulse flex items-center justify-center">
      <p className="text-ink-2">Loading map…</p>
    </div>
  ),
});

// Haversine distance formula (returns miles)
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3959; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// US bounding box for validation
const US_BOUNDS = {
  minLat: 24.396308, // Southern tip of Florida Keys
  maxLat: 49.384358, // Northern border with Canada
  minLon: -125.0, // Western coast
  maxLon: -66.93457, // Eastern coast (Maine)
};

// Alaska and Hawaii bounds for additional validation
const ALASKA_BOUNDS = {
  minLat: 51.0,
  maxLat: 71.5,
  minLon: -180.0,
  maxLon: -129.0,
};

const HAWAII_BOUNDS = {
  minLat: 18.5,
  maxLat: 22.5,
  minLon: -160.5,
  maxLon: -154.5,
};

function isInUS(lat: number, lon: number): boolean {
  // Puerto Rico
  if (lat >= 17.8 && lat <= 18.6 && lon >= -67.4 && lon <= -65.2) return true;
  // Check continental US
  if (lat >= US_BOUNDS.minLat && lat <= US_BOUNDS.maxLat &&
      lon >= US_BOUNDS.minLon && lon <= US_BOUNDS.maxLon) {
    return true;
  }
  // Check Alaska
  if (lat >= ALASKA_BOUNDS.minLat && lat <= ALASKA_BOUNDS.maxLat &&
      lon >= ALASKA_BOUNDS.minLon && lon <= ALASKA_BOUNDS.maxLon) {
    return true;
  }
  // Check Hawaii
  if (lat >= HAWAII_BOUNDS.minLat && lat <= HAWAII_BOUNDS.maxLat &&
      lon >= HAWAII_BOUNDS.minLon && lon <= HAWAII_BOUNDS.maxLon) {
    return true;
  }
  return false;
}

function decodeCondition(code: number): ConditionCategory | null {
  switch (code) {
    case 0: return 'poor';
    case 1: return 'fair';
    case 2: return 'good';
    default: return null;
  }
}

function decodeBridge(entry: SpatialBridgeEntry, userLat: number, userLon: number): NearbyBridge {
  const [id, state, lat, lon, facilityCarried, featuresIntersected, condition, hasPage] = entry;
  return {
    id,
    state,
    lat,
    lon,
    facilityCarried,
    featuresIntersected,
    conditionCategory: decodeCondition(condition),
    distanceMiles: haversineDistance(userLat, userLon, lat, lon),
    hasPage: hasPage !== 0,
  };
}

const RESULTS_LIMIT = 50;
const SEARCH_RADIUS_MILES = 50;

type Status = 'idle' | 'requesting' | 'loading' | 'ready' | 'error';
type LocationMethod = 'geolocation' | 'map-click';

export default function BridgesNearMePage() {
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLon, setUserLon] = useState<number | null>(null);
  const [locationMethod, setLocationMethod] = useState<LocationMethod | null>(null);
  const [spatialData, setSpatialData] = useState<SpatialBridgeEntry[] | null>(null);

  // Request geolocation
  const requestLocation = () => {
    setStatus('requesting');
    setErrorMessage('');
    setLocationMethod('geolocation');

    if (!navigator.geolocation) {
      setStatus('error');
      setErrorMessage('Geolocation is not supported by your browser. Use the map below to select a location.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        if (!isInUS(lat, lon)) {
          setStatus('error');
          setErrorMessage('Your location appears to be outside the United States. This tool only covers US bridges. Use the map below to select a US location.');
          return;
        }

        setUserLat(lat);
        setUserLon(lon);
        setStatus('loading');
      },
      (error) => {
        setStatus('error');
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setErrorMessage('Location access was denied. Use the map below to select a location manually.');
            break;
          case error.POSITION_UNAVAILABLE:
            setErrorMessage('Location information is unavailable. Use the map below to select a location.');
            break;
          case error.TIMEOUT:
            setErrorMessage('Location request timed out. Use the map below to select a location.');
            break;
          default:
            setErrorMessage('An unknown error occurred. Use the map below to select a location.');
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000, // Cache for 5 minutes
      }
    );
  };

  // Handle map click location selection
  const handleMapLocationSelect = useCallback((lat: number, lon: number) => {
    if (!isInUS(lat, lon)) {
      setStatus('error');
      setErrorMessage('Please select a location within the United States.');
      return;
    }

    setUserLat(lat);
    setUserLon(lon);
    setLocationMethod('map-click');
    setStatus('loading');
    setErrorMessage('');
  }, []);

  // Load spatial data when we have coordinates
  useEffect(() => {
    if (status !== 'loading' || userLat === null || userLon === null) return;

    fetch(`/api/bridges/nearby?lat=${userLat.toFixed(2)}&lon=${userLon.toFixed(2)}&radius=${SEARCH_RADIUS_MILES + 2}&limit=${RESULTS_LIMIT + 20}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load bridge data');
        return res.json();
      })
      .then((data: SpatialBridgeEntry[]) => {
        setSpatialData(data);
      })
      .catch((err) => {
        console.error('Error loading spatial data:', err);
        setStatus('error');
        setErrorMessage('Failed to load bridge data. Please try again.');
      });
  }, [status, userLat, userLon]);

  // Find nearest bridges
  const nearbyBridges = useMemo(() => {
    if (!spatialData || userLat === null || userLon === null) return [];

    // Pre-filter by rough bounding box (~1 degree ≈ ~69 miles)
    const latDelta = SEARCH_RADIUS_MILES / 69;
    const lonDelta = SEARCH_RADIUS_MILES / (69 * Math.cos((userLat * Math.PI) / 180));

    const candidates = spatialData.filter((entry) => {
      const lat = entry[2];
      const lon = entry[3];
      return (
        lat >= userLat - latDelta &&
        lat <= userLat + latDelta &&
        lon >= userLon - lonDelta &&
        lon <= userLon + lonDelta
      );
    });

    // Decode and calculate actual distances
    const decoded = candidates
      .map((entry) => decodeBridge(entry, userLat, userLon))
      .filter((b) => b.distanceMiles <= SEARCH_RADIUS_MILES);

    // Sort by distance and take top results
    decoded.sort((a, b) => a.distanceMiles - b.distanceMiles);
    return decoded.slice(0, RESULTS_LIMIT);
  }, [spatialData, userLat, userLon]);

  // Mark as ready when we have data
  useEffect(() => {
    if (spatialData && nearbyBridges.length >= 0 && status === 'loading') {
      setStatus('ready');
    }
  }, [spatialData, nearbyBridges, status]);

  const nearest = nearbyBridges[0];
  const poorNear = nearbyBridges.filter((b) => b.conditionCategory === 'poor').length;
  const linkCls = 'underline decoration-1 underline-offset-2 hover:text-pencil';
  const btn = 'border-2 border-ink bg-ink px-5 py-3 font-cond text-xl font-bold text-white hover:bg-pencil hover:border-pencil';

  return (
    <>
      <header className={look.grid}>
        <div className="mx-auto flex max-w-[1180px] flex-col gap-[18px] px-6 pb-9 pt-8">
          <nav aria-label="Breadcrumb" className="text-[15px] text-ink-2">
            <Link href="/" className={linkCls}>Home</Link>
            <span className="mx-2">/</span>
            <span>Bridges Near Me</span>
          </nav>
          <h1 className="m-0 max-w-[1040px] font-cond text-[36px] font-bold leading-[1.02] md:text-[60px]">Bridges near me: the highway bridges closest to you, and how they rate.</h1>
          <p className="m-0 max-w-[820px] text-[19px] leading-normal text-ink-2 md:text-[20px]">
            Use your location or pick a point on the map. You get the {RESULTS_LIMIT} nearest bridges within {SEARCH_RADIUS_MILES} miles from the 2025
            National Bridge Inventory, each with its latest condition rating.
          </p>

          {status === 'idle' && (
            <div className="flex flex-wrap items-center gap-4">
              <button onClick={requestLocation} className={btn}>Use my location</button>
              <span className="text-[17px] text-ink-2">or pick a point on the map below</span>
            </div>
          )}
          {(status === 'requesting' || status === 'loading') && (
            <p className="m-0 font-cond text-2xl font-bold" role="status">{status === 'requesting' ? 'Asking for your location…' : 'Finding the nearest bridges…'}</p>
          )}
          {status === 'error' && (
            <div className="flex flex-wrap items-center gap-4" role="alert">
              <p className="m-0 text-lg font-semibold text-pencil">{errorMessage}</p>
              <button onClick={requestLocation} className={btn}>Try again</button>
            </div>
          )}

          {status === 'ready' && userLat !== null && userLon !== null && (
            <div className="flex flex-col gap-4">
              {nearest ? (
                <p className="m-0 max-w-[1000px] font-cond text-[28px] font-bold leading-tight md:text-[40px]">
                  The nearest is{' '}
                  {nearest.hasPage ? (
                    <Link href={`/bridge/${nearest.state.toLowerCase()}/${encodeURIComponent(nearest.id)}`} className={linkCls}>
                      {nearest.facilityCarried} over {nearest.featuresIntersected}
                    </Link>
                  ) : (
                    <>{nearest.facilityCarried} over {nearest.featuresIntersected}</>
                  )}
                  , <span className="text-pencil">{nearest.distanceMiles.toFixed(1)} miles</span> away
                  {nearest.conditionCategory ? <>, rated {nearest.conditionCategory}</> : null}.
                </p>
              ) : (
                <p className="m-0 font-cond text-[28px] font-bold">No bridges within {SEARCH_RADIUS_MILES} miles of that point.</p>
              )}
              {nearbyBridges.length > 0 && (
                <p className="m-0 text-lg text-ink-2">
                  {nearbyBridges.length} bridges plotted below; {poorNear} {poorNear === 1 ? 'is' : 'are'} rated poor.{' '}
                  <button
                    onClick={() => {
                      setStatus('idle');
                      setUserLat(null);
                      setUserLon(null);
                      setLocationMethod(null);
                      setSpatialData(null);
                    }}
                    className={`${linkCls} text-ink`}
                  >
                    Choose another point
                  </button>
                </p>
              )}
              <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <figure className="m-0 border border-ink bg-white">
                  <RangePlan
                    lat={userLat}
                    lon={userLon}
                    bridges={nearbyBridges.map((b) => ({
                      id: b.id,
                      state: b.state,
                      lat: b.lat,
                      lon: b.lon,
                      name: `${b.facilityCarried} over ${b.featuresIntersected}`,
                      distanceMiles: b.distanceMiles,
                      poor: b.conditionCategory === 'poor',
                      hasPage: b.hasPage,
                    }))}
                  />
                  <figcaption className="border-t border-rule px-3 py-2 text-[15px] text-ink-2">
                    Plan, north up, centred on your point. Red: rated poor. The red line runs to the nearest bridge.
                  </figcaption>
                </figure>
                <div className="flex flex-col gap-2">
                  <NearbyBridgesMap bridges={nearbyBridges} userLat={userLat} userLon={userLon} />
                  <p className="m-0 text-[15px] text-ink-2">{locationMethod === 'map-click' ? 'Point picked on the map.' : 'Your location from the browser.'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {(status === 'idle' || status === 'error') && (
        <section className="border-t-2 border-ink">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-6 py-10">
            <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">Pick a point on the map</h2>
            <p className="m-0 text-lg text-ink-2">Click anywhere in the United States to see the bridges within {SEARCH_RADIUS_MILES} miles.</p>
            <LocationPickerMap onLocationSelect={handleMapLocationSelect} />
          </div>
        </section>
      )}

      {status === 'ready' && nearbyBridges.length > 0 && (
        <section className="border-t-2 border-ink">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-6 py-10">
            <h2 className="m-0 font-cond text-[30px] font-bold md:text-[36px]">The {nearbyBridges.length} nearest, closest first</h2>
            <div className="overflow-x-auto border-t-2 border-ink">
              <table className={`${look.table} ${look.h5}`} style={{ minWidth: 640 }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '6%' }}>No.</th>
                    <th scope="col" style={{ width: '56%' }}>Bridge</th>
                    <th scope="col" style={{ width: '14%', textAlign: 'right' }}>Distance</th>
                    <th scope="col" style={{ width: '14%' }}>Condition</th>
                    <th scope="col" style={{ width: '10%' }}>State</th>
                  </tr>
                </thead>
                <tbody>
                  {nearbyBridges.map((b, i) => (
                    <tr key={b.id}>
                      <td>{i + 1}</td>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        {b.hasPage ? (
                          <Link href={`/bridge/${b.state.toLowerCase()}/${encodeURIComponent(b.id)}`} className={linkCls}>
                            {b.facilityCarried}
                            <span className="font-normal text-ink-2"> over {b.featuresIntersected}</span>
                          </Link>
                        ) : (
                          <>
                            {b.facilityCarried}
                            <span className="font-normal text-ink-2"> over {b.featuresIntersected}</span>
                          </>
                        )}
                      </th>
                      <td style={{ textAlign: 'right' }}>{b.distanceMiles.toFixed(1)} mi</td>
                      <td style={b.conditionCategory === 'poor' ? { color: '#c62828', fontWeight: 600 } : undefined}>
                        {b.conditionCategory ? b.conditionCategory[0].toUpperCase() + b.conditionCategory.slice(1) : '—'}
                      </td>
                      <td>
                        <Link href={`/state/${b.state.toLowerCase()}`} className={linkCls}>{b.state}</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="border-t-2 border-ink">
        <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-10 px-6 py-10 md:grid-cols-2">
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2">
            <h2 className="m-0 font-cond text-[30px] font-bold text-ink">How this works</h2>
            <p className="m-0">
              Your browser gives the page your position, or you pick one on the map. The page sends a rounded position (to about a kilometre) to our
              server, which returns the bridges within {SEARCH_RADIUS_MILES} miles; distances are then worked out in your browser from your exact
              position. We don&apos;t store positions. Like any website, our host keeps standard request logs for a short time.
            </p>
            <p className="m-0">
              Bridges are those in the 2025 National Bridge Inventory with usable coordinates: public highway bridges longer than 20 feet in the 50
              states, D.C., Puerto Rico and the U.S. Virgin Islands. Bridges in other countries are not included.
            </p>
          </div>
          <div className="flex flex-col gap-4 text-lg leading-relaxed text-ink-2">
            <h2 className="m-0 font-cond text-[30px] font-bold text-ink">What the ratings mean</h2>
            <p className="m-0">
              Inspectors score the deck, superstructure and substructure from 0 to 9, and a bridge takes its lowest score: 7–9 is good, 5–6 fair, 4 or
              lower poor. A poor rating is about condition; a bridge that cannot carry legal loads must be load-posted or closed.
            </p>
            <p className="m-0 flex flex-wrap gap-x-6 gap-y-2">
              <Link href="/methodology" className={`${linkCls} text-ink`}>How the ratings work</Link>
              <Link href="/rankings" className={`${linkCls} text-ink`}>States ranked</Link>
              <Link href="/worst-condition-bridges" className={`${linkCls} text-ink`}>Worst condition</Link>
            </p>
          </div>
        </div>
      </section>

      <DataSourceFooter />
    </>
  );
}
