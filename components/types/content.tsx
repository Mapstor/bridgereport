import type { ReactNode } from 'react';
import { formatNumber } from '@/lib/data';
import { share, type TypeBridge, type TypeData, type TypeSlug } from '@/lib/type-data';
import { BeamSection, MovableKind, StayPattern, TrussPattern } from '@/components/look/TypeExtras';
import { TextLink } from '@/components/look/Sheet';

// What each page about a bridge type says. Mechanics in plain words, every count from data/types.

export interface TypeContent {
  /** "Suspension bridge" */
  name: string;
  plural: string;
  title: (d: TypeData) => string;
  description: (d: TypeData) => string;
  headline: (d: TypeData) => ReactNode;
  lede: ReactNode;
  caption: ReactNode;
  parts: [string, string][];
  works: string[];
  extra?: (d: TypeData) => { title: string; lede?: ReactNode; body: ReactNode };
  good: string[];
  bad: string[];
  faq: (d: TypeData, k: Facts) => [string, string][];
}

/** sentences the page works out once: the longest, the oldest, the leading states */
export interface Facts {
  longest: TypeBridge;
  second: TypeBridge;
  oldest: TypeBridge;
  /** "California" */
  topState: string;
  topCount: number;
  nextState: string;
  nextCount: number;
  national: number;
  place: (b: TypeBridge) => string;
}

