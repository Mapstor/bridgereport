import drawings from '@/data/meta/drawings.json';
import type { Picture } from './schema';
import type { RowSlug, TypeSlug } from './type-data';

// Picture files of the drawings, parts named, for image search and for printing. Rendered by
// scripts/render_diagrams.cjs from the type pages themselves; run it again when a drawing changes.

export interface Diagram {
  src: string;
  w: number;
  h: number;
  title: string;
  alt: string;
}

const d = (file: string, h: number, title: string, alt: string): Diagram => ({ src: `/diagrams/${file}.png`, w: 1600, h, title, alt });

export const HUB_DIAGRAM = d('types-of-bridges', 984, 'Types of bridges', 'Chart of nine types of bridges in side view: beam, truss, arch, tied-arch, cantilever, suspension, cable-stayed, movable and rigid-frame bridge');

export const DIAGRAMS: Record<TypeSlug | RowSlug, Diagram[]> = {
  suspension: [d('suspension-bridge-parts', 818, 'Parts of a suspension bridge', 'Diagram of a suspension bridge with its parts named: main cable, tower, suspender, deck and anchorage')],
  'cable-stayed': [d('cable-stayed-bridge-parts', 782, 'Parts of a cable-stayed bridge', 'Diagram of a cable-stayed bridge with its parts named: tower, stay cable, deck and end pier')],
  truss: [
    d('types-of-truss-bridges', 811, 'Types of truss bridges', 'Chart of 12 truss types: king post, queen post, Howe, Pratt, Warren, Warren with verticals, Parker, bowstring, Whipple, Baltimore, Pennsylvania and K truss, members in compression red, in tension dark'),
    d('truss-bridge-parts', 793, 'Parts of a truss bridge', 'Diagram of a Pratt truss bridge with its parts named: top chord, bottom chord, vertical, diagonal, end post and joint'),
  ],
  arch: [d('arch-bridge-parts', 807, 'Parts of an arch bridge', 'Diagram of a deck arch bridge with its parts named: arch rib, crown, spandrel, springing, abutment and deck')],
  cantilever: [d('cantilever-bridge-parts', 793, 'Parts of a cantilever bridge', 'Diagram of a cantilever bridge with its parts named: anchor arm, cantilever arm, suspended span, main pier and anchor pier')],
  beam: [
    d('types-of-beam-and-girder-bridges', 937, 'Types of beam and girder bridges', 'Cross-sections of nine types of beam and girder bridge: multi-beam, slab, adjacent box beams, tee beam, channel beam, spread box beams, two girders with floor beams, segmental box girder and steel deck girder'),
    d('beam-bridge-parts', 743, 'Parts of a beam bridge', 'Diagram of a beam bridge with its parts named: deck, beam or girder, bearing, pier and abutment'),
  ],
  drawbridge: [d('types-of-movable-bridges', 655, 'Types of movable bridges', 'Diagram of the three types of movable bridges, opened: bascule bridge, vertical lift bridge and swing bridge')],
  trestle: [d('trestle-bridge-parts', 868, 'Parts of a trestle bridge', 'Diagram of a trestle bridge from the side and one of its frames from the front, with the parts named: bent, cap, post, sway brace, stringer and deck')],
  viaduct: [d('viaduct-parts', 855, 'Parts of a viaduct', 'Diagram of a stone viaduct with its parts named: pier, arch, deck and abutment')],
  swing: [d('swing-bridge-parts', 843, 'Parts of a swing bridge', 'Diagram of a swing bridge from above, opened, with its parts named: pivot pier, swing span, rest pier and channel')],
};

/** the top of each list on one sheet */
export const LIST_DIAGRAMS = {
  longest: d('longest-bridges-in-the-us', 1357, 'The ten longest bridges in the US, drawn to one scale', 'Chart of the ten longest bridges in the United States drawn to one scale, from the 24.1-mile Lake Pontchartrain Causeway down'),
  spans: d('longest-bridge-spans-in-the-us', 1357, 'The ten longest bridge spans in the US, drawn to one scale', 'Chart of the ten longest bridge spans in the United States drawn to one scale, from the 4,260-foot Verrazzano-Narrows Bridge down'),
  tallest: d('tallest-bridges-in-the-us', 819, 'The tallest bridges in the US, side by side', 'Drawing of the towers of the tallest bridges in the United States side by side, from the 746-foot Golden Gate Bridge down, with the Statue of Liberty for scale'),
  highest: d('highest-bridges-in-the-us', 819, 'The highest bridges in the US, side by side', 'Drawing of the highest bridges in the United States above their canyons, from the 956-foot Royal Gorge Bridge down, with the Statue of Liberty for scale'),
};

/** what image search should know of a famous bridge's page: its scale drawing and its picture */
export const famousImages = (slug: string): string[] => [...((drawings as Record<string, number>)[slug] ? [`/diagrams/${slug}-diagram.png`] : []), `/pictures/${slug}.png`];

/** the scale drawing of a famous bridge as a picture file, with its figures; data/meta/drawings.json holds the heights */
export function famousDiagrams(f: { slug: string; ref: string; call: string }, says: string, picture: Picture): Diagram[] {
  const h = (drawings as Record<string, number>)[f.slug];
  return [
    ...(h ? [d(`${f.slug}-diagram`, h, `${f.call}, drawn to scale`, `Scale drawing of ${f.ref}: ${says}`)] : []),
    { ...picture, title: `${f.call}, a picture` },
  ];
}
