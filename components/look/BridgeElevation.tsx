import type { ReactNode } from 'react';
import Counter from './Counter';
import s from './look.module.css';

// One bridge as a side elevation (DESIGN.md "The drive"): the deck to scale for its
// structure length, the main span to scale for its longest span, the structure type
// drawn over or under it, piers schematic. A car crosses while the odometer counts feet.

export type Kind = 'girder' | 'trussThru' | 'trussDeck' | 'archDeck' | 'archThru' | 'suspension' | 'stayed' | 'culvert' | 'movable';

export function kindOf(design: string | null | undefined): Kind {
  const d = (design ?? '').toLowerCase();
  if (d.startsWith('culvert')) return 'culvert';
  if (d.includes('suspension')) return 'suspension';
  if (d.includes('stayed')) return 'stayed';
  if (d.startsWith('truss - deck')) return 'trussDeck';
  if (d.startsWith('truss')) return 'trussThru';
  if (d.startsWith('arch - thru')) return 'archThru';
  if (d.startsWith('arch')) return 'archDeck';
  if (d.startsWith('movable')) return 'movable';
  return 'girder';
}

const WATER = /\b(river|creek|cr|crk|bayou|lake|bay|branch|br|run|brook|slough|canal|channel|harbor|harbour|sound|inlet|fork|stream|pond|lagoon|swamp|spillway|waterway|narrows|strait|reservoir|gulf|ocean|marsh|kill|pass|tributary|trib|ditch|drain|wash|arroyo|resv|res|rvr|riv|ri|cr.|crk.)\b/i;
export const overWater = (feature: string | null | undefined) => WATER.test(feature ?? '');

interface Geo {
  x0: number;
  x1: number;
  deck: number; // y of the deck centre line
  ground: number; // y of the ground / water surface
  k: number; // vertical scale
}

function structure(kind: Kind, g: Geo, ms: number, me: number): ReactNode {
  const { deck, ground, k } = g;
  const mw = me - ms;
  const mid = (ms + me) / 2;
  const ink = '#17212b';
  const sw = 1.4;
  switch (kind) {
    case 'trussThru':
    case 'trussDeck': {
      const h = Math.min(Math.max(mw * 0.16, 26 * k), 80 * k);
      const top = kind === 'trussThru' ? deck - 4 - h : deck + 4;
      const bot = kind === 'trussThru' ? deck - 4 : deck + 4 + h;
      const panels = Math.max(4, Math.min(16, Math.round(mw / (h * 1.1))));
      const pw = mw / panels;
      let d = `M${ms},${bot}L${ms + pw},${top}H${me - pw}L${me},${bot}`;
      for (let i = 1; i < panels; i++) {
        const x = ms + i * pw;
        d += `M${x},${top}V${bot}`;
        if (i < panels / 2) d += `M${x},${top}L${x + pw},${bot}`;
        else d += `M${x},${top}L${x - pw},${bot}`;
      }
      return <path d={d} stroke={ink} strokeWidth={sw} fill="none" />;
    }
    case 'archDeck': {
      const crown = deck + 8;
      const spring = ground;
      let d = `M${ms},${spring}Q${mid},${crown - (spring - crown) * 0.95} ${me},${spring}`;
      const n = Math.max(4, Math.min(14, Math.round(mw / (22 * k))));
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const x = ms + t * mw;
        const y = (1 - t) * (1 - t) * spring + 2 * (1 - t) * t * (crown - (spring - crown) * 0.95) + t * t * spring;
        d += `M${x},${deck + 4}V${y}`;
      }
      return <path d={d} stroke={ink} strokeWidth={sw + 0.6} fill="none" />;
    }
    case 'archThru': {
      const rise = Math.min(Math.max(mw * 0.22, 30 * k), 92 * k);
      const ctrl = deck - 4 - rise * 2;
      let d = `M${ms},${deck - 4}Q${mid},${ctrl} ${me},${deck - 4}`;
      const n = Math.max(4, Math.min(16, Math.round(mw / (20 * k))));
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const x = ms + t * mw;
        const y = (1 - t) * (1 - t) * (deck - 4) + 2 * (1 - t) * t * ctrl + t * t * (deck - 4);
        d += `M${x},${y}V${deck - 4}`;
      }
      return <path d={d} stroke={ink} strokeWidth={sw + 0.4} fill="none" />;
    }
    case 'suspension':
    case 'stayed': {
      const tower = Math.max(deck - 104 * k, 34 * k);
      const towers = `M${ms},${ground}V${tower}M${me},${ground}V${tower}`;
      let cables = '';
      if (kind === 'suspension') {
        const sag = deck - 10;
        const ctrl = 2 * sag - tower;
        cables = `M${ms},${tower}Q${mid},${ctrl} ${me},${tower}M${ms},${tower}L${Math.max(g.x0, ms - mw * 0.45)},${deck - 3}M${me},${tower}L${Math.min(g.x1, me + mw * 0.45)},${deck - 3}`;
        const n = Math.max(6, Math.min(30, Math.round(mw / (14 * k))));
        for (let i = 1; i < n; i++) {
          const t = i / n;
          const x = ms + t * mw;
          const y = (1 - t) * (1 - t) * tower + 2 * (1 - t) * t * ctrl + t * t * tower;
          cables += `M${x},${y}V${deck - 4}`;
        }
      } else {
        const n = 7;
        for (let i = 1; i <= n; i++) {
          const reach = (mw / 2) * (i / n) * 0.96;
          const ty = tower + (i - 1) * 3 * k;
          cables += `M${ms},${ty}L${ms + reach},${deck - 4}M${ms},${ty}L${Math.max(g.x0, ms - reach)},${deck - 4}`;
          cables += `M${me},${ty}L${me - reach},${deck - 4}M${me},${ty}L${Math.min(g.x1, me + reach)},${deck - 4}`;
        }
      }
      return (
        <>
          <path d={cables} stroke={ink} strokeWidth={1} fill="none" />
          <path d={towers} stroke={ink} strokeWidth={5 * Math.max(k, 0.7)} fill="none" />
        </>
      );
    }
    case 'movable':
      return <path d={`M${ms},${deck - 8}V${deck - 22 * k}M${me},${deck - 8}V${deck - 22 * k}`} stroke="#c62828" strokeWidth={2} />;
    default:
      return null;
  }
}