const n = formatNumber;
const ft = (b: TypeBridge) => `${n(Math.round(b.maxSpanFt ?? 0))} feet`;
const the = (b: TypeBridge) => (/^\S+['’]s /.test(b.title) ? b.title : b.named ? `the ${b.title.replace(/^The /, '')}` : `the bridge carrying ${b.road} over ${b.over}`);
const cell = 'flex flex-col gap-1.5';
const h3 = 'm-0 font-cond text-[24px] font-bold leading-tight';
const p = 'm-0 text-[17px] leading-normal text-ink-2';

const TRUSSES: [string, string, string][] = [
  ['king-post', 'King post', 'The simplest truss: two leaning timbers, a tie along the bottom and one post that is pulled, not pushed. For short spans.'],
  ['queen-post', 'Queen post', 'A king post stretched by a beam across the top. The two posts hang the floor from it.'],
  ['howe', 'Howe', 'The long diagonals are pushed and the verticals pulled. That suited timber diagonals with iron rods between them, as in many covered bridges.'],
  ['pratt', 'Pratt', 'The Howe turned round: the long diagonals are pulled and the short verticals pushed. Long thin steel is better at being pulled, so this became the common steel truss.'],
  ['warren', 'Warren', 'A row of equal triangles without verticals. The diagonals take turns being pushed and pulled.'],
  ['warren-posts', 'Warren with verticals', 'The posts carry the floor halfway along each triangle and take almost no force from the rest.'],
  ['parker', 'Parker', 'A Pratt with a curved top. It is deepest in the middle, where the bending is largest, and saves steel at the ends.'],
  ['bowstring', 'Bowstring', 'The top chord is an arch and the bottom chord its string. Under an even load the diagonals have nothing to do.'],
  ['whipple', 'Whipple', 'A Pratt whose diagonals reach across two panels, for deeper trusses and longer spans.'],
  ['baltimore', 'Baltimore', 'A Pratt with every panel cut in half by short extra members, so that the floor is held up at more points.'],
  ['pennsylvania', 'Pennsylvania', 'A Parker with the panels cut in half: the curved top of one, the short extra members of the other.'],
  ['k', 'K truss', 'Two half diagonals meet in the middle of each post and form a K. Shorter members buckle less easily.'],
];
const BEAMS: [string, string, string][] = [
  ['Stringer/Multi-beam or Girder', 'Beams or girders side by side', 'I-shaped beams of steel or concrete under a slab. The everyday highway bridge.'],
  ['Slab', 'Slab', 'A flat plate of concrete and nothing else. For short crossings.'],
  ['Box Beam - Multiple', 'Box beams side by side', 'Hollow concrete beams laid against each other; their tops are the road.'],
  ['Tee Beam', 'Tee beam', 'Slab and beams cast in one piece, so that the slab helps the beam.'],
  ['Channel Beam', 'Channel beam', 'Concrete channels turned upside down, set next to each other.'],
  ['Box Beam - Single/Spread', 'Spread box beams', 'Hollow beams set apart, with a slab across them.'],
  ['Girder and Floorbeam', 'Two girders with floor beams', 'Two deep girders at the edges and cross beams between them.'],
  ['Segmental Box Girder', 'Segmental box girder', 'One wide hollow girder made of short pieces, pulled together with steel cables.'],
  ['Orthotropic', 'Steel deck girder', 'A ribbed steel plate instead of a concrete slab, which saves weight.'],
];

export const TYPES: Record<TypeSlug, TypeContent> = {
  suspension: {
    name: 'Suspension bridge',
    plural: 'Suspension bridges',
    title: (d) => `Suspension Bridges: How They Work, and All ${d.m} in the US`,
    description: (d) => `How a suspension bridge carries its load, with every part drawn, and all ${d.m} suspension road bridges in the US on a map, with spans and ages.`,
    headline: (d) => <>A suspension bridge hangs its road from cables draped over towers. The US has {d.m} of them.</>,
    lede: (
      <>
        <strong className="text-ink">The road hangs on ropes from two main cables, and the cables run over the towers to anchorages at both ends.</strong> All the weight ends up as a pull in the cables and a push down the towers. That is why one span can cross more than 4,000 feet of water without a pier in it.
      </>
    ),
    caption: 'The red dashes run the way the load does: up the ropes, along the cables, down the towers and into the anchorages.',
    parts: [
      ['Main cable', 'Thousands of parallel steel wires bound into one. It is only ever pulled, and pulling is what steel does best.'],
      ['Tower', 'Holds the cables up. They press straight down on it.'],
      ['Suspender', 'A vertical rope that hands the weight of the road to the cable.'],
      ['Deck', 'The road, stiffened by a truss or a shallow steel box so that wind and traffic do not make it swing.'],
      ['Anchorage', 'A block of concrete, or solid rock, that holds the pull of the cables at each end.'],
    ],
    works: [
      'A car presses down on the deck, which could not carry it far on its own.',
      'The suspenders, spaced evenly along the deck, pass the weight up to the main cables.',
      'The cables pull on the tops of the towers, which carry the load straight down to the bedrock.',
      'What is left is a sideways pull at the ends of the cables. The anchorages hold it.',
    ],
    good: ['The longest reach of any type of bridge.', 'No piers in the channel, so big ships can pass.', 'Little material for the distance it covers.', 'The deck can be hung piece by piece, without scaffolding in the water.'],
    bad: ['It is flexible. Wind brought down the first Tacoma Narrows Bridge in 1940, four months after it opened.', 'It needs firm ground or enormous blocks of concrete to anchor the cables.', 'Over a few hundred feet, other types are cheaper.', 'The main cables cannot simply be replaced, so they have to be kept dry for as long as the bridge stands.'],
    faq: (d, k) => [
      ['What is a suspension bridge?', 'A bridge whose road hangs from cables. The main cables run over two or more towers and are anchored in the ground at both ends; vertical ropes connect them to the deck.'],
      ['How does a suspension bridge work?', 'The deck pulls on the ropes, the ropes on the main cables, the cables press the towers down and pull on the anchorages. The cables are only pulled and the towers only pushed, so both can be slim for the load they carry.'],
      ['What are the main parts of a suspension bridge?', 'Main cables, towers, suspenders, deck and anchorages.'],
      ['What is the longest suspension bridge in the US?', `By main span ${the(k.longest)} in New York, ${ft(k.longest)} between its towers, ahead of ${the(k.second)} with ${ft(k.second)}. From end to end the Mackinac Bridge in Michigan is longer, 5 miles.`],
      ['What is the oldest suspension bridge in the US?', `In the inventory it is ${the(k.oldest)}, from ${k.oldest.year} (${k.place(k.oldest)}).`],
      ['How many suspension bridges are in the US?', `${d.m}. The federal inventory holds ${d.m - d.added.length} on public roads, filed as ${d.n} records because twin spans and both banks of a border river are counted separately. The privately owned Ambassador Bridge in Detroit is not in it. Footbridges are not counted.`],
      ['Which state has the most suspension bridges?', `${k.topState} with ${k.topCount}, then ${k.nextState} with ${k.nextCount}.`],
      ['What is the difference between a suspension and a cable-stayed bridge?', 'In a suspension bridge the deck hangs from a curved main cable that is anchored in the ground. In a cable-stayed bridge straight cables run from the towers to the deck itself, and nothing has to be anchored on shore.'],
    ],
  },
  'cable-stayed': {
    name: 'Cable-stayed bridge',
    plural: 'Cable-stayed bridges',
    title: (d) => `Cable-Stayed Bridges: How They Work, and All ${d.m} in the US`,
    description: (d) => `How a cable-stayed bridge works and how it differs from a suspension bridge, drawn, with all ${d.m} in the US on a map: spans, ages and ratings.`,
    headline: (d) => <>A cable-stayed bridge ties its road straight to its towers. The US has {d.m} of them, nearly all built since 1980.</>,
    lede: (
      <>
        <strong className="text-ink">Straight cables run from the towers directly to the deck.</strong> The pull on one side of a tower balances the pull on the other, so the bridge needs no anchorages on shore. It covers the middle ground: spans that are long for a girder and short for a suspension bridge.
      </>
    ),
    caption: 'The red dashes run the way the load does: from the deck along the cables to the towers, and down.',
    parts: [
      ['Tower', 'Also called a pylon. It takes the pull of every cable and stands taller above the road than a suspension tower of the same span.'],
      ['Stay cable', 'A straight bundle of steel strands from the tower to one point of the deck. One can be replaced without taking the bridge down.'],
      ['Deck', 'It is pushed together by the slanted cables, so it has to be stiff, and it keeps the whole bridge in balance.'],
      ['End pier', 'Holds down the far end of the side span and keeps the tower from leaning.'],
    ],
    works: [
      'The deck presses on the cables, each of which holds up one short piece of it.',
      'A slanted cable pulls two ways: up on the deck, and inward along it. The deck takes that push.',
      'At the tower the pulls from left and right cancel out. Only the weight is left, straight down.',
      'So the deck can be built outward from both sides of a tower at once, always in balance.',
    ],
    extra: () => ({
      title: 'Types of cable-stayed bridges: fan, harp and semi-fan',
      lede: <p className="m-0">The cables can be arranged three ways.</p>,
      body: (
        <div className="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-3">
          <div className={cell}><StayPattern kind="fan" label="Fan: all cables start at the top of the tower" /><h3 className={h3}>Fan</h3><p className={p}>All cables start at the top. They stand steep and carry well, but there is little room to fix so many to one spot.</p></div>
          <div className={cell}><StayPattern kind="semi" label="Semi-fan: cables start close together near the top" /><h3 className={h3}>Semi-fan</h3><p className={p}>The cables start close together below the top: nearly as good as a fan, and easier to build.</p></div>
          <div className={cell}><StayPattern kind="harp" label="Harp: parallel cables" /><h3 className={h3}>Harp</h3><p className={p}>Parallel cables, spread over the height of the tower. It looks tidy from every side but needs more steel.</p></div>
        </div>
      ),
    }),
    good: ['No anchorages, so it can stand on ground that would not hold a suspension bridge.', 'Stiffer in the wind than a suspension bridge.', 'Quick to build outward from the towers.', 'A single cable can be replaced.'],
    bad: ['It does not reach as far as a suspension bridge.', 'The towers have to be tall.', 'The cable ends need protection from water and salt.', 'Many cables mean many parts to inspect.'],
    faq: (d, k) => [
      ['What is a cable-stayed bridge?', 'A bridge whose deck is held up by straight cables that run directly to one or more towers.'],
      ['What is the difference between a cable-stayed and a suspension bridge?', 'Look at the cables. Straight lines from the tower to the road mean cable-stayed. A long curve with vertical ropes hanging from it means suspension. A suspension bridge also needs anchorages in the ground at both ends; a cable-stayed one does not.'],
      ['What is the longest cable-stayed bridge in the US?', `${the(k.longest).replace(/^t/, 'T')} between Detroit and Windsor, Ontario, open since July 27, 2026, with a main span of ${ft(k.longest)}. Entirely inside the country it is the new ${k.second.title} in Corpus Christi, Texas, with ${ft(k.second)}, opened in June 2025.`],
      ['How many cable-stayed bridges are in the US?', `${d.m}. The 2025 inventory holds ${d.m - d.added.length}, filed as ${d.n} records because twin spans and both banks are counted separately. Two opened after it was filed: the new Harbor Bridge in Corpus Christi and the Gordie Howe in Detroit.`],
      ['What is the oldest cable-stayed bridge in the US?', `The oldest on a public road in the inventory is ${the(k.oldest)}, from ${k.oldest.year} (${k.place(k.oldest)}).`],
      ['Are cable-stayed bridges in good condition?', `Better than most: ${share(d.good, d.n)} are rated good and ${share(d.poor, d.n)} poor, against ${k.national.toFixed(1)}% poor among all US bridges. They are young; half were built after ${d.year}.`],
      ['Which state has the most?', `${k.topState} with ${k.topCount}, then ${k.nextState} with ${k.nextCount}. Bridges between two states count in both.`],
    ],
  },
  truss: {
    name: 'Truss bridge',
    plural: 'Truss bridges',
    title: () => 'Truss Bridges: 12 Types of Truss Drawn, With Their Forces',
    description: (d) => `Pratt, Howe, Warren and nine more trusses drawn with the force in every member, how a truss bridge works, and where the last ${n(d.n)} in the US stand.`,
    headline: (d) => <>A truss bridge carries its load on triangles. {n(d.n)} are left on US roads, and {share(d.poor, d.n)} of them are rated poor.</>,
    lede: (
      <>
        <strong className="text-ink">Straight members are joined into triangles, and a triangle cannot change its shape.</strong> So each member is only pushed or pulled along its length, never bent, and that gives a stiff bridge out of little steel. They are the old guard of the road network: half of those left were built before 1935.
      </>
    ),
    caption: 'A Pratt truss with the same load on every joint of the floor. Red members are pushed together, dark ones pulled apart; the thicker the line, the larger the force. Worked out for this drawing.',
    parts: [
      ['Top chord', 'Pushed together along its whole length, most of all in the middle.'],
      ['Bottom chord', 'Pulled apart, like the string of a bow.'],
      ['Vertical', 'A post or a hanger, depending on the pattern.'],
      ['Diagonal', 'Carries the load from panel to panel toward the ends. Its slope decides whether it is pushed or pulled.'],
      ['End post', 'Brings everything down to the support. One of the hardest-pushed members.'],
      ['Joint', 'Where members meet, on a pin in old bridges and on riveted or bolted plates in later ones.'],
    ],
    works: [
      'The floor rests on cross beams that end at the joints, so the load enters the truss only there.',
      'The top chord is squeezed and the bottom chord stretched, as in a beam, but with a lot of air between them.',
      'The diagonals and verticals hand the load from joint to joint until it reaches the ends.',
      'If one important member fails, the load may have no other way out. That is why trusses get closer inspections.',
    ],
    extra: () => ({
      title: 'Types of truss bridges',
      lede: (
        <p className="m-0">
          Each pattern below carries the same load on every joint of its floor. We solved the forces: <strong className="text-pencil">red members are pushed</strong>, <strong className="text-ink">dark ones are pulled</strong>, and grey ones have nothing to do. The inventory records only whether the road runs through the truss or on top of it, so there is no count by pattern.
        </p>
      ),
      body: (
        <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {TRUSSES.map(([id, name, text]) => (
            <div key={id} id={id} className={`${cell} scroll-mt-20`}>
              <TrussPattern id={id} label={`${name} truss with the pushed members in red and the pulled ones in dark ink`} />
              <h3 className={h3}>{name}{/truss|Warren w/i.test(name) ? '' : ' truss'}</h3>
              <p className={p}>{text}</p>
            </div>
          ))}
        </div>
      ),
    }),
    good: ['Very stiff for its weight.', 'Made of short pieces that fit on a truck or a railroad car.', 'It can carry the road on top, between its sides or both.', 'A damaged member can often be repaired or replaced.'],
    bad: ['Hundreds of joints that collect dirt and rust.', 'Losing one member can bring the bridge down.', 'A through truss limits the height and width of what can pass.', 'It takes many hands to build, paint and inspect.'],
    faq: (d, k) => [
      ['What is a truss bridge?', 'A bridge whose load is carried by a frame of straight members joined in triangles. In a through truss you drive between the two sides, in a pony truss the sides have no bracing over the road, and in a deck truss the road runs on top.'],
      ['How does a truss bridge work?', 'The triangles turn the load into pushes and pulls along the members. The top is squeezed, the bottom is stretched, and the diagonals pass the load toward the ends.'],
      ['What are the most common types of truss?', 'Pratt, Warren and Howe, and the Parker, which is a Pratt with a curved top. Most steel road trusses are Pratts, Parkers or Warrens; many timber covered bridges are Howe trusses.'],
      ['What is the difference between a Pratt and a Howe truss?', 'The way the diagonals lean. In a Pratt they fall toward the middle of the bridge and are pulled; in a Howe they rise toward it and are pushed.'],
      ['What is the longest truss bridge in the US?', `${the(k.longest).replace(/^t/, 'T')} between Pennsylvania and New Jersey, with a main span of ${ft(k.longest)}. It is a cantilever truss, like ${the(k.second)} in New Orleans with ${ft(k.second)}.`],
      ['How many truss bridges are left in the US?', `${n(d.n)} in the 2025 inventory: ${n(d.designs['Truss - Thru'].n)} through and pony trusses and ${n(d.designs['Truss - Deck'].n)} deck trusses. Half of them were built before ${d.year}.`],
      ['Which state has the most truss bridges?', `${k.topState} with ${n(k.topCount)}, then ${k.nextState} with ${n(k.nextCount)}.`],
      ['Are truss bridges safe?', `They are old and it shows: ${share(d.poor, d.n)} are rated poor, against ${k.national.toFixed(1)}% of all US bridges, and ${n(d.closed)} are closed. A bridge that cannot carry legal loads has to be posted or closed.`],
    ],
  },
  arch: {
    name: 'Arch bridge',
    plural: 'Arch bridges',
    title: () => 'Arch Bridges: How They Work, the Types, and the Longest in the US',
    description: (d) => `How an arch bridge turns its load into a push against the ground, with its parts and types drawn, and where the ${n(d.n)} on US roads stand.`,
    headline: (d) => <>An arch bridge turns its load into a push against the ground. {n(d.n)} of them carry US roads.</>,
    lede: (
      <>
        <strong className="text-ink">The curve sends the weight sideways and down into the abutments, and the ground pushes back.</strong> Every part of the arch is squeezed, which suits stone and concrete, materials that crack when they are pulled. Half of the arches still on US roads were built before 1930.
      </>
    ),
    caption: 'The red dashes run the way the load does: along the arch to both feet, where it pushes outward against the rock.',
    parts: [
      ['Arch rib', 'The curve itself, in stone, concrete or steel. It is squeezed from end to end.'],
      ['Crown', 'The highest point. In a stone arch the keystone sits here.'],
      ['Spandrel', 'The space between arch and road: open with columns, as here, or filled with earth behind walls.'],
      ['Springing', 'Where the curve starts.'],
      ['Abutment', 'The foundation that takes the push. If it gives way, the arch flattens and falls.'],
      ['Deck', 'The road. It can run on top of the arch, through it or hang from it.'],
    ],
    works: [
      'The road presses on the arch through the columns.',
      'Each piece of the arch leans on the next one and passes the load along the curve.',
      'At the feet the load arrives slanted: part of it presses down, part of it pushes outward.',
      'Rock or a heavy abutment holds the outward push. A tied arch holds it with a tie between its own two feet.',
    ],
    extra: (d) => ({
      title: 'Types of arch bridges',
      lede: <p className="m-0">Deck, through or tied: what sets them apart is where the road runs and what holds the feet together.</p>,
      body: (
        <div className="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-3">
          <div className={cell}><Arches kind="deck" /><h3 className={h3}>Deck arch bridge</h3><p className={p}>The road is above the arch. The usual form over a deep valley, and for small stone and concrete bridges: {n(d.designs['Arch - Deck'].n)} in the inventory.</p></div>
          <div className={cell}><Arches kind="through" /><h3 className={h3}>Through arch bridge</h3><p className={p}>The arch starts below the road and rises above it. The middle of the road hangs from it. With tied arches there are {n(d.designs['Arch - Thru'].n)}.</p></div>
          <div className={cell}><Arches kind="tied" /><h3 className={h3}>Tied arch bridge</h3><p className={p}>Also called a bowstring arch. A tie along the road holds the two feet together, so it can stand on soft river banks.</p></div>
        </div>
      ),
    }),
    good: ['Strong and long-lasting: stone arches from the 1800s still carry traffic.', 'Works in stone and plain concrete, which cost little.', 'Suits deep valleys with rock on both sides.', 'Built of stone or concrete, it needs little upkeep.'],
    bad: ['It needs ground that can take a sideways push, or a tie.', 'It has to be held up until the curve is closed.', 'Piers and curve take up room that ships could use.', 'The filled stone kind is heavy.'],
    faq: (d, k) => [
      ['What is an arch bridge?', 'A bridge carried by one or more curved ribs that press against their supports at both ends.'],
      ['How does an arch bridge work?', 'The load travels along the curve to the abutments. The whole arch is squeezed, and the ground at its feet holds the outward push.'],
      ['What is a tied arch bridge?', 'An arch whose two feet are held together by a tie along the road, the way a string holds a bow. The tie takes the outward push, so the piers only have to carry weight.'],
      ['What are the parts of an arch bridge?', 'Arch rib or ring, crown (with the keystone in a stone arch), spandrel, springing, abutments and deck.'],
      ['What is the longest arch bridge in the US?', `${the(k.longest).replace(/^t/, 'T')} in West Virginia, whose steel arch spans ${ft(k.longest)}. ${the(k.second).replace(/^t/, 'T')} between New York and New Jersey comes second with ${ft(k.second)}.`],
      ['How many arch bridges are in the US?', `${n(d.n)} on public roads. ${k.topState} has the most, ${n(k.topCount)}, then ${k.nextState} with ${n(k.nextCount)}.`],
      ['What is the oldest arch bridge in the US?', 'The Frankford Avenue Bridge over Pennypack Creek in Philadelphia, a stone arch of 1697. It is also the oldest bridge in the country that still carries a road.'],
      ['Are arch bridges in good condition?', `${share(d.poor, d.n)} are rated poor, about twice the national ${k.national.toFixed(1)}%. Half of them were built before ${d.year}.`],
    ],
  },
  cantilever: {
    name: 'Cantilever bridge',
    plural: 'Cantilever bridges',
    title: (d) => `Cantilever Bridges: How They Work, and ${d.m} in the US`,
    description: (d) => `How a cantilever bridge balances on its piers, with every part drawn, and ${d.m} cantilever road bridges in the US with their spans, ages and ratings.`,
    headline: (d) => <>A cantilever bridge balances on its piers and holds the middle between two arms. We count {d.m} on US roads.</>,
    lede: (
      <>
        <strong className="text-ink">From each main pier one arm reaches back to the shore and one out over the water, like a seesaw held down at one end.</strong> The two outer arms carry a shorter span between them. Nothing has to stand in the channel while it is built, which made it the way to cross big rivers before cable-stayed bridges.
      </>
    ),
    caption: 'The red dashes run the way the load does: from the middle out along the arms to the two main piers. The dashed lines mark the span that hangs between the arms.',
    parts: [
      ['Anchor arm', 'Reaches back to the shore. It balances the other arm and is held down at its end.'],
      ['Cantilever arm', 'Reaches out over the water with nothing under its tip.'],
      ['Suspended span', 'An ordinary truss that hangs between the tips of the two arms.'],
      ['Main pier', 'Carries almost everything.'],
      ['Anchor pier', 'Often pulled up instead of pushed down: it keeps the shore end from lifting.'],
    ],
    works: [
      'The load in the middle rests on the tips of the two cantilever arms.',
      'Each arm bends down like a diving board, so its top is stretched and its bottom squeezed. That is the reverse of a beam on two supports.',
      'The bending is largest over the main pier, which is why the truss is deepest there.',
      'The anchor arm on the other side of the pier keeps the seesaw level.',
    ],
    good: ['It is built outward from the piers, with ships passing underneath.', 'It reaches farther than a simple truss of the same weight.', 'A pier that settles a little does less harm than under a continuous truss.'],
    bad: ['Heavy and full of members to paint and inspect.', 'The joints where the middle span hangs are weak points and need care.', 'Cable-stayed bridges now do the same job with less steel, so few are built.'],
    faq: (d, k) => [
      ['What is a cantilever bridge?', 'A bridge whose main span is made of arms that stick out from piers on both sides. Usually the arms hold a shorter span between their tips.'],
      ['How does a cantilever bridge work?', 'Each arm is balanced over its pier by a second arm that reaches back to the shore and is held down there. The two arms over the water then carry the middle.'],
      ['What is the longest cantilever bridge in the US?', `${the(k.longest).replace(/^t/, 'T')} over the Delaware River, with a main span of ${ft(k.longest)}, ahead of ${the(k.second)} in New Orleans with ${ft(k.second)}.`],
      ['Is every cantilever bridge a truss?', 'No. The big old ones are steel trusses, and those are listed here. Many concrete box girder bridges are also built as cantilevers, piece by piece from the piers, but once the halves are joined in the middle they work as one long beam.'],
      ['How many cantilever bridges are in the US?', `The federal inventory has no code for them; it files them as trusses. Matching it with the bridges that Wikidata marks as cantilevers gives ${d.m} road bridges. There may be more.`],
      ['Are cantilever bridges safe?', `${share(d.poor, d.n)} of those listed are rated poor. Half were built before ${d.year}. A bridge that cannot carry legal loads has to be posted or closed.`],
    ],
  },
  beam: {
    name: 'Beam bridge',
    plural: 'Beam and girder bridges',
    title: () => 'Beam and Girder Bridges: How They Work, and the 9 Kinds',
    description: (d) => `How a beam bridge carries its load, its parts, and the nine kinds of beam and girder bridge drawn in cross-section, with how many of each the US has.`,
    headline: (d) => <>A beam bridge is a stiff deck resting on supports. {n(d.n)} US bridges are built that way, more than any other type.</>,
    lede: (
      <>
        <strong className="text-ink">The load bends the beam: the top is squeezed, the bottom is stretched.</strong> Twice the span means four times the bending, so long beams have to be deep, and most beam bridges stay short. Half of them span 50 feet or less.
      </>
    ),
    caption: 'The dashed line shows, much too large, how a beam bends. The red dashes run the way the load does: along the beam to the nearest supports, and down.',
    parts: [
      ['Deck', 'The slab the road runs on. It passes the load to the beams.'],
      ['Beam or girder', 'Does the work. A girder is a big beam, usually one that carries smaller ones.'],
      ['Bearing', 'A pad or hinge that lets the beam grow in summer, shrink in winter and turn a little under load.'],
      ['Pier', 'A support between the ends.'],
      ['Abutment', 'The support at each end, which also holds back the bank.'],
    ],
    works: [
      'A truck on the deck bends the beams under it, by a fraction of an inch.',
      'The bottom of the beam is stretched. In a concrete beam steel bars or tightened cables take that pull.',
      'The beam passes the load to its bearings, and they pass it straight down.',
      'If the beam runs on over a pier in one piece, its neighbors help, and it can be shallower.',
    ],
    extra: (d) => ({
      title: 'The 9 types of beam and girder bridges',
      lede: <p className="m-0">Each one sawn through, as you would see it from the end of a cut, with the number in the 2025 inventory.</p>,
      body: (
        <div className="grid grid-cols-1 gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {BEAMS.map(([code, name, text]) => {
            const x = d.designs[code];
            return (
              <div key={code} className={cell}>
                <BeamSection code={code} label={`Cross-section: ${name.toLowerCase()}`} />
                <h3 className={`${h3} flex flex-wrap items-baseline justify-between gap-x-3`}>{name}<span className="text-pencil">{n(x.n)}</span></h3>
                <p className={p}>{text} Typical span {x.span} feet.</p>
              </div>
            );
          })}
        </div>
      ),
    }),
    good: ['Simple, cheap and quick to build.', 'Beams can be made in a factory and lifted in overnight.', 'If one of several beams is damaged, the others share its load.', 'Nothing stands above the road.'],
    bad: ['Its reach is short. The longest US girder spans are about 750 feet, and most stay under 150.', 'Long spans need deep beams, which take away headroom below.', 'A wide river needs many piers.', 'Leaking joints over the piers let salt water onto the beam ends.'],
    faq: (d, k) => [
      ['What is a beam bridge?', 'A bridge whose deck lies on beams that rest on a support at each end. A log across a stream is the oldest kind.'],
      ['How does a beam bridge work?', 'The beam bends under the load. Its top is pushed together, its bottom pulled apart, and the supports carry the weight straight down.'],
      ['What is the difference between a beam and a girder bridge?', 'Size and role more than principle. A girder is a large beam, often one that carries smaller beams. The federal inventory counts both under one code.'],
      ['How many beam bridges are in the US?', `${n(d.n)}, which is ${share(d.n, 624193)} of all highway bridges in the inventory. Texas has the most, ${n(d.states[0][1])}.`],
      ['How far can a beam bridge span?', `The typical main span is ${d.span} feet. The longest girder spans in the country are about 750 feet, among them ${the(k.second)} in California.`],
      ['Are beam bridges in good condition?', `${share(d.good, d.n)} are rated good and ${share(d.poor, d.n)} poor. Half were built before ${d.year}.`],
    ],
  },
  drawbridge: {
    name: 'Drawbridge',
    plural: 'Drawbridges',
    title: (d) => `Drawbridges: How They Open, and All ${d.m} in the US by State`,
    description: (d) => `Bascule, lift and swing bridges in motion, and all ${d.m} movable road bridges in the US on a map and listed by state, with their age and rating.`,
    headline: (d) => <>A drawbridge moves out of the way of ships. The US has {d.m} on its roads: some tip up, some rise and some turn.</>,
    lede: (
      <>
        <strong className="text-ink">Engineers call them movable bridges, and there are three common kinds: bascule, vertical lift and swing.</strong> All three let a low bridge cross a shipping channel, where a fixed one would need long, steep ramps. The price is that traffic has to wait when a ship comes through.
      </>
    ),
    caption: 'Red marks what makes it move easily: the counterweights of the bascule and the lift, the turning bearing of the swing.',
    parts: [
      ['Bascule bridge', 'One or two leaves tip up like a seesaw. A counterweight behind the pivot balances the leaf, so the motors only fight friction and wind. Bascule is French for seesaw.'],
      ['Vertical lift bridge', 'The span rises between two towers like an elevator and stays level. Counterweights as heavy as the span go down as it goes up.'],
      ['Swing bridge', 'The span turns on a pier in the middle of the channel until it points along the river.'],
    ],
    works: [
      'The bridge tender stops traffic, lowers the gates and pulls the locks that hold the span in place.',
      'Motors turn the leaf, lift the span or swing it aside. The weight is balanced, so they need little power.',
      'The vessel goes through.',
      'The span comes back, the locks close, the gates open.',
    ],
    good: ['No high ramps, so it fits into a town.', 'Open, a bascule or swing bridge puts no limit on how tall a ship may be.', 'Cheaper to build than a high bridge over a narrow channel.'],
    bad: ['Traffic stops for every tall vessel.', 'Machinery that has to work every time, and someone to run it.', 'Joints and moving parts wear: these bridges are rated poor far more often than others.', 'A lift bridge still limits the height of ships, and a swing bridge leaves its pier in the channel.'],
    faq: (d, k) => [
      ['What is a drawbridge?', 'A bridge with a span that can be raised, lifted or turned to let vessels pass. Castles had them too, to keep people out; engineers call the modern ones movable bridges.'],
      ['How does a drawbridge work?', 'A counterweight or a central bearing balances the moving span. Electric motors then only have to overcome friction and wind, and open it within a few minutes.'],
      ['What is a bascule bridge?', 'A drawbridge that tips up. Its span, in one leaf or two, turns on a pivot at the shore end like a seesaw, and a counterweight behind the pivot balances it.'],
      ['What are the three types of movable bridges?', `Bascule, vertical lift and swing. The inventory holds ${d.designs['Movable - Bascule'].n} records of bascules, ${d.designs['Movable - Lift'].n} of lift bridges and ${d.designs['Movable - Swing'].n} of swing bridges.`],
      ['How many drawbridges are in the US?', `${d.m} on public roads, filed as ${d.n} records because twin spans are counted separately. Railroad drawbridges come on top; the highway inventory does not hold them.`],
      ['Which state has the most drawbridges?', `${k.topState} with ${k.topCount}, then ${k.nextState} with ${k.nextCount}. Louisiana's are mostly swing bridges over bayous, Florida's mostly bascules, many of them over the Intracoastal Waterway.`],
      ['What is the longest drawbridge in the US?', `Among the filed main spans, ${the(k.longest)} (${k.place(k.longest)}) with ${ft(k.longest)}. The filed figure is the longest span of the bridge, which is not always the one that moves.`],
      ['Are drawbridges in worse condition than other bridges?', `Yes: ${share(d.poor, d.n)} are rated poor, against ${k.national.toFixed(1)}% of all US bridges, and ${d.closed} are closed.`],
    ],
  },
  swing: {
    name: 'Swing bridge',
    plural: 'Swing bridges',
    title: (d) => `Swing Bridges: How They Turn, and All ${d.m} in the US`,
    description: (d) => `How a swing bridge turns on its pier, seen from above, and all ${d.m} swing bridges on US roads on a map and in a list, with their age and rating.`,
    headline: (d) => <>A swing bridge turns on a pier to let ships pass. US roads have {d.m} of them, nearly half in Louisiana.</>,
    lede: (
      <>
        <strong className="text-ink">The moving span rests on a round pier in the middle of the channel and turns a quarter circle, until it points along the river.</strong> Its two arms balance each other, so little power is needed. Vessels pass on either side of the pier.
      </>
    ),
    caption: 'Seen from above: the span turns, a vessel passes, the span turns back. The dashed outline is the fender that protects the open span.',
    parts: [
      ['Pivot pier', 'A round pier with a ring of rollers or one big bearing on top. It carries the whole moving span.'],
      ['Swing span', 'Two arms of equal weight. Closed, it is locked to the road at both ends.'],
      ['Rest pier', 'Holds the end of the span when it is closed. Wedges or jacks lift the ends a little so that they do not bounce.'],
      ['Channel', 'Open water on each side of the pivot pier. The pier itself is in the way, which is the main drawback.'],
    ],
    works: [
      'The tender stops traffic, pulls back the wedges at the ends and frees the span.',
      'A motor turns a small gear along a ring on the pivot pier.',
      'After a quarter turn the span lies along the river, over its own fender.',
      'The vessel passes, the span turns back and is locked again.',
    ],
    good: ['It needs no counterweight and no towers.', 'Open, it sets no limit on height.', 'Low and light, so it suits flat country with soft ground, such as the Louisiana bayous.'],
    bad: ['The pivot pier stands in the middle of the channel, where barges can hit it.', 'The span needs room to turn, so nothing can be built close by.', 'The ends have to be freed before it can turn, which takes time.', 'Few are built today.'],
    faq: (d, k) => [
      ['What is a swing bridge?', 'A movable bridge whose span turns sideways on a pier, like a door on a pivot in its middle.'],
      ['How does a swing bridge work?', 'The span is balanced on a bearing in the middle. A motor turns it by ninety degrees, and vessels pass on both sides.'],
      ['How many swing bridges are in the US?', `${d.m} on public roads. ${k.topState} has ${k.topCount} of them, ${k.nextState} ${k.nextCount}. Many more carry railroads, which the highway inventory does not hold.`],
      ['What is the largest swing bridge in the US?', `By the filed span, ${the(k.longest)} (${k.place(k.longest)}), ${ft(k.longest)}. The George P. Coleman Memorial Bridge at Yorktown, Virginia, has two swing spans end to end.`],
      ['What is the oldest swing bridge in the US?', `The oldest year on file belongs to ${the(k.oldest)} (${k.place(k.oldest)}): ${k.oldest.year}. The date can be that of an earlier bridge at the same place.`],
      ['Is a swing bridge the same as a swinging bridge?', 'No. A swinging bridge is a small suspension footbridge that sways under your feet. A swing bridge turns on a pier.'],
      ['Are swing bridges in good condition?', `${share(d.poor, d.n)} are rated poor, against ${k.national.toFixed(1)}% of all US bridges.`],
    ],
  },
};

