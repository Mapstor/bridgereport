import s from './look.module.css';

// A live tally: wheels turn at the bridge's average daily traffic, counting vehicles since the
// page opened, while two lanes of cars stream across the deck. CSS only; reduced motion shows the
// daily figure and parked traffic.

function range(n: number) {
  return Array.from({ length: n }, (_, i) => i);
}

export default function TrafficHero({ adt, name, place }: { adt: number; name: string; place: string }) {
  const perSec = adt / 86400;
  const wheels = 6;
  const css = range(wheels)
    .map((i) => {
      const period = (10 ** (i + 1)) / perSec; // seconds per full turn of wheel i (0 = ones)
      return `.tally${i}{animation:tallySpin ${period.toFixed(2)}s steps(10) infinite}`;
    })
    .join('\n');
  const spacing = 120;
  const speed = 160; // drawing units per second
  const carsE = range(Math.ceil(1180 / spacing) + 2).map((k) => k * spacing - spacing);
  const car = (flip: boolean) => {
    const c = flip ? '#8a96a3' : '#17212b';
    return (
      <g transform={flip ? 'scale(-1,1)' : undefined}>
        <path d="M2,128h36v-7l-6,-1l-6,-6h-12l-6,6l-6,1z" fill={c} />
        <circle cx="10" cy="129" r="3.2" fill={c} stroke="#fff" strokeWidth="1.2" />
        <circle cx="30" cy="129" r="3.2" fill={c} stroke="#fff" strokeWidth="1.2" />
      </g>
    );
  };
  return (
    <div className="flex flex-col gap-2">
      <style>{`@keyframes tallySpin{from{transform:translateY(0)}to{transform:translateY(-10em)}}\n${css}\n@media (prefers-reduced-motion:reduce){[class*="tally"]{animation:none}.tallyLive{display:none}.tallyStatic{display:flex!important}}`}</style>
      <div className="tallyStatic hidden flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold" style={{ display: 'none' }}>
        <span className="text-[56px] leading-none text-pencil tabular-nums md:text-[88px]">{adt.toLocaleString('en-US')}</span>
        <span className="text-[22px] text-pencil md:text-[30px]">vehicles a day</span>
      </div>
      <div className="tallyLive flex flex-wrap items-baseline gap-x-4 gap-y-1 font-cond font-bold">
        <span className="whitespace-nowrap text-[56px] leading-none text-pencil tabular-nums md:text-[88px]" aria-hidden="true">
          {range(wheels)
            .reverse()
            .map((i) => (
              <span key={i} className={s.wheel}>
                <span className={`${s.col} tally${i}`}>
                  {range(11).map((d) => (
                    <span key={d}>{d % 10}</span>
                  ))}
                </span>
              </span>
            ))}
        </span>
        <span className="text-[22px] text-pencil md:text-[30px]">vehicles since you opened this page</span>
      </div>
      <p className="m-0 text-[17px] text-ink-2">
        Counting at the rate of {name}, {place}: {adt.toLocaleString('en-US')} vehicles a day, about {perSec.toFixed(1)} a second.
      </p>
      <svg viewBox="0 96 1180 104" role="img" aria-label={`Traffic streaming both ways across ${name}`} className="block h-auto w-full" style={{ overflow: 'hidden' }}>
        <rect x="0" y="168" width="1180" height="32" fill="#eef2f6" />
        <path d={range(Math.floor(1100 / 55) + 1).map((i) => `M${40 + i * 55},146V168`).join('')} stroke="#17212b" strokeWidth="1.4" />
        <path d="M8,168H40V140M1172,168H1140V140" stroke="#17212b" strokeWidth="2" fill="none" />
        <path d="M40,142H1140" stroke="#17212b" strokeWidth="7" />
        <g className={s.lane} style={{ animationDuration: `${(spacing / (speed * 0.8)).toFixed(2)}s`, animationDirection: 'reverse', ['--run' as string]: `${spacing}px` }}>
          {carsE.map((x) => (
            <g key={`w${x}`} transform={`translate(${x + 60},2)`}>
              {car(true)}
            </g>
          ))}
        </g>
        <g className={s.lane} style={{ animationDuration: `${(spacing / speed).toFixed(2)}s`, ['--run' as string]: `${spacing}px` }}>
          {carsE.map((x) => (
            <g key={`e${x}`} transform={`translate(${x},6)`}>
              {car(false)}
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