function piers(g: Geo, ms: number, me: number, spacing: number) {
  const { x0, x1, deck, ground } = g;
  const xs: number[] = [];
  const fill = (a: number, b: number) => {
    const n = Math.min(70, Math.floor((b - a) / spacing));
    for (let i = 1; i <= n; i++) xs.push(b - ((b - a) * i) / (n + 1));
  };
  if (ms - x0 > spacing * 0.6) fill(x0, ms);
  if (x1 - me > spacing * 0.6) fill(me, x1);
  if (ms > x0 + 2) xs.push(ms);
  if (me < x1 - 2) xs.push(me);
  return xs.map((x) => `M${x.toFixed(1)},${deck + 4}V${ground + 6}`).join('');
}

/** many short spans, or a deck afloat on pontoons, where no main span stands out */
function bays(g: Geo, n: number, afloat: boolean) {
  const { x0, x1, deck, ground, k } = g;
  const xs = Array.from({ length: n - (afloat ? 0 : 1) }, (_, i) => x0 + ((x1 - x0) * (i + (afloat ? 0.5 : 1))) / n);
  if (!afloat) return <path d={xs.map((x) => `M${x.toFixed(1)},${deck + 4}V${ground + 6}`).join('')} stroke="#17212b" strokeWidth={1.4 * Math.max(k, 0.8)} />;
  const w = ((x1 - x0) / n) * 0.72;
  return (
    <>
      <path d={xs.map((x) => `M${(x - w * 0.32).toFixed(1)},${deck + 4}V${ground}M${(x + w * 0.32).toFixed(1)},${deck + 4}V${ground}`).join('')} stroke="#17212b" strokeWidth={1.6 * Math.max(k, 0.8)} />
      <path d={xs.map((x) => `M${(x - w / 2).toFixed(1)},${(ground - 9 * k).toFixed(1)}h${w.toFixed(1)}v${(20 * k).toFixed(1)}h${(-w).toFixed(1)}z`).join('')} fill="#fff" stroke="#17212b" strokeWidth={1.6} />
    </>
  );
}

