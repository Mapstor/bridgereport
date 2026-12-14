import s from './look.module.css';

// Odometer for a whole number (DESIGN.md, "The drive"): each digit wheel rolls to its
// final figure, lower wheels turning more laps, all stopping together. CSS only.

interface CounterProps {
  value: number;
  name: string; // unique per page, letters only: used for the keyframe names
  duration?: number;
  delay?: number;
  decimals?: number;
  className?: string;
  label?: string; // accessible text; defaults to the formatted number
  linear?: boolean; // keep pace with the car instead of easing out
}

export default function Counter({ value, name, duration = 3, delay = 0.8, decimals = 0, className = '', label, linear = false }: CounterProps) {
  const ease = linear ? 'linear' : 'cubic-bezier(.25,.7,.3,1)';
  const text = value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  let seen = 0;
  const css: string[] = [];
  const parts = [...text].map((ch, i) => {
    if (!/[0-9]/.test(ch)) return <span key={i} aria-hidden="true">{ch}</span>;
    const d = Number(ch);
    seen += 1;
    const laps = Math.min(seen - 1, 3); // leftmost wheel rolls once, the rest spin more
    const stop = laps * 10 + d;
    const cls = `${name}W${i}`;
    css.push(
      `@keyframes ${cls}{from{transform:translateY(0)}to{transform:translateY(-${stop}em)}}`,
      `.${cls}{animation:${cls} ${duration}s ${ease} ${delay}s both}`,
      `@media (prefers-reduced-motion:reduce){.${cls}{animation:none;transform:translateY(-${stop}em)}}`
    );
    return (
      <span key={i} className={s.wheel} aria-hidden="true">
        <span className={`${s.col} ${cls}`}>
          {Array.from({ length: stop + 1 }, (_, k) => (
            <span key={k}>{k % 10}</span>
          ))}
        </span>
      </span>
    );
  });
  return (
    <span role="img" aria-label={label ?? text} className={`inline-block whitespace-nowrap tabular-nums ${className}`}>
      <style>{css.join('\n')}</style>
      {parts}
    </span>
  );
}