function Arches({ kind }: { kind: 'deck' | 'through' | 'tied' }) {
  const INK = '#17212b';
  const road = kind === 'deck' ? 34 : kind === 'through' ? 78 : 96;
  const [a, z, foot, crown] = kind === 'deck' ? [40, 260, 118, 42] : kind === 'through' ? [34, 266, 122, 20] : [40, 260, 92, 18];
  const ctrl = 2 * crown - foot;
  const y = (x: number) => { const t = (x - a) / (z - a); return (1 - t) ** 2 * foot + 2 * (1 - t) * t * ctrl + t * t * foot; };
  const posts = Array.from({ length: 11 }, (_, i) => a + ((z - a) * (i + 1)) / 12).filter((x) => Math.abs(y(x) - road) > 5).map((x) => `M${x.toFixed(1)},${y(x).toFixed(1)}V${road}`).join('');
  return (
    <svg viewBox="0 0 300 136" role="img" aria-label={`${kind} arch`} className="block h-auto w-full">
      <rect x="0" y="126" width="300" height="10" fill="#dfe9f0" />
      {kind === 'tied' ? <path d="M24,102h32v28h-32zM244,102h32v28h-32z" fill="#d5dce3" stroke={INK} strokeWidth="1.6" /> : <path d={`M0,${road + 4}H14L${a - 6},${foot - 6}L${a + 10},${foot + 8}V136H0ZM300,${road + 4}H286L${z + 6},${foot - 6}L${z - 10},${foot + 8}V136H300Z`} fill="#d5dce3" stroke={INK} strokeWidth="1.6" />}
      <path d={posts} stroke={INK} strokeWidth="1.6" />
      <path d={`M${a},${foot}Q150,${ctrl} ${z},${foot}`} stroke={INK} strokeWidth="7" fill="none" />
      <path d={`M0,${road}H300`} stroke={INK} strokeWidth="5" />
      {kind === 'tied' && <path d={`M${a},${road}H${z}`} stroke="#c62828" strokeWidth="5" />}
    </svg>
  );
}

/** the three movable kinds in a row, the head of the drawbridge page */
export function Movables() {
  const kinds: ['bascule' | 'lift' | 'swing', string][] = [['bascule', 'Bascule'], ['lift', 'Vertical lift'], ['swing', 'Swing']];
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-3">
        {kinds.map(([k, name]) => (
          <div key={k} className="flex flex-col gap-1">
            <MovableKind kind={k} label={`${name} bridge opening for a boat`} />
            <span className="font-cond text-[22px] font-bold">{k === 'swing' ? <TextLink href="/types-of-bridges/swing">{name}</TextLink> : name}</span>
          </div>
        ))}
      </div>
      <figcaption className="text-[15px] text-ink-2">{TYPES.drawbridge.caption}</figcaption>
    </figure>
  );
}