function Drawing({ kind, g, ms, me, water, spacing, idPrefix, n = 0, afloat = false }: { kind: Kind; g: Geo; ms: number; me: number; water: boolean; spacing: number; idPrefix: string; n?: number; afloat?: boolean }) {
  const { x0, x1, deck, ground, k } = g;
  const W = x1 + x0;
  if (kind === 'culvert') {
    const bw = Math.min(Math.max((x1 - x0) * 0.22, 40 * k), 160 * k);
    const cx = (x0 + x1) / 2;
    return (
      <>
        <path d={`M0,${ground + 30 * k}H${W}V${ground + 60 * k}H0Z`} fill="#e3ecf2" />
        <path d={`M${x0 - 30 * k},${ground + 30 * k}L${x0},${deck + 4}H${x1}L${x1 + 30 * k},${ground + 30 * k}Z`} fill="#eef2f6" stroke="#17212b" strokeWidth={1.4} />
        <rect x={cx - bw / 2} y={deck + 22 * k} width={bw} height={ground + 30 * k - (deck + 22 * k)} fill="#fff" stroke="#17212b" strokeWidth={2} />
        <path d={`M${cx - bw / 2},${ground + 18 * k}h${bw}`} stroke="#a9bfcd" strokeWidth={1.5} />
      </>
    );
  }
  const band = 40 * k;
  const ripple: string[] = [];
  if (water) for (let y = ground + 8 * k; y < ground + band; y += 12 * k) for (let x = ((y / (12 * k)) % 2) * 13; x < W; x += 52) ripple.push(`M${x.toFixed(0)},${y.toFixed(1)}h26`);
  return (
    <>
      <rect x="0" y={ground} width={W} height={band} fill={water ? '#e3ecf2' : '#eef2f6'} />
      {water ? (
        <g className={s.waves}>
          <path d={ripple.join('')} stroke="#a9bfcd" strokeWidth="1.5" fill="none" />
        </g>
      ) : (
        <path d={`M0,${ground}H${W}`} stroke="#9aa6b2" strokeWidth="1.2" strokeDasharray="10 6" />
      )}
      {n > 1 ? bays(g, n, afloat) : <path d={piers(g, ms, me, spacing)} stroke="#17212b" strokeWidth={1.4 * Math.max(k, 0.8)} />}
      <path d={`M${x0 - 32 * k},${ground}H${x0}V${deck}M${x1 + 32 * k},${ground}H${x1}V${deck}`} stroke="#17212b" strokeWidth="2" fill="none" />
      <g id={`${idPrefix}-type`}>{structure(kind, g, ms, me)}</g>
    </>
  );
}

interface Props {
  lengthFt: number;
  maxSpanFt: number | null;
  design: string | null;
  feature: string | null;
  name: string;
  measure?: 'length' | 'span'; // what the odometer and red dimension measure
  water?: boolean; // override the guess from the feature name
  miles?: number; // a length its owner gives in miles is shown in miles
  bays?: number; // equal bays to draw where there is no main span
  afloat?: boolean; // a floating bridge
  closed?: boolean; // to all traffic: barriers at both ends, no car
}

