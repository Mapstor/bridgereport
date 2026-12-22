import { drivePath, type Drive } from '@/lib/drives';

// The counties with a drive of their own: name, bridges, miles from stop to stop.
export default function DriveList({ drives, names }: { drives: Drive[]; /** print the state too */ names?: Record<string, string> }) {
  return (
    <ul className="m-0 list-none gap-x-12 p-0 text-[17px] sm:columns-2 lg:columns-3">
      {drives.map((d) => (
        <li key={d.st + d.slug} className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-rule py-2">
          <a href={drivePath(d)} className="font-semibold underline decoration-1 underline-offset-2 hover:text-pencil">
            {d.name}
            {names ? `, ${names[d.st]}` : ''}
          </a>
          <span className="flex-none text-right tabular-nums text-ink-2">{d.stops.length + d.unplaced.length} bridges</span>
        </li>
      ))}
    </ul>
  );
}
