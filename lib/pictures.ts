import type { Picture } from './schema';
import type { RowSlug, TypeSlug } from './type-data';

// The picture of each page: drawn, 1600 x 900, no words in it (scripts/pictures/render.mjs). Google
// shows it small beside a result, other sites on a shared link.

const pic = (name: string, alt: string): Picture => ({ src: `/pictures/${name}.png`, w: 1600, h: 900, alt });

export const PIC = {
  us: pic('us-bridges-map', 'Map of the United States with a dot for every highway bridge, those rated poor in red'),
  longest: pic('longest-bridges', 'Drawing of two parallel bridges running to the horizon over open water'),
  spans: pic('longest-span-bridges', 'Drawing of a long suspension bridge over open water'),
  tallest: pic('tallest-bridges', 'Drawing of three bridge towers of different heights beside the Statue of Liberty'),
  scariest: pic('scariest-bridges', 'Drawing of a car climbing a steep, high bridge over rough water'),
  busiest: pic('busiest-bridges', 'Drawing of three road decks full of cars, one above the other'),
  worst: pic('worst-bridges', 'Drawing of a cracked bridge closed with red and white barriers'),
  oldest: pic('oldest-bridges', 'Drawing of an old stone arch bridge between trees'),
  historic: pic('historic-bridges', 'Drawing of an old steel truss bridge over a river'),
  near: pic('bridges-near-me', 'Drawing of a map with a red pin that holds a bridge'),
  compare: pic('compare-bridges', 'Drawing of two suspension bridges laid over each other at one scale'),
  statistics: pic('us-bridge-statistics', 'A hundred small bridges in ten rows, seven of them red'),
  lookup: pic('bridge-lookup', 'Drawing of a bridge under a magnifying glass'),
  types: pic('types-of-bridges', 'Drawing of four types of bridges: suspension, arch, truss and cable-stayed'),
  river: pic('bridges-over-a-river', 'Drawing of a river from above with five bridges over it'),
  city: pic('bridges-in-a-city', 'Drawing of a city from above, with its streets and seven bridges over its river'),
  oregon: pic('oregon-coast-bridges', 'Drawing of a concrete arch bridge over a bay on a hilly coast'),
  suspension: pic('suspension-bridge', 'Drawing of a suspension bridge'),
  stayed: pic('cable-stayed-bridge', 'Drawing of a cable-stayed bridge'),
  arch: pic('arch-bridge', 'Drawing of a steel arch bridge over a gorge'),
  archThru: pic('through-arch-bridge', 'Drawing of a bridge that hangs its road from a steel arch'),
  truss: pic('truss-bridge', 'Drawing of a steel truss bridge over a river'),
  trussDeck: pic('deck-truss-bridge', 'Drawing of a deck truss bridge over a gorge'),
  cantilever: pic('cantilever-bridge', 'Drawing of a cantilever truss bridge'),
  beam: pic('beam-bridge', 'Drawing of a beam bridge on concrete piers'),
  drawbridge: pic('drawbridge', 'Drawing of an open drawbridge with a sailboat passing through'),
  lift: pic('lift-bridge', 'Drawing of a vertical lift bridge raised for a sailboat'),
  swing: pic('swing-bridge', 'Drawing of an open swing bridge from above'),
  covered: pic('covered-bridge', 'Drawing of a red covered bridge over a stream'),
  culvert: pic('culvert-bridge', 'Drawing of a road over a concrete culvert with two openings'),
  trestle: pic('trestle-bridge', 'Drawing of a train on a tall timber trestle'),
  viaduct: pic('viaduct', 'Drawing of a stone viaduct with seven arches'),
} satisfies Record<string, Picture>;

export const TYPE_PICTURE: Record<TypeSlug | RowSlug, Picture> = {
  suspension: PIC.suspension, 'cable-stayed': PIC.stayed, truss: PIC.truss, arch: PIC.arch, cantilever: PIC.cantilever, beam: PIC.beam, drawbridge: PIC.drawbridge, swing: PIC.swing, trestle: PIC.trestle, viaduct: PIC.viaduct,
};

/** the dots of a state's bridges; the Virgin Islands have no map */
export const statePicture = (name: string): Picture =>
  /Virgin Islands/.test(name) ? PIC.beam : pic(`${(/^Washington, D/.test(name) ? 'District of Columbia' : name).toLowerCase().replace(/[.,]/g, '').replace(/ /g, '-')}-bridges-map`, `Map of ${name} with a dot for every highway bridge, those rated poor in red`);

/** a famous bridge, in its own setting */
export const famousPicture = (f: { slug: string; ref: string }, kind: string): Picture => pic(f.slug, `Drawing of ${f.ref}, ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}`);

/** the kind of bridge a record files, for the pages of single bridges */
export function kindPicture(design: string | null | undefined, covered = false): Picture {
  const d = design ?? '';
  if (covered) return PIC.covered;
  if (/^Culvert/.test(d)) return PIC.culvert;
  if (/^Suspension/.test(d)) return PIC.suspension;
  if (/Stayed/.test(d)) return PIC.stayed;
  if (/^Arch - Thru/.test(d)) return PIC.archThru;
  if (/^Arch/.test(d)) return PIC.arch;
  if (/^Truss - Deck/.test(d)) return PIC.trussDeck;
  if (/^Truss/.test(d)) return PIC.truss;
  if (/Lift/.test(d)) return PIC.lift;
  if (/Swing/.test(d)) return PIC.swing;
  if (/^Movable/.test(d)) return PIC.drawbridge;
  return PIC.beam;
}