export default function BridgeElevation({ lengthFt, maxSpanFt, design, feature, name, measure = 'length', water: waterProp, miles, bays: n = 0, afloat = false, closed = false }: Props) {
  const kind = kindOf(design);
  const water = waterProp ?? overWater(feature);
  const L = Math.max(lengthFt, 1);
  const span = maxSpanFt && maxSpanFt > 0 ? Math.min(maxSpanFt, L) : null;
  const whole = !span || span / L > 0.92;

  // desktop geometry: deck 40..1140 = the structure length
  const gd: Geo = { x0: 40, x1: 1140, deck: 136, ground: 218, k: 1 };
  const mwD = whole ? 1100 : Math.max((span! / L) * 1100, 14);
  const msD = whole ? 40 : 590 - mwD / 2;
  const meD = whole ? 1140 : 590 + mwD / 2;
  const spacingD = Math.max(whole ? 1100 : mwD * 0.85, 10);

  // phone geometry: deck 20..380
  const gp: Geo = { x0: 20, x1: 380, deck: 95, ground: 148, k: 0.55 };
  const mwP = whole ? 360 : Math.max((span! / L) * 360, 8);
  const msP = whole ? 20 : 200 - mwP / 2;
  const meP = whole ? 380 : 200 + mwP / 2;
  const spacingP = Math.max(whole ? 360 : mwP * 0.85, 7);

  const car = (
    <>
      <path d="M2,128h36v-7l-6,-1l-6,-6h-12l-6,6l-6,1z" fill="#17212b" />
      <circle cx="10" cy="129" r="3.2" fill="#17212b" stroke="#fff" strokeWidth="1.2" />
      <circle cx="30" cy="129" r="3.2" fill="#17212b" stroke="#fff" strokeWidth="1.2" />
      <rect x="36" y="121" width="3" height="3" fill="#c62828" />
    </>
  );
  const gate = (
    <>
      <path d="M4,132V104M30,132V104" stroke="#17212b" strokeWidth="2.6" />
      {[104, 115].map((y) => (
        <g key={y}>
          <rect x="0" y={y} width="34" height="7" fill="#fff" stroke="#c62828" strokeWidth="1.2" />
          <path d={`M4,${y + 7}l5,-7h5l-5,7zM16,${y + 7}l5,-7h5l-5,7zM28,${y + 7}l5,-7h1v5l-1.4,2z`} fill="#c62828" />
        </g>
      ))}
    </>
  );
  const m = (L * 0.3048).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const showSpan = !whole && span;
  const typeWord = kind === 'culvert' ? 'culvert' : 'bridge';
  const spanMode = measure === 'span' && !!showSpan;
  const spanDelay = 0.8 + (6 * (msD - 40)) / 1100;
  const spanDur = Math.max((6 * mwD) / 1100, 0.6);

  return (
    <div className="flex flex-col gap-1">
      {spanMode && <style>{`@keyframes spanDraw{to{stroke-dashoffset:0}}.spanDimD{stroke-dasharray:${mwD.toFixed(1)};stroke-dashoffset:${mwD.toFixed(1)};animation:spanDraw ${spanDur.toFixed(2)}s linear ${spanDelay.toFixed(2)}s forwards}.spanDimP{stroke-dasharray:${mwP.toFixed(1)};stroke-dashoffset:${mwP.toFixed(1)};animation:spanDraw ${spanDur.toFixed(2)}s linear ${spanDelay.toFixed(2)}s forwards}@media (prefers-reduced-motion:reduce){.spanDimD,.spanDimP{animation:none;stroke-dashoffset:0}}`}</style>}
      <div className="flex flex-wrap items-baseline gap-x-3.5 font-cond font-bold text-pencil">
        {spanMode ? (
          <>
            <Counter value={Math.round(span!)} name="bridgeSpan" duration={spanDur} delay={spanDelay} linear className="text-[56px] leading-none md:text-[88px]" label={`${Math.round(span!).toLocaleString('en-US')}-foot main span`} />
            <span className="text-[26px] md:text-[34px]">ft main span</span>
            <span className={`${s.end} text-[20px] font-semibold text-ink-2 md:text-[24px]`}>{Math.round(span! * 0.3048).toLocaleString('en-US')} m · deck {Math.round(L).toLocaleString('en-US')} ft</span>
          </>
        ) : (
          <>
            <Counter value={miles ?? Math.round(L)} decimals={miles ? 1 : 0} name="bridgeLen" duration={6} linear className="text-[56px] leading-none md:text-[88px]" label={miles ? `${miles} miles long` : `${Math.round(L).toLocaleString('en-US')} feet long`} />
            <span className="text-[26px] md:text-[34px]">{miles ? 'miles long' : 'ft long'}</span>
            <span className={`${s.end} text-[20px] font-semibold text-ink-2 md:text-[24px]`}>{miles ? `${(miles * 1.609344).toFixed(1)} km` : `${m} m`}</span>
          </>
        )}
      </div>

      <svg className={s.desk} viewBox={`0 0 1180 ${showSpan && !spanMode ? 282 : 262}`} role="img" aria-label={`Side elevation of ${name}, a ${Math.round(L)}-foot ${typeWord}${showSpan ? ` with a ${Math.round(span!)}-foot main span` : ''}${closed ? '; barriers close it at both ends' : '; a car drives across while its length is measured'}`} style={{ width: '100%', height: 'auto', overflow: 'hidden' }}>
        {spanMode ? (
          <>
            <path className="spanDimD" d={`M${msD},20H${meD}`} stroke="#c62828" strokeWidth="2" fill="none" />
            <path d={`M${msD},8V128M${meD},8V128`} stroke="#c62828" strokeWidth="1" strokeDasharray="4 4" />
            <path d={`M${msD},20l12,-6v12z`} fill="#c62828" />
            <path className={s.end} d={`M${meD},20l-12,-6v12z`} fill="#c62828" />
          </>
        ) : (
          <>
            <path className={s.dim} d="M40,20H1140" stroke="#c62828" strokeWidth="2" fill="none" />
            <path d="M40,8V128M1140,8V128" stroke="#c62828" strokeWidth="1" strokeDasharray="4 4" />
            <path d="M40,20l12,-6v12z" fill="#c62828" />
            <path className={s.end} d="M1140,20l-12,-6v12z" fill="#c62828" />
          </>
        )}
        <Drawing kind={kind} g={gd} ms={msD} me={meD} water={water} spacing={spacingD} idPrefix="d" n={whole ? n : 0} afloat={afloat} />
        <path d="M40,136H1140" stroke="#17212b" strokeWidth="7" fill="none" />
        {showSpan && !spanMode && (
          <g>
            <path d={`M${msD},${gd.ground + 52}H${meD}M${msD},${gd.ground + 44}v16M${meD},${gd.ground + 44}v16`} stroke="#17212b" strokeWidth="1.4" />
            <text className={s.svgText} x={(msD + meD) / 2} y={gd.ground + 40} textAnchor="middle" fontFamily="var(--font-barlow), Barlow, sans-serif" fontSize="15" fill="#3b4652" stroke={water ? '#e3ecf2' : '#eef2f6'} strokeWidth="6" strokeLinejoin="round" paintOrder="stroke">
              main span {Math.round(span!).toLocaleString('en-US')} ft
            </text>
          </g>
        )}
        {closed ? (
          <>
            <g transform="translate(48,0)">{gate}</g>
            <g transform="translate(1098,0)">{gate}</g>
          </>
        ) : (
          <g className={s.car}>
            <g transform="translate(40,0)">{car}</g>
          </g>
        )}
      </svg>

      <svg className={s.phone} viewBox="0 0 400 210" role="img" aria-label={`Side elevation of ${name}`} style={{ width: '100%', height: 'auto', overflow: 'hidden' }}>
        {spanMode ? (
          <>
            <path className="spanDimP" d={`M${msP},22H${meP}`} stroke="#c62828" strokeWidth="2" fill="none" />
            <path d={`M${msP},10V90M${meP},10V90`} stroke="#c62828" strokeWidth="1" strokeDasharray="4 4" />
            <path d={`M${msP},22l10,-5v10z`} fill="#c62828" />
            <path className={s.end} d={`M${meP},22l-10,-5v10z`} fill="#c62828" />
          </>
        ) : (
          <>
            <path className={s.dimPhone} d="M20,22H380" stroke="#c62828" strokeWidth="2" fill="none" />
            <path d="M20,10V90M380,10V90" stroke="#c62828" strokeWidth="1" strokeDasharray="4 4" />
            <path d="M20,22l10,-5v10z" fill="#c62828" />
            <path className={s.end} d="M380,22l-10,-5v10z" fill="#c62828" />
          </>
        )}
        <Drawing kind={kind} g={gp} ms={msP} me={meP} water={water} spacing={spacingP} idPrefix="p" n={whole ? Math.min(n, afloat ? 9 : 28) : 0} afloat={afloat} />
        <path d="M20,95H380" stroke="#17212b" strokeWidth="6" fill="none" />
        {showSpan && !spanMode && <path d={`M${msP},${gp.ground + 32}H${meP}M${msP},${gp.ground + 26}v12M${meP},${gp.ground + 26}v12`} stroke="#17212b" strokeWidth="1.3" />}
        {closed ? (
          <>
            <g transform="translate(26,-40)">{gate}</g>
            <g transform="translate(340,-40)">{gate}</g>
          </>
        ) : (
          <g className={s.carPhone}>
            <g transform="translate(20,-40)">{car}</g>
          </g>
        )}
      </svg>

      <p className="m-0 text-[15px] text-ink-2">
        Drawn to scale for total length{showSpan ? ` and the ${Math.round(span!).toLocaleString('en-US')}-foot main span` : ''}; piers and heights are schematic.
      </p>
    </div>
  );
}

