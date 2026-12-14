import s from './look.module.css';

// The page's answer as an elevation drawing: a car crosses the deck while the red
// dimension line follows it and the odometer rolls up to the length (DESIGN.md, "The drive").

interface DriveHeroProps {
  miles: number; // the length to count up to, e.g. 24.1
  feet: number;
  fromLabel: string;
  toLabel: string;
  ariaName: string;
}

const DURATION = 6; // seconds
const DELAY = 0.8;

function range(n: number) {
  return Array.from({ length: n }, (_, i) => i);
}

export default function DriveHero({ miles, feet, fromLabel, toLabel, ariaName }: DriveHeroProps) {
  const v = Math.min(Math.max(miles, 0), 99.9);
  const whole = Math.floor(v);
  const tens = Math.floor(whole / 10);
  const tenth = Math.round(v * 10) % 10;

  // tens wheel flips when the count passes 10, 20, ...
  const stops = range(tens + 1).map((t) => {
    const from = t === 0 ? 0 : (t * 10) / v;
    const to = t === tens ? 1 : ((t + 1) * 10) / v - 0.001;
    return `${(from * 100).toFixed(1)}%,${(to * 100).toFixed(1)}%{transform:translateY(-${t}em)}`;
  });
  const spins = Math.round(DURATION / 0.25);
  const css = [
    `@keyframes odoTens{${stops.join(' ')}}`,
    `@keyframes odoOnes{from{transform:translateY(0)}to{transform:translateY(-${whole}em)}}`,
    `@keyframes odoSpin{from{transform:translateY(0)}to{transform:translateY(-10em)}}`,
    `@keyframes odoLast{to{transform:translateY(-${tenth}em)}}`,
    `.odoTens{animation:odoTens ${DURATION}s linear ${DELAY}s both}`,
    `.odoOnes{animation:odoOnes ${DURATION}s linear ${DELAY}s both}`,
    `.odoTenths{animation:odoSpin .25s steps(10) ${DELAY}s ${spins},odoLast .01s linear ${DURATION + DELAY}s forwards}`,
    `@media (prefers-reduced-motion:reduce){.odoTens,.odoOnes,.odoTenths{animation:none}.odoTens{transform:translateY(-${tens}em)}.odoOnes{transform:translateY(-${whole}em)}.odoTenths{transform:translateY(-${tenth}em)}}`,
  ].join('\n');

  // desktop drawing: deck x 40..1140 = full length
  const tickEvery = v > 40 ? 10 : v > 16 ? 4 : 2;
  const ticks = range(Math.floor(v / tickEvery) + 1).map((i) => i * tickEvery).filter((t) => t < v - tickEvery * 0.4);
  const tx = (m: number) => 40 + (m / v) * 1100;
  const piles = range(Math.floor(1096 / 9) + 1).map((i) => `M${44 + i * 9},142V196`).join('');
  const waves = [178, 190, 202, 214].flatMap((y) => range(24).map((i) => `M${20 + (y % 2) * 13 + i * 52},${y}h26`)).join('');
  const pilesM = range(51).map((i) => `M${24 + i * 7},98V150`).join('');
  const wavesM = [128, 140, 152].flatMap((y) => range(11).map((i) => `M${6 + (y % 2) * 9 + i * 36},${y}h18`)).join('');
  const car = (
    <>
      <path d="M2,128h36v-7l-6,-1l-6,-6h-12l-6,6l-6,1z" fill="#17212b" />
      <circle cx="10" cy="129" r="3.2" fill="#17212b" stroke="#fff" strokeWidth="1.2" />
      <circle cx="30" cy="129" r="3.2" fill="#17212b" stroke="#fff" strokeWidth="1.2" />
      <rect x="36" y="121" width="3" height="3" fill="#c62828" />
    </>
  );

  return (
    <div className="mt-2 flex flex-col gap-0.5">
      <style>{css}</style>
      <div className="flex items-baseline justify-center gap-3.5 font-cond font-bold text-pencil">
        <div
          role="img"
          aria-label={`${v.toFixed(1)} miles`}
          className="whitespace-nowrap text-[64px] leading-none tabular-nums md:text-[96px]"
        >
          {tens > 0 && (
            <span className={s.wheel} aria-hidden="true">
              <span className={`${s.col} odoTens`}>{range(tens + 1).map((d) => <span key={d}>{d}</span>)}</span>
            </span>
          )}
          <span className={s.wheel} aria-hidden="true">
            <span className={`${s.col} odoOnes`}>{range(whole + 1).map((d) => <span key={d}>{d % 10}</span>)}</span>
          </span>
          <span aria-hidden="true">.</span>
          <span className={s.wheel} aria-hidden="true">
            <span className={`${s.col} odoTenths`}>{range(11).map((d) => <span key={d}>{d % 10}</span>)}</span>
          </span>
        </div>
        <div className="text-[26px] md:text-[34px]">mi</div>
        <div className={`${s.end} text-[20px] font-semibold text-ink-2 md:text-[24px]`}>{feet.toLocaleString('en-US')} ft</div>
      </div>

      <svg className={s.desk} viewBox="0 0 1180 250" role="img" aria-label={`Side elevation of the ${ariaName} from ${fromLabel} to ${toLabel}; a car drives across while its length is measured`} style={{ width: '100%', height: 'auto', overflow: 'hidden' }}>
        <path className={s.dim} d="M40,20H1140" stroke="#c62828" strokeWidth="2" fill="none" />
        <path d="M40,8V132M1140,8V132" stroke="#c62828" strokeWidth="1" strokeDasharray="4 4" />
        <path d="M40,20l12,-6v12z" fill="#c62828" />
        <path className={s.end} d="M1140,20l-12,-6v12z" fill="#c62828" />
        <rect x="0" y="172" width="1180" height="56" fill="#e3ecf2" />
        <g className={s.waves}><path d={waves} stroke="#a9bfcd" strokeWidth="1.5" fill="none" /></g>
        <path d={piles} stroke="#17212b" strokeWidth="1.4" />
        <path d="M8,172H40V132M1172,172H1140V132" stroke="#17212b" strokeWidth="2" fill="none" />
        <path d="M40,136H1140" stroke="#17212b" strokeWidth="7" fill="none" />
        <g className={s.car}><g transform="translate(40,0)">{car}</g></g>
        <g className={s.svgText} fontFamily="var(--font-barlow), Barlow, sans-serif" fontSize="15" fill="#3b4652">
          {ticks.map((t) => <text key={t} x={tx(t)} y="246" textAnchor={t === 0 ? 'start' : 'middle'}>{t === 0 ? '0 mi' : t}</text>)}
          <text x="1140" y="246" textAnchor="end">{v.toFixed(1)}</text>
        </g>
        <path d={[...ticks, v].map((t) => `M${tx(t)},228v8`).join('')} stroke="#3b4652" strokeWidth="1.2" />
      </svg>

      <svg className={s.phone} viewBox="0 0 400 190" role="img" aria-label={`Side elevation of the ${ariaName} from ${fromLabel} to ${toLabel}`} style={{ width: '100%', height: 'auto', overflow: 'hidden' }}>
        <path className={s.dimPhone} d="M20,22H380" stroke="#c62828" strokeWidth="2" fill="none" />
        <path d="M20,10V92M380,10V92" stroke="#c62828" strokeWidth="1" strokeDasharray="4 4" />
        <path d="M20,22l10,-5v10z" fill="#c62828" />
        <path className={s.end} d="M380,22l-10,-5v10z" fill="#c62828" />
        <rect x="0" y="122" width="400" height="40" fill="#e3ecf2" />
        <g className={s.waves}><path d={wavesM} stroke="#a9bfcd" strokeWidth="1.5" fill="none" /></g>
        <path d={pilesM} stroke="#17212b" strokeWidth="1.3" />
        <path d="M2,122H20V92M398,122H380V92" stroke="#17212b" strokeWidth="2" fill="none" />
        <path d="M20,95H380" stroke="#17212b" strokeWidth="6" fill="none" />
        <g className={s.carPhone}><g transform="translate(20,-40)">{car}</g></g>
        <g fontFamily="var(--font-barlow), Barlow, sans-serif" fontSize="14" fill="#3b4652">
          <text x="20" y="184">0 mi</text>
          <text x="200" y="184" textAnchor="middle">{(v / 2).toFixed(0)}</text>
          <text x="380" y="184" textAnchor="end">{v.toFixed(1)}</text>
        </g>
        <path d="M20,164v8M200,164v8M380,164v8" stroke="#3b4652" strokeWidth="1.2" />
      </svg>

      <div className="flex justify-between gap-3 font-cond text-[15px] font-semibold md:text-[19px]">
        <span>{fromLabel}</span>
        <span>{toLabel}</span>
      </div>
    </div>
  );
}
