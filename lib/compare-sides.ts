import 'server-only';
import { allFamous, type Famous } from './famous';
import type { Side } from './compare';

// What /compare-bridges and its card for other sites need to know about each famous bridge.

const side = (f: Famous): Side => ({
  slug: f.slug, name: f.call, ref: f.ref, place: f.place, kind: f.kind, ft: f.length.ft, miles: !!f.length.miles, lengthNote: f.length.note,
  span: f.span?.ft ?? null, tower: f.tower?.ft ?? null, towerNote: f.tower?.note ?? null, deck: f.deck?.ft ?? null, deckNote: f.deck?.note ?? null, above: f.deck?.above ?? null, under: f.under?.ft ?? null,
  year: f.year, opened: !!f.opened, adt: f.adt?.n ?? null, adtYear: f.adt?.year ?? null, foot: f.foot ? (f.foot.yes ? (f.foot.part ? 'part' : 'yes') : 'no') : null, parts: f.keep, floats: f.design === 'Floating',
});

let all: Side[] | null = null;
/** the famous bridges that still stand, best known first */
export const compareSides = (): Side[] => (all ??= allFamous().filter((f) => !f.gone).map(side));

/** the pair the tool opens with */
export const FIRST_PAIR: [string, string] = ['golden-gate-bridge', 'brooklyn-bridge'];