/** How a type stands, for the page about bridge types: one main span, nothing to scale. A cantilever
 *  is a truss whose arms reach from two piers and carry the middle between them. */
export function TypeDrawing({ kind, label }: { kind: Kind | 'cantilever' | 'frame'; label: string }) {
  const g: Geo = { x0: 24, x1: 536, deck: 112, ground: 172, k: 0.9 };
  const wide = kind === 'girder' ? 120 : kind === 'trussThru' || kind === 'archThru' ? 250 : kind === 'movable' ? 170 : 290;
  const [ms, me] = [280 - wide / 2, 280 + wide / 2];
  const arms = `M${ms - 95},${g.deck - 4}L${ms},${g.deck - 66}L${ms + 95},${g.deck - 24}H${me - 95}L${me},${g.deck - 66}L${me + 95},${g.deck - 4}M${ms},${g.deck - 66}V${g.deck}M${me},${g.deck - 66}V${g.deck}`;
  const web = [ms, me].flatMap((c) => [-1, 1].flatMap((d) => [32, 64].map((x) => `M${c + d * x},${g.deck - 4}V${g.deck - 66 + x * (d === (c === ms ? 1 : -1) ? 0.44 : 0.65)}M${c + d * (x - 32)},${g.deck - 66 + (x - 32) * (d === (c === ms ? 1 : -1) ? 0.44 : 0.65)}L${c + d * x},${g.deck - 4}`))).join('');
  return (
    <svg viewBox="0 0 560 212" role="img" aria-label={label} className="block h-auto w-full">
      <Drawing kind={kind === 'cantilever' || kind === 'frame' ? 'girder' : kind} g={g} ms={kind === 'frame' ? g.x0 : ms} me={kind === 'frame' ? g.x1 : me} water={kind !== 'girder' && kind !== 'culvert' && kind !== 'frame'} spacing={kind === 'girder' ? 105 : 140} idPrefix={`t-${kind}`} />
      {kind === 'cantilever' && <path d={arms + web} stroke="#17212b" strokeWidth="1.4" fill="none" />}
      {kind === 'frame' && (
        // one piece: legs that thicken into the deck
        <path d={`M150,${g.ground + 6}L158,${g.deck + 34}Q166,${g.deck + 3} 214,${g.deck + 3}H346Q394,${g.deck + 3} 402,${g.deck + 34}L410,${g.ground + 6}H396L384,${g.deck + 42}Q374,${g.deck + 13} 334,${g.deck + 12}H226Q186,${g.deck + 13} 176,${g.deck + 42}L164,${g.ground + 6}Z`} fill="#17212b" />
      )}
      {kind === 'movable' && (
        <path d={`M${ms},${g.deck}L${ms + 62},${g.deck - 58}M${me},${g.deck}L${me - 62},${g.deck - 58}`} stroke="#17212b" strokeWidth="6" fill="none" />
      )}
      <path d={kind === 'movable' ? `M${g.x0},${g.deck}H${ms}M${me},${g.deck}H${g.x1}` : `M${g.x0},${g.deck}H${g.x1}`} stroke="#17212b" strokeWidth="6" fill="none" />
    </svg>
  );
}
