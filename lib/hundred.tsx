import { Fig } from '@/components/look/Sheet';
import type { HundredFact } from '@/components/look/HundredBridges';
import { formatNumber as n } from './data';
import { family } from './bridge-types';
import { usStats } from './stats';

/** "If America had 100 bridges": what the buttons of the figure say, on /us-bridge-statistics and in the card for other sites */
export function hundredFacts(): { facts: HundredFact[]; year: number } {
  const d = usStats();
  const hundred = (v: number) => Math.round((100 * v) / d.total);
  const culverts = family('culvert').n;
  const short = d.lengths[0][1] + d.lengths[1][1];
  const quiet = d.volumes[0];
  const facts: HundredFact[] = [
    { key: 'poor', label: 'in poor condition', n: hundred(d.poor), text: <><Fig>{n(d.poor)}</Fig> bridges are rated poor: deck, superstructure, substructure or culvert is at 4 or lower on a scale that ends at 9. {n(d.poorOpen)} of them are open to traffic.</> },
    { key: 'old', label: '50 years or older', n: hundred(d.over50), text: <><Fig>{n(d.over50)}</Fig> were built in {d.year - 50} or earlier. {n(d.over100)} have passed 100.</> },
    { key: 'water', label: 'over water', n: hundred(d.under.water), text: <><Fig>{n(d.under.water)}</Fig> cross a river, a creek or other water. {n(d.under.road)} cross another road and {n(d.under.rail)} a railroad.</> },
    { key: 'culvert', label: 'culverts', n: hundred(culverts), text: <><Fig>{n(culverts)}</Fig> are culverts, pipes or concrete boxes under the road. The inventory counts them from 20 feet up.</> },
    { key: 'short', label: 'shorter than 100 feet', n: hundred(short), text: <><Fig>{n(short)}</Fig> are shorter than 100 feet. Half of all bridges are under {d.medianFt} feet; {n(d.lengths[4][1])} records are longer than a mile.</> },
    { key: 'limit', label: 'with a posted weight limit', n: hundred(d.posted), text: <><Fig>{n(d.posted)}</Fig> are posted: heavy trucks have to go another way. {n(d.closed)} are closed altogether.</> },
    { key: 'quiet', label: 'with under 100 vehicles a day', n: hundred(quiet[1]), text: <><Fig>{n(quiet[1])}</Fig> carry fewer than 100 vehicles a day. The busiest 1% carry {d.top1}% of all crossings.</> },
  ];
  return { facts, year: d.year };
}
