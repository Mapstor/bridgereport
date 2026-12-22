// Readable forms of the inventory's road (item 7) and crossing (item 6A) text, which states file
// in capitals with their own abbreviations: "RYERSON ROAD" / "CEDAR CRK" → "Ryerson Road" /
// "Cedar Creek". Only unambiguous abbreviations are spelled out; the filed text stays on the
// record page.

const STATES = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const KEEP = new Set(
  'TIA POW MIA US SR CR SH FM RM PR TR CTH STH USH CSAH MSAS NE NW SE SW RR CSX CSXT NS BNSF UP UPRR SPRR ATSF KCS CN CP GTW GTWRR NSRR NSRC BIA FDR MLK JFK LBJ II III IV VI VII VIII IX HOV LRT MBTA MTA MNRR LIRR NYCTA PATH SEPTA BART RTA DART MARTA PATCO CSS USFS TVA BLM FAS FAU FAP NFA IRR ML FR LRD NHS CTA RTD UTA'.split(' ')
);
const SMALL = new Set(['of', 'the', 'and', 'at', 'over', 'on', 'to', 'in', 'by', 'near', 'de', 'del', 'la', 'under', 'from', 'with']);
const BOUND: Record<string, string> = {
  NB: 'northbound', SB: 'southbound', EB: 'eastbound', WB: 'westbound', NBL: 'northbound', SBL: 'southbound', EBL: 'eastbound', WBL: 'westbound',
  'N/B': 'northbound', 'S/B': 'southbound', 'E/B': 'eastbound', 'W/B': 'westbound', 'N.B.': 'northbound', 'S.B.': 'southbound', 'E.B.': 'eastbound', 'W.B.': 'westbound',
  NORT: 'northbound', SOUT: 'southbound', NORTHB: 'northbound', SOUTHB: 'southbound', EASTB: 'eastbound', WESTB: 'westbound',
  NORTHBO: 'northbound', SOUTHBO: 'southbound', EASTBO: 'eastbound', WESTBO: 'westbound', NORTHBOU: 'northbound', SOUTHBOU: 'southbound', EASTBOU: 'eastbound', WESTBOU: 'westbound',
  NORTHBOUN: 'northbound', SOUTHBOUN: 'southbound', EASTBOUN: 'eastbound', WESTBOUN: 'westbound',
  NORTHBOUND: 'northbound', SOUTHBOUND: 'southbound', EASTBOUND: 'eastbound', WESTBOUND: 'westbound',
};
const ROAD_END: Record<string, string> = {
  RD: 'Road', ROA: 'Road', HY: 'Highway', ST: 'Street', STR: 'Street', AVE: 'Avenue', AV: 'Avenue', AVEN: 'Avenue', BLVD: 'Boulevard', BLV: 'Boulevard', BVD: 'Boulevard', DR: 'Drive', LN: 'Lane', LA: 'Lane', HWY: 'Highway', PKWY: 'Parkway',
  PKY: 'Parkway', PWY: 'Parkway', CT: 'Court', PL: 'Place', TPK: 'Turnpike', TPKE: 'Turnpike', EXPWY: 'Expressway', EXPY: 'Expressway', EXWAY: 'Expressway', EXPWAY: 'Expressway', FRWY: 'Freeway',
  FWY: 'Freeway', CIR: 'Circle', CSWY: 'Causeway', VIAD: 'Viaduct', BR: 'Bridge', BRG: 'Bridge', BRDG: 'Bridge', BRDGE: 'Bridge', BRIDG: 'Bridge', CONN: 'Connector', TRL: 'Trail', TER: 'Terrace', XING: 'Crossing', PIKE: 'Pike',
};
const ROAD_ANY: Record<string, string> = { CNTY: 'County', MEM: 'Memorial', MEML: 'Memorial', HWY: 'Highway', RTE: 'Route', RT: 'Route', JCT: 'Junction', BUS: 'Business' };
const WATER_END: Record<string, string> = {
  CR: 'Creek', CK: 'Creek', CRK: 'Creek', CREE: 'Creek', CRE: 'Creek', CREEK: 'Creek', RV: 'River', RIV: 'River', RVR: 'River', RIVR: 'River', RIVE: 'River', RIVER: 'River', R: 'River', BR: 'Branch', BRNCH: 'Branch', BRAN: 'Branch', FK: 'Fork',
  FRK: 'Fork', DTCH: 'Ditch', DT: 'Ditch', CHAN: 'Channel', CHNL: 'Channel', CNL: 'Canal', CAN: 'Canal', STRM: 'Stream', TRIB: 'Tributary', LK: 'Lake', RD: 'Road', ST: 'Street', AVE: 'Avenue', AV: 'Avenue', BLVD: 'Boulevard', DR: 'Drive',
  HWY: 'Highway', PKWY: 'Parkway', LN: 'Lane', RR: 'Railroad', RWY: 'Railway', RY: 'Railway', OFLOW: 'Overflow', REL: 'Relief', SL: 'Slough', SLU: 'Slough', GUL: 'Gulch', HOL: 'Hollow', CYN: 'Canyon', DRN: 'Drain', SWP: 'Swamp', BYU: 'Bayou', BAYO: 'Bayou', BAYOUS: 'Bayous', BK: 'Brook', RES: 'Reservoir',
};
const DIR: Record<string, string> = { N: 'North', S: 'South', E: 'East', W: 'West', NO: 'North', SO: 'South', EA: 'East', MID: 'Middle', LIT: 'Little', LTL: 'Little' };
// read the same in a road and in a crossing, wherever they stand
const ANYWHERE: Record<string, string> = { AVENU: 'Avenue', PKWAY: 'Parkway', LVL: 'Level', RDWY: 'Roadway', WATERWY: 'Waterway', BRG: 'Bridge', BRDG: 'Bridge', LNDG: 'Landing', CNCTR: 'Connector', CNCTRS: 'Connectors', RDS: 'Roads', STS: 'Streets', LOC: 'Local', RMP: 'Ramp', RMPS: 'Ramps', FRTG: 'Frontage', FRNTG: 'Frontage', RV: 'River', RIV: 'River', RVR: 'River', CRK: 'Creek', TENN: 'Tennessee', MISS: 'Mississippi', INTERCHG: 'Interchange', UNDERCRSG: 'Undercrossing', FLDWY: 'Floodway', FLDWAY: 'Floodway',
  AVE: 'Avenue', BLVD: 'Boulevard', BLV: 'Boulevard', PKWY: 'Parkway', PKY: 'Parkway', EXPWY: 'Expressway', EXPY: 'Expressway', EXWAY: 'Expressway', EXPWAY: 'Expressway', FRWY: 'Freeway', FWY: 'Freeway',
  TPK: 'Turnpike', TPKE: 'Turnpike', HWY: 'Highway', HIWAY: 'Highway', DTCH: 'Ditch', STRM: 'Stream', XING: 'Crossing', OPASS: 'Overpass', OVPS: 'Overpass', INTCHG: 'Interchange', CONN: 'Connector', CONNCTR: 'Connector', CONNECTO: 'Connector', CONNECTR: 'Connector', CONNS: 'Connectors',
  JR: 'Jr.', CNTY: 'County', TWP: 'Township', PKW: 'Parkway', HGWY: 'Highway', VIAD: 'Viaduct', CHNL: 'Channel', BYU: 'Bayou', RESV: 'Reservoir' };
const ALONE: Record<string, string> = { RD: 'road', ST: 'street', RDS: 'roads', STS: 'streets', RAMP: 'ramp', RAMPS: 'ramps' };
/** how a street name goes on after its type: "3RD ST SE", "MAIN ST (NB)" */
const AFTER_STREET = /^(?:\(|[NSEW]$|[NS][EW]$|[NSEW]B|NORTH|SOUTH|EAST|WEST|BRIDGE|VIADUCT|OVERPASS|RAMP|ON$|OFF$|EXT)/;
const FORKISH = new Set(['FK', 'FORK', 'FRK', 'BR', 'BRANCH', 'PRONG', 'CHANNEL', 'CHAN', 'CANAL', 'ARM', 'TRIB']);

const bare = (t: string) => t.replace(/[.,;:]+$/, '').toUpperCase();

function cap(t: string): string {
  if (/^Mc[A-Z]{3,}$/.test(t)) return t.slice(0, 3) + t.slice(3).toLowerCase(); // "McEVER"
  if (/[a-z]/.test(t) && !/^[a-z]+$/.test(t)) return t; // already cased by the state
  const u = t.toUpperCase();
  if (/^\(?[^AEIOUY\d]{2,}\)?$/.test(u) && /[A-Z]{2}/.test(u)) return u; // no vowel: an abbreviation (HCFCD, CST)
  if (/^\d+(ST|ND|RD|TH)$/.test(u)) return u.toLowerCase();
  if (/^[A-Z]{1,4}&[A-Z]{1,4}$/.test(u)) return u; // "L&N"
  if (/\d/.test(u)) return u;
  return u
    .toLowerCase()
    .replace(/(^|[-/(.])([a-z])/g, (_, a, b) => a + b.toUpperCase())
    .replace(/^(O|D|L)'([a-z])/i, (_, a, b) => `${a.toUpperCase()}'${b.toUpperCase()}`)
    .replace(/^Mc([a-z])/, (_, a) => `Mc${a.toUpperCase()}`);
}

/** route numbers as signs write them, whatever the state's prefix */
function route(s: string, st: string): string {
  let t = s;
  t = t.replace(/^(?:INTERSTATE(?: HIGHWAY| ROUTE)?|IS|IH|FAI|RTE I|I)[\s-]*0*(\d{1,3})(?=\D|$)/i, 'I-$1');
  if (st === 'OH' || st === 'IN') t = t.replace(/^IR[\s-]*0*(\d{1,3})(?=\D|$)/i, 'I-$1');
  t = t.replace(/^(?:USR|USH|U\.?\s?S\.?)(?:\s*(?:HIGHWAY|HWY|ROUTE|RTE|RT))?[\s-]*0*(\d{1,3})(?=\D|$)/i, 'US $1');
  t = t.replace(/^(?:S\.H\.|SH)[\s-]*0*(\d{1,4})(?=\D|$)/i, 'SH $1').replace(/^(?:S\.R\.|SR)[\s-]*0*(\d{1,4})(?=\D|$)/i, 'SR $1');
  if (st === 'NY' || st === 'NJ' || st === 'CT') t = t.replace(/^(?:RTE|RT|ROUTE)\.?\s+0*(\d{1,3}[A-Z]?)(?=\W|$)/i, 'Route $1');
  t = t.replace(new RegExp(`^${st}\\s+(?:ROUTE|RTE|RT)\\s+0*(\\d{1,3}[A-Z]?)(?=\\W|$)`, 'i'), st === 'MA' || st === 'CT' || st === 'NJ' || st === 'NY' ? 'Route $1' : `${st} $1`);
  if (st === 'MA') t = t.replace(/^ST\s+(\d{1,3}\s?[A-Z]?)(?=\W|$)/i, (_, n) => `Route ${n.replace(/\s/g, '')}`);
  t = t.replace(/^([A-Z]{2})[\s-]*0*(\d{1,4})(?=\D|$)/i, (m, a, n) => (STATES.has(a.toUpperCase()) && a.toUpperCase() === st ? `${a.toUpperCase()} ${n}` : m));
  return t;
}

function tokens(raw: string, st: string, water: boolean): string {
  // letters glued by the filing: "SIXTEENTHSTREET", "RD.EAST" stay as they are
  const list = raw.split(' ').filter(Boolean);
  const lastWord = (() => {
    for (let i = list.length - 1; i >= 0; i--) if (!BOUND[bare(list[i])] && !/^\(/.test(list[i])) return i;
    return list.length - 1;
  })();
  const word = (tok: string, i: number): string => {
    const b = bare(tok.replace(/^\(|\)$/g, ''));
    const tail = tok.slice(tok.replace(/[.,;:]+$/, '').length).replace(/\./g, '');
    const next = list[i + 1] ? bare(list[i + 1]) : '';
    if (BOUND[tok.toUpperCase()] || BOUND[b]) return (BOUND[tok.toUpperCase()] ?? BOUND[b]) + tail;
    if (/^I-\d/.test(tok)) return tok.toUpperCase();
    if (next === 'RR' && (/^[A-Z&]{2,3}$/.test(tok) || /^[^AEIOUY\s]{4}$/.test(tok)) && !SMALL.has(tok.toLowerCase())) return tok; // the line's reporting mark: "IHB RR"
    if ((b === 'RT' || b === 'RTE') && /^\d/.test(next)) return 'Route';
    if (b === 'RR' || b === 'RRS') {
      const named = i > 0 && !SMALL.has(list[i - 1].toLowerCase()) && !/^\d/.test(list[i - 1]);
      const many = b === 'RRS' || (i === 1 && /^(?:[2-9]|\d\d)$/.test(list[0]));
      return (named || (i === 0 && /^[A-Z]/.test(next)) ? 'Railroad' : 'railroad') + (many ? 's' : '') + tail;
    }
    if (ANYWHERE[b] && !(b === 'MISS' && !next)) return ANYWHERE[b] + tail;
    if (list.length === 1 && ALONE[b]) return ALONE[b];
    if (b === 'RD' && (i > 0 || next)) return 'Road' + tail;
    if (b === 'ST' && i > 0 && (/^\d+(?:ST|ND|RD|TH)$/.test(bare(list[i - 1])) || (next && AFTER_STREET.test(next)))) return 'Street' + tail;
    if (b === 'DR' && i > 0 && next && AFTER_STREET.test(next)) return 'Drive' + tail;
    if (b === 'AV' && i > 0 && next && AFTER_STREET.test(next)) return 'Avenue' + tail;
    if (b === 'TR' && i > 0 && i === lastWord && !/^\d/.test(next)) return 'Trail' + tail;
    if (water) {
      if (i === 0 && (b === 'BR' || b === 'BRANCH') && (next === 'OF' || next === 'TO')) return 'Branch';
      if (b === 'TRIB') return 'Tributary' + tail;
      if (b === 'UNN' || b === 'UNNAMED') return 'Unnamed';
      if (DIR[b] && next && (b === 'MID' ? FORKISH.has(next) : i === 0 || FORKISH.has(next)) && !/^\d/.test(next) && !(i + 2 === list.length && /^(?:ST|STREET|AVE|AVENUE)$/.test(next))) return DIR[b];
      if (b === 'BR' && i > 0 && tok.endsWith(')')) return 'Bridge';
      if (FORKISH.has(b) && b !== 'TRIB' && next && !/^\d/.test(next) && WATER_END[b]) return WATER_END[b];
      if (i > 0 && WATER_END[b] && (i === lastWord || /^(?:TRIB|TRIBUTARY|REL|RELIEF|OVERFLOW|OFLOW|DITCH|DTCH|AT)$/.test(next))) return WATER_END[b] + tail;
    } else {
      if (b === 'BR' && i > 0 && /^(?:RD|ROAD|RMP|RAMP|APPR)$/.test(next)) return 'Bridge';
      if (b === 'CO' && (next === 'RD' || next === 'ROAD' || next === 'HWY' || next === 'RTE' || next === 'RT')) return 'County';
      if (i === lastWord && i > 0 && ROAD_END[b] && !/^\d+$/.test(bare(list[i - 1] ?? ''))) return ROAD_END[b] + tail;
      if ((b === 'RD' || b === 'HWY' || b === 'RT' || b === 'RTE') && (/^\d/.test(next) || i === 1)) return b === 'RD' ? 'Road' : b === 'HWY' ? 'Highway' : 'Route';
      if (ROAD_ANY[b]) return ROAD_ANY[b] + tail;
    }
    if (b === 'ST' && next && !/^\d/.test(next) && i < lastWord) return 'St.';
    if (b === 'MT' && next && !/^\d/.test(next)) return 'Mt.';
    if (b === 'FT' && next && /^[A-Z]{3}/.test(next)) return 'Ft.';
    if (KEEP.has(b) || (STATES.has(b) && /^(?:\d|SR$|US$|RTE?$|HWY$|LINE$)/.test(next))) return tok.toUpperCase();
    if (/^[A-Z]$/.test(b) || (/^([A-Z])\1$/.test(b) && i === 1)) return b + tail; // initials, Missouri's Route JJ
    if (i > 0 && SMALL.has(tok.toLowerCase())) return tok.toLowerCase();
    return cap(tok.replace(/^\(|\)$/g, '')).replace(/([A-Za-z]{4,})\.$/, '$1');
  };
  return list
    .map((tok, i) => {
      const w = word(tok, i);
      return (tok.startsWith('(') && !w.startsWith('(') ? '(' : '') + w + (tok.endsWith(')') && !w.endsWith(')') ? ')' : '');
    })
    .join(' ');
}

/** a name on each side of "/", "&" or "and": "COWLITZ R/MAIN ST", "HOOD RIVER & RR" */
const JOINT = /(\s*\/\s*|\s+&\s*|&\s+|\s+AND\s+|(?<=[A-Z0-9]{2}|\))&(?=[A-Z]{2}|I-?\d))/i;
function phrase(s: string, st: string, water: boolean): string {
  if (/\b(?:NORFOLK & WESTERN|CHICAGO & NORTH|BOSTON & MAINE|CNO&TP|DM&IR|NYS&W|P&LE|W&LE|D&RGW|C&NW|AT&SF|D&RG)\b/i.test(s)) return tokens(route(s, st), st, water);
  return s
    .split(JOINT)
    .map((x, i) => (i % 2 ? (x.includes('/') ? '/' : /and/i.test(x) ? ' and ' : ' & ') : x ? tokens(route(x, st), st, water) : ''))
    .join('');
}

const RAILS: [RegExp, string][] = [
  [/\bR\s?\/\s?R\b|\bR\.\s?R\.(?=\W|$)|\bR&R\b|\bR-R\b/gi, 'RR'],
  [/\bRR (CSXT|NS)\b/g, '$1 RR'], // South Carolina's order
  [/\bNYS\s?&\s?W(?:\s?(?:RR|RAILROAD))?(?![A-Z])/gi, 'NYS&W RAILROAD'],
  [/\b(?:UPRR|UP\s?RR|U\.\s?P\.\s?RR|U\.?P\.? (?:RAIL\s?R\w*|RWY)|UN(?:ION)?\.? PAC(?:IFIC)?\.?(?:\s?(?:RR|RAIL\s?R\w*))?)(?![A-Z])/gi, 'UNION PACIFIC RAILROAD'],
  [/\bBNSF(?:\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*|R))?(?![A-Z])/gi, 'BNSF RAILWAY'],
  [/\b(?:BNRR|B\.?N\.?\s?RR|BURL(?:INGTON)? NO(?:RTHERN)?\.?(?:\s?(?:RR|RAIL\s?R\w*))?)(?![A-Z])/gi, 'BURLINGTON NORTHERN RAILROAD'],
  [/\b(?:NSRR|NSRC|NS\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*)|N\s?[&/-]\s?S\s?(?:RR|RAIL\s?R\w*)|NORFOLK (?:& |AND )?SOUTHERN(?:\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*|CORP))?)(?![A-Z])/gi, 'NORFOLK SOUTHERN RAILWAY'],
  [/\bCSXT?(?:\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*|TRANS\w*|TRA|TR))?(?![A-Z&])/gi, 'CSX RAILROAD'],
  [/\bKCS(?:\s?(?:RR|RY|RAIL\s?[RW]\w*))?(?![A-Z])/gi, 'KANSAS CITY SOUTHERN RAILWAY'],
  [/\b(?:SPRR|S\.?P\.?\s?RR)(?![A-Z])/gi, 'SOUTHERN PACIFIC RAILROAD'],
  [/\b(?:AT&SF|ATSF|AT & SF|A\.?T\.? ?& ?S\.?F\.?)(?:\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*))?(?![A-Z])/gi, 'SANTA FE RAILWAY'],
  [/\b(?:FEC(?:\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*))?)(?![A-Z])/gi, 'FLORIDA EAST COAST RAILWAY'],
  [/\b(?:ICG|IC|ICGRR)\s?(?:RR|RAIL\s?R\w*)(?![A-Z])/gi, 'ILLINOIS CENTRAL RAILROAD'],
  [/\b(?:N&W|N & W)\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*)(?![A-Z])/gi, 'NORFOLK & WESTERN RAILWAY'],
  [/\b(?:C&NW|CNW|C & NW)\s?(?:RR|RY|RAIL\s?[RW]\w*|TRANS\w*)(?![A-Z])/gi, 'CHICAGO & NORTH WESTERN RAILROAD'],
  [/\b(?:CMSTPP|CMSTP&P|CMST P&P)(?:\s?RR)?(?![A-Z])/gi, 'MILWAUKEE ROAD'],
  [/\b(?:MPRR|MOPAC(?:\s?RR)?|M\.?P\.?\s?RR|MISSOURI PACIFIC\s?RR|MO PAC\s?RR)(?![A-Z])/gi, 'MISSOURI PACIFIC RAILROAD'],
  [/\bNP\s?RR(?![A-Z])/gi, 'NORTHERN PACIFIC RAILROAD'],
  [/\bCSRR(?![A-Z])/gi, 'CSX RAILROAD'],
  [/\bNOR-SOU(?:\s?RR)?(?![A-Z])/gi, 'NORFOLK SOUTHERN RAILWAY'],
  [/\b(?:DRGW|D&RGW)\s?RR(?![A-Z])/gi, 'RIO GRANDE RAILROAD'],
  [/\bB\s?&\s?O(?:\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*|R))?(?![A-Z])/gi, 'B&O RAILROAD'],
  [/\bLIRR(?![A-Z])/gi, 'LONG ISLAND RAIL ROAD'],
  [/\bMNRR(?![A-Z])/gi, 'METRO-NORTH RAILROAD'],
  [/\b(?:BMRR|B&M\s?RR)(?![A-Z])/gi, 'BOSTON & MAINE RAILROAD'],
  [/(?<!NORFOLK )\b(?:SOU\.?\s?RR|SOUTHERN\s(?:RR|RY|RWY))(?![A-Z])/gi, 'SOUTHERN RAILWAY'],
  [/\bCONRAIL\s?(?:RR|RY|RWY|RAIL\s?[RW]\w*)(?![A-Z])/gi, 'CONRAIL'],
];
const RAILNAME = '(?:UNION PACIFIC RAILROAD|BNSF RAILWAY|BURLINGTON NORTHERN RAILROAD|NORFOLK SOUTHERN RAILWAY|CSX RAILROAD|KANSAS CITY SOUTHERN RAILWAY|SOUTHERN PACIFIC RAILROAD|SANTA FE RAILWAY|FLORIDA EAST COAST RAILWAY|ILLINOIS CENTRAL RAILROAD|NORFOLK & WESTERN RAILWAY|CHICAGO & NORTH WESTERN RAILROAD|MISSOURI PACIFIC RAILROAD|NORTHERN PACIFIC RAILROAD|B&O RAILROAD|RIO GRANDE RAILROAD|LONG ISLAND RAIL ROAD|METRO-NORTH RAILROAD|BOSTON & MAINE RAILROAD|CONRAIL)';
const RAIL_NEXT = new RegExp(`(${RAILNAME})\\.? +(?=[A-Z0-9])(?!(?:TRACKS?|YARDS?|SPUR|BRIDGE|OVERPASS|OP|LINES?|MAIN|RIGHT|AND|AT|OVER|SOUTH|NORTH|EAST|WEST|ABANDONED|ABAND|R O W|ROW)\\b)`, 'g');
const RAIL_PREV = new RegExp(`(?<!\\b(?:ABANDONED|ABAND|ABD|OVER|THE|OLD|FORMER|EX|AND|ON|AT|OF|TO))(?<=[A-Z0-9]) +(?=${RAILNAME})`, 'g');
/** the big railroads by name; the filed text calls one line UPRR, UP R.R. or UN PAC RR. Each is a
 *  thing of its own among those under the bridge, whether the file put commas around it or not */
const rails = (s: string) => {
  if (!/RR|R\/R|R\.\s?R|R&R|R-R|NYS|SOU|CSX|KCS|PAC|BNSF|NSRC|NS R|RAIL|NORFOLK|SF|FEC|CNW|STP/i.test(s)) return s;
  const r = RAILS.reduce((a, [from, to]) => a.replace(from, to), s).replace(/\b(ST|AVE?|RD|DR|BLVD|LN|PKWY|HWY|CR|CRK|CK|RIV|RVR|R|RIVER|CREEK|STREET|AVENUE|ROAD)\.?\s+(?=RR(?:\s|$|&|,|;))/g, '$1  ');
  return r.replace(RAIL_NEXT, '$1  ').replace(RAIL_PREV, '  ').replace(/\s*\(?\bAB(?:N?D|AND)\.?\)/gi, ' (abandoned)');
};

const NTH = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] ?? 'TH'}`;

/** "GR MIAMI R RIVERSIDE DR": the river, then the next thing under the bridge */
const afterRiver = (s: string) =>
  s.replace(/\b(CUYAHOGA|GREAT MIAMI|TRINITY|LOS ANGELES|ILLINOIS|KANSAS|KENTUCKY|SCHUYLKILL) RIVER\s+(?=[A-Z0-9])(?!(?:TRIB\w*|REL\w*|OVER\w*|OFLOW|BRANCH|SLOUGH|RD|ROAD|DR|DRIVE|AVE|ST|STREET|BLVD|PKWY|FLOOD\w*|AT|AND|TO|VIADUCT|BR|BRIDGE|BRDG|CROSSING|BACKWATER\w*|BANK|NO|[NSEW]|NB|SB|EB|WB|(?:NOR|SOU|EAS|WES)TH?BOUND)\b)/g, '$1 RIVER  ');

/** filing quirks that would confuse the word rules */
function tidy(raw: string): string {
  return raw
    .replace(/`/g, "'")
    .replace(/(\d)(CONN|RAMP|EXT|EXTENSION)\b/gi, '$1 $2') // "I-595Conn"
    .replace(/([A-Z0-9])\((?=[A-Z])/gi, '$1 (') // "RACCOON CR(ZION RD SE)"
    .replace(/\)(?=[A-Z])/gi, ') ') // "I-95 (SR-9)NB"
    .replace(/\b(?:ICWW|IWW|ICW|I\.\s?C\.\s?W\.(?:\s?W\.)?|I\.?\s?C\.?\s+W(?:ATERWA?Y|TRWY|W))(?![A-Z])/g, 'INTRACOASTAL WATERWAY')
    .replace(/\bST\.(?=[A-Z]{3})/gi, 'ST. ')
    .replace(/(?<!\b(?:COAL|PAPER|LUMBER|TIMBER|POWER|RAILROAD|RY) )\b(?:CO\.\s?RD|CO RD|CORD(?=\s+\d))\b\.?(?=(\d)?)/gi, (_, d) => `COUNTY ROAD${d ? ' ' : ''}`) // "CO.RD. 9", "MADISON CORD 19-B"
    .replace(/\bRVR\.(?=[A-Z])/g, 'RIVER  ')
    .replace(/\bAB(?:N|AN)?D\.?\s?RR\b/g, 'ABANDONED RAILROAD')
    .replace(/(?<=\b[A-Z]{3,})\.(?=[A-Z]{2,})/g, '. ') // "STATE.RD"
    .replace(/\bRVR\b/g, 'RIVER')
    .replace(/\bSO\.\s?RR\b/g, 'SOUTHERN RAILWAY')
    .replace(/\bOVERFLO$/g, 'OVERFLOW')
    .replace(/\bL(?:TL|IT)\.\s?(?=[A-Z]{3})/g, 'LITTLE ')
    .replace(/\bCOUNTY ROAD\s?(?:NO\.?|#)\s?(?=\d)/gi, 'COUNTY ROAD ') // "CO RD #861"
    .replace(/\b(I-?\s?\d{1,3}[A-Z]?)\s+(?:EB-WB|NB-SB|WB-EB|SB-NB)\b/g, '$1') // both directions
    .replace(/\s+\d{6}[A-Z]\b/g, '') // a railroad crossing's federal number: "I65 343316H"
    .replace(/\b(BLVD|AVE|RD|DR|HWY|PKWY)\.(?=[A-Z])/gi, '$1 ') // "BLVD.SB"
    .replace(/\b(I-\d{2,3})(?=[A-Z]{4,})/g, '$1 ') // "I-95DOUBLE DECKER"
    .replace(/\b([NS])\.\s?([EW])\.(?=\d)/g, '$1$2 ') // "S.W.3RD ST"
    .replace(/\bRTE?(?=\d)/g, 'ROUTE ')
    .replace(/\bRDWY RD\b/gi, 'ROADWAY')
    .replace(/\bWASH\.?\s?(?=(?:ST|STREET|AVE)\b)/gi, 'WASHINGTON ')
    .replace(/(?<=[A-Z0-9] )(RD|ST|AVE|BLVD|HWY|PKWY|DR|LN)-(?=[NSEW]B\b)/g, '$1 ') // "BENNING RD-WB"
    .replace(/(?<=[A-Z0-9] )(RD|ST|AVE|BLVD|HWY|PKWY|DR|LN)-(?=[A-Z&]{2,}|[A-Z] [A-Z]|[NSEW]{1,2} \d|I-?\d)/g, '$1  ') // "SW 8TH ST-NW 8TH ST": two streets
    .replace(/\b([NS][EW]|[NSEW])(?=\d{1,3}(?:ST|ND|RD|TH)\b)/g, '$1 ') // "SW8TH ST"
    .replace(/(?<=^|[\s/&(-])I(?=\d{2,3}[EW]?(?:\W|$))/g, 'I-') // "TO I75"
    .replace(/\bROUTE\s+0+(?=\d)/gi, 'ROUTE ')
    .replace(/\b([NSEW])\/B\b/g, '$1B')
    .replace(/\bO\/F\b/g, 'OVERFLOW')
    .replace(/\bNFSR\s*(?=\d)/g, 'FOREST ROAD ')
    .replace(/(?<=\s)([SUC])\.\s?([RS])\.\s*(?=\d)/gi, '$1$2 ') // "W/B S.R. 704"
    .replace(/\bCTY\.?\s+(?=ST(?:S|REETS?)?\b)/gi, 'CITY ')
    .replace(/\bCTY\.?\s+BR(?:IDGE)?\b\.?/gi, 'COUNTY BRIDGE')
    .replace(/\bCTY\.?\s+(?=(?:RD|ROAD|HWY|LINE)\b)/gi, 'COUNTY ')
    .replace(/\bSH\s?\/\s?(?=\d)/g, 'SH ')
    .replace(/\b([B-DF-HJ-NP-TV-XZ]{2,3})RR\b/g, '$1 RR') // "GWRR"
    .replace(/([A-Z]{3,}|\d(?:ST|ND|RD|TH))\s{2,}(?=(?:ROAD|RD|STREET|AVENUE|AVE|BOULEVARD|BLVD|DRIVE|LANE|PARKWAY|PKWY|HIGHWAY|HWY|BRIDGE|TURNPIKE)\.?$)/i, '$1 ') // "CLOVE  ROAD"
    .replace(/\b([A-Z]{1,3})\s{2,}(\d)/g, '$1 $2') // "I  93"
    .replace(/(\d)(NB|SB|EB|WB)L?\b/g, '$1 $2') // "NC16SBL"
    .replace(/\b(\d+)\s+(ST|ND|RD|TH)\b(?=\s+[A-Z]{2})/g, '$1$2') // "145 TH AVE"
    .replace(/\s*\([^)]*$/, '') // bracket cut off by the field length
    .replace(/\b(US|NC|SC|SR|SH|FM|LA|MD|VA|GA|FL|TX|CC|NJ|NY|PA|OH|WV|NH|VT)-?(\d{1,4})(BYP|BUS|ALT)?\b/g, (_, a, n, x) => `${a} ${n}${x ? ` ${{ BYP: 'Bypass', BUS: 'Business', ALT: 'Alt' }[x as 'BYP' | 'BUS' | 'ALT']}` : ''}`) // "US264BYP"
    .replace(/(\b(?:US|NC|SC|SR|SH|FM|LA|MD|VA|GA|FL|TX|NJ|NY|PA|OH|WV|NH|VT) \d{1,4}(?: Bypass| Business| Alt)?) (?=(?:US|NC|SC|SR|SH|FM|LA|MD|VA|GA|FL|TX|NJ|NY|PA|OH|WV|NH|VT) \d)/g, '$1/') // "US 64 US 264"
    .replace(/\s+(?:NB|EB)\s?&\s?(?:SB|WB)\b/g, '') // both directions
    .replace(/\s+UNDER$/i, '')
    .replace(/\s*\(?\bCLOSED\b\)?/gi, '')
    .replace(/\s+KM\.?\s*\d+(?:\.\d+)?\b/gi, '') // "PR 145 KM 1.0"
    .replace(/(\d)\s+\d+(?:\.\d+)?\s*KM\b/gi, '$1') // "PR 890 0.4 KM"
    .replace(/\s+(?:RT|LT)\.?\s+(?:LANES?|LNS?)\b/gi, '') // "I-26 RT LANE"
    .replace(/(^|[\s/&(])(\d{1,3}) (?=(?:ST|STREET|AVE|AVENUE|TERR?|TERRACE|PL|PLACE|STR)\b)/gi, (m, a: string, n: string, at: number, all: string) => (/(?:\b(?:US|SR|SH|I|IH|IR|RT|RTE|ROUTE|NJ|NY|PA|CT|MA|MD|VA|WV|OH|KY|TN|NC|SC|GA|FL|AL|LA|AR|OK|TX|HWY|HIGHWAY|RD|ROAD|CR|CO|NO|KM|MI|MP|PCT|BLK|FM|PR|LOOP|ST)\.?|[#.-]|\d)$/i.test(all.slice(0, at)) ? m : `${a}${NTH(Number(n))} `)) // "378 AVE"
    .replace(/(?<=[\s/&(])(?:IH|INTERSTATE)[\s-]*0*(\d{1,3}[EW]?)(?=\W|$)/gi, 'I-$1') // "& IH 20"
    .replace(/(?<=[\s/&(])I\s+0*(\d{2,3}[EW]?)(?=\W|$)/g, 'I-$1') // "TO WB I 394"
    .replace(/(?<=[\s/&(])(?:USH|USR)[\s-]*0*(\d{1,3})(?=\W|$)/gi, 'US $1')
    .replace(/_+/g, ' ')
    .trim();
}

/** shorthand one state's inspectors use throughout */
function local(s: string, state: string): string {
  if (/^(?:AR|OK|KS|CO)$/.test(state)) s = s.replace(/\bL(?:IL|IT|TL)\.?\s+(?=ARK\b)/gi, 'LITTLE ').replace(/\bARK\.?\s?(?=R(?:IV(?:ER)?|VR|V)\b)/gi, 'ARKANSAS ');
  if (state === 'SD') s = s.replace(/\bMO\.?\s+(?=R(?:IV(?:ER)?|VR|V)\b)/gi, 'MISSOURI ').replace(/\(LK\s/g, '(LAKE ');
  if (state === 'IL') s = s.replace(/\bSAN\.?\s?(?:DRAIN\.?)?\s?&\s?SHIP CAN(?:AL)?\b\.?/gi, 'SANITARY & SHIP CANAL');
  if (state === 'NJ') s = s.replace(/\bHUD\.?\s?CO\.?\s?EXT\b\.?/gi, 'HUDSON COUNTY EXTENSION');
  if (state === 'OH' || state === 'WV') s = s.replace(/\b(?:WLG|WHLNG)\.?\s?CR\b\.?/gi, 'WHEELING CREEK');
  if (state === 'KY' || state === 'TN') s = s.replace(/\bKY LAKE\b/gi, 'KENTUCKY LAKE');
  s = s.replace(/\b(?:STATE )?ROUTE (?=(?:US|NJ|NY|PA|VA|MD)[ -]\d)/gi, '');
  if (state === 'VA') s = s.replace(/^STATE (?:ROUTE|RTE?\.?)\s+(?=\d)/i, 'VA ').replace(/\bINTERSTATE RT\.?\s?(?=\d)/gi, 'I-');
  // two letters for the county: "La Cnty Rd 224-1" in Laramie County
  if (state === 'WY') s = s.replace(/^[A-Z][A-Z]\s+(?=(?:CNTY|CTY|COUNTY)\.?\s+R(?:OA)?D\b)/i, '');
  if (state === 'TX')
    return s
      .replace(/\b(IH?|SH|US|LP|BW|SS|FM|RM|LOOP|SPUR)[ -]*(\d+[EW]?)[ -]*([NSEW]B)(?:[ -]*(?:ML|GP|CD))?\b/gi, '$1 $2 $3')
      .replace(/([NSEW]B) FR\b/gi, '$1 FRONTAGE ROAD')
      .replace(/([NSEW]B)\/(?=IH|US|SH|LP)/g, '$1  ')
      .replace(/\bLP[ -]?(?=\d)/gi, 'LOOP ')
      .replace(/\bBW[ -]?8\b/gi, 'BELTWAY 8')
      .replace(/\bSS[ -]?(?=\d)/gi, 'SPUR ')
      .replace(/\s+(?:ML|GP LANES?|MAIN ?LANES?)\b/gi, '')
      .replace(/\bFR\b$/i, 'FRONTAGE ROAD')
      .replace(/\b([NSEW])BFR\b/gi, '$1B FRONTAGE ROAD')
      .replace(/\bS[LP][ -]?(?=\d{1,3}\b)/g, (m) => (m[1] === 'L' ? 'LOOP ' : 'SPUR '))
      .replace(/\bRP\b/g, 'RAMP')
      .replace(/\bC(?:LEA|L)?R?\s?F(?:O?RK|K)\b(?=\s+TRIN)/gi, 'CLEAR FORK')
      .replace(/\bTRIN(?:ITY|TY|T)?\.?\s+R(?:IVER|IV|VR|I)?\b\.?/gi, 'TRINITY RIVER')
      .replace(/\bFRST PK\b/gi, 'FOREST PARK')
      .replace(/\bBU\s?(?=\d{2,3}[A-Z]?\b)/g, 'BUSINESS US ')
      .replace(/^CC(?= SHIP CH)/, 'CORPUS CHRISTI')
      .replace(/\bPGBT\b/g, 'PRESIDENT GEORGE BUSH TURNPIKE')
      .replace(/\bDNT\b/g, 'DALLAS NORTH TOLLWAY')
      .replace(/\bFWWR(?:R)?\b/g, 'FORT WORTH AND WESTERN RAILROAD')
      .replace(/\bCOLL RD\b/gi, 'COLLECTOR ROAD')
      .replace(/\b([NSEW]B)(?:ML|GP)\b/g, '$1');
  if (state === 'CO') return s.replace(/\s+ML\b/g, '').replace(/\b([NSEW]B)ND\b/g, '$1').replace(/^IRR\d+\s+/, '');
  if (state === 'PA') return pennsylvania(s);
  if (state === 'NY') return newYork(s.replace(/\bROOSEVELT IS\b/g, 'ROOSEVELT ISLAND'));
  if (state === 'MO')
    return s
      .replace(/^(IS\s+\d+)\s+([NSEW])$/i, '$1 $2B')
      .replace(/(^|\s)CST\s+(\d+)(?=\s|$)/g, '$1CITY STREET $2')
      .replace(/(^|\s)CST\s+/g, '$1') // city street
      .replace(/(^|\s)CRD\s+(?=(?:[NSEW]{1,2}\s)?\d)/g, '$1COUNTY ROAD ')
      .replace(/(^|\s)CRD\s+/g, '$1')
      .replace(/(^|\s)RP\s+(?=(?:IS|US|MO|RT|BU)\s?\d)/g, '$1RAMP ')
      .replace(/^RP\s+/, 'RAMP ')
      .replace(/\bIS\s?(\d+)([NSEW])\b/g, 'I-$1 $2B')
      .replace(/\b(US|MO|RT)\s?(\d+)([NSEW])\b/g, '$1 $2 $3B')
      .replace(/\bIS\s?(\d+)\b/g, 'I-$1')
      .replace(/^((?:US|MO|RT|RTE)\s+[A-Z0-9]{1,4})\s+[NSEW]$/i, '$1')
      .replace(/^OR\s+(\d+)\s+[NSEW]$/i, 'OUTER ROAD $1')
      .replace(/\bDRAIN\s+DTCH\s+(?:NO\.?\s*|#\s*)?(?=\d)/i, 'DRAINAGE DITCH ')
      .replace(/^(.*[A-Z]{2,}\.? (?:RD|ST|AVE|BLVD|DR|LN|PKWY|PL|CT|TRL|WAY|CIR|TER|ROAD|STREET))\.?\s+[NSEW]$/i, '$1');
  if (state === 'KY') return s.replace(/\s+(?:NON[- ]?CARDINAL|CARDINAL|NC)$/i, '').replace(/\bKY R(?:IVER|IV|VR)\b\.?/g, 'KENTUCKY RIVER').replace(/\bIN(?=\d{2,3}\b)/g, 'IN ');
  if (state === 'AZ')
    return s
      .replace(/^SR\s*(101|202|303)\s*L\b/i, 'LOOP $1')
      .replace(/^US A\s?(\d+)/i, 'US $1A')
      .replace(/^(?:S (\d{2,3})|(\d{2,3}) S)$/i, (_, a, b) => `SR ${a ?? b}`);
  if (state === 'KS') return s.replace(/\bKS RIV(?:ER)?\b/gi, 'KANSAS RIVER').replace(/\b((?:US|I|K)[ -]?\d+[A-Z]?) (?:HWY|HIGHWAY)\b/gi, '$1').replace(/^RS\s+\d+\s{2,}(?=\S*[A-Z]{3})/i, '').replace(/^(RS\s+\d+)\s{2,}.*$/, '$1').replace(/[\s(]+[A-Z]?\.?\d*\.?\d+-\d+(?:\.\d+)?$/, '').replace(/^RS\s+(\d+)$/, 'COUNTY ROAD (RS $1)');
  if (state === 'NE') return aid(s.replace(/[\s,]+\d{2,3}-\d{3}-[A-Z]\s*$/, '').replace(/\bCH(?=\s+PLATTE)/g, 'CHANNEL').replace(/^N-?(\d{1,3})\b/, 'NE $1').replace(/\b([NSEW]B)-I-?(\d{2,3})\b/g, 'I-$2 $1'));
  // Minnesota's route systems: county state-aid highway, township road, municipal state-aid street
  if (state === 'MN')
    return s
      .replace(/^(?:CSAH|CR)\s+(?=[A-Z]?\d|[A-Z]\b)/i, 'COUNTY ROAD ')
      .replace(/^(?:T|UT)\s+(?=\d)/i, 'TOWNSHIP ROAD ')
      .replace(/^((?:MSAS|M)\s+\d+)/i, 'CITY STREET ($1)')
      .replace(/\bMINN\.?\s+R(?:IV(?:ER)?|VR)?\b\.?/gi, 'MINNESOTA RIVER')
      .replace(/\bTH\s+0*(\d{1,3})\b/g, (_, n: string) => (MINN_I.has(n) ? `I-${n}` : MINN_US.has(n) ? `US ${n}` : `MN ${n}`));
  if (state === 'OR')
    return s
      .replace(/^B-\d+[A-Z]?\s+(?:OVER\s+|X\s+)?/i, '') // Portland's own bridge number: "B-78 OVER BNRR"
      .replace(/\bO[XV]NG\b|\bOXING\b/gi, 'CROSSING')
      .replace(/^(?:HWY|HIGHWAY|HY)\.?\s*0*([12])([EW])\b/i, (_, n: string, d: string) => (n === '2' ? 'US 30' : d.toUpperCase() === 'E' ? 'OR 99E' : 'OR 99W'))
      .replace(/^1-(?=(?:105|205|405)\b)/, 'I-')
      .replace(/^(?:HWY|HIGHWAY)\.?\s*0*\d+\s*\((I-\d+)((?:\s*[NSEW]B)?)\)/i, '$1$2')
      .replace(/^(?:HWY|HIGHWAY)\.?\s*0*\d+\s*\(((?:OR|US)\s?\d+\w?)\)/i, '$1')
      .replace(/^(?:HWY|HIGHWAY)\.?\s*0*(\d+)\b/i, (m, n: string) => OREGON[n] ?? m)
      .replace(/^((?:OR|US|I)[- ]?\d+\w?)\s*\((?:HWY|HIGHWAY)\s*\w+\)/i, '$1 ')
      .replace(/\s*\(\s*(?:HWY|HIGHWAY|HY)\.?\s*0*(\d+)[A-Z]?\s*\)/gi, (_, n: string) => (OREGON[n] ? ` (${OREGON[n]})` : ''))
      .replace(/\b(?:HWY|HIGHWAY|HY)\.?\s*0*(\d{1,3})\b(?![-/])/gi, (m, n: string) => OREGON[n] ?? m)
      .replace(/\bCONN?\b/gi, 'CONNECTION');
  // the local roads and county highways other states file by an office code
  if (state === 'WI')
    return s
      .replace(/^LRD$/i, 'LOCAL ROAD')
      .replace(/^IH\s+(?=USH)/i, '')
      .replace(/-(?=(?:IH|USH|STH|CTH)\s)/gi, '/')
      .replace(/(?<=[A-Z0-9])-(?=[A-Z]{3})/g, '  ') // "STH57-RIVERSIDE DR-FOX R"
      .replace(/\bLRD\s+/gi, '')
      .replace(/\bCTH\s+/gi, 'COUNTY HIGHWAY ')
      .replace(/\bSTH\s*0*(\d+)/gi, 'WI $1')
      .replace(/\bUSH\s+B\s?0*(\d+)[\s-]*/gi, 'US $1 BUSINESS  ')
      .replace(/\bUSH\s*0*(\d+)/gi, 'US $1')
      .replace(/\s{2,}\d{1,3}$/, '');
  if (state === 'IL')
    return aid(s)
      .replace(/\bTR[\s-]*0*(?=\d)/g, 'TOWNSHIP ROAD ')
      .replace(/\bCH[\s-]*0*(?=\d)/g, 'COUNTY HIGHWAY ')
      .replace(/\bILL[\s-]*0*(?=\d)/g, 'IL ')
      .replace(/\bIL\.?\s+RIV(?:ER)?\b\.?/gi, 'ILLINOIS RIVER')
      .replace(/\bDS PLNS\b/gi, 'DES PLAINES')
      .replace(/\bI-90 94\b/g, 'I-90/94')
      .replace(/\bPK LAGOON\b/g, 'PARK LAGOON')
      .replace(/\bSAN\.? & SHIP\b/g, 'SANITARY & SHIP')
      .replace(/\bCHGO\b/g, 'CHICAGO')
      .replace(/\bORLEANS S$/, 'ORLEANS ST')
      .replace(/\b([NS])\.?\s?BR\.?\s?(?=CHI)/g, '$1 BR ');
  if (state === 'SD') return s.replace(/^\d{5}\s+(?=\d{2,3}\s+(?:STR?|AVE)\b)/i, ''); // a house number before "308 ST"
  if (state === 'FL')
    return s
      .replace(/\bSR-?\s?A1A\b/gi, 'SR A1A')
      .replace(/\s*\(\d{6}\)/g, '') // the record's own number: "I-95 NB (870356)"
      .replace(/\bST\.?\s+J(?:OHNS?)?\.?\s+R(?:V|IV|IVER)?\.?(?=[\s,;/&-]|$)/gi, 'ST. JOHNS RIVER')
      .replace(/RIVER\s*-\s*([NSEW])\.?\s?(?=CHANNEL)/gi, 'RIVER, $1 ')
      .replace(/\bHILLS\.\s*(?=BAY|R)/gi, 'HILLSBOROUGH ')
      .replace(/\bDAVIS ISLD?\b\.?/gi, 'DAVIS ISLANDS')
      .replace(/\bBAYSHORE B\.?$/i, 'BAYSHORE BOULEVARD')
      .replace(/\bAUGUSTINE R$/i, 'AUGUSTINE ROAD');
  if (state === 'LA') return aid(s.replace(/\bINNER\s?HARBOR(?:\s+NAV\w*)?(?:\s+C\w*)?(?=\W|$)/gi, 'INNER HARBOR NAVIGATION CANAL'));
  if (state === 'WA') return aid(s.replace(/\bL(?:AKE|K)\.? WASH\b\.?/gi, 'LAKE WASHINGTON').replace(/\bLAKEVIEW V$/i, 'LAKEVIEW VIADUCT'));
  // "US17S" is southbound, "I85N.BUS" the business route
  if (state === 'NC')
    return s
      .replace(/\bI-I-?(?=\d)/g, 'I-')
      .replace(/\b(I-?|US|NC)(\d{1,3})([NSEW])\.?BUS\b/g, '$1$2 BUSINESS $3B')
      .replace(/\b(I-?|US|NC)(\d{1,3})(?:\.?BUS|B)\b/g, '$1$2 BUSINESS')
      .replace(/\b(I-?|US|NC)(\d{1,3})([NSEW])\.?BYP?\b/g, '$1$2 BYPASS $3B')
      .replace(/\b(I-?|US|NC)(\d{1,3})\.?BYP?\b/g, '$1$2 BYPASS')
      .replace(/\b(I-?|US|NC)(?!19[EW])(\d{1,3})([NSEW])(?=\s|$|\/|&)/g, '$1$2 $3B') // US 19E and 19W are roads of their own
      .replace(/\b((?:I-?|US|NC)\d{1,3}(?: BUSINESS| BYPASS)?) ([NSEW]B) ((?:I-?|US|NC)\d{1,3}(?: BUSINESS| BYPASS)?) \2\b/g, '$1/$3 $2');
  if (state === 'GA') return aid(s.replace(/(?<=\d)-(?=(?:SR|CR|US|I)\s?\d|[A-Z]{4,})/g, '  ')); // "SR 4-CR2469-CANAL"
  if (state === 'UT') return aid(s.replace(/^RP\.?\s?(?=I)/, 'RAMP ').replace(/\bI-?(\d{2,3})([NSEW]B)(?=to|\W|$)/gi, 'I-$1 $2 ').replace(/\bto\s?(?=I-?\d)/gi, 'to '));
  if (state === 'DC')
    return s
      .replace(/\bC\s?&\s?O\b(?!\s*CANAL)/i, 'C&O CANAL')
      .replace(/\bGWMP\b/, 'GEORGE WASHINGTON MEMORIAL PARKWAY')
      .replace(/ROCK (?:CREEK|CRK?)\s*&\s*POT(?:OMAC)?\s+(?:PARK\w*|PKW\w*)/i, 'ROCK CREEK PARKWAY')
      .replace(/\bWASH(?=\s+TERM)/i, 'WASHINGTON')
      .replace(/\bBEACH D$/i, 'BEACH DRIVE');
  if (state === 'HI') s = s.replace(/\bIC\s?"([A-Z])"/g, 'INTERCHANGE $1').replace(/\bIC\s?-\s?(?=[A-Z]{3})/g, 'INTERCHANGE  ').replace(/\bIC\b/g, 'INTERCHANGE');
  if (state === 'ID') return s.replace(/\bIC\b/g, 'INTERCHANGE').replace(/^NHS\s+\d+\s*;\s*(?=[A-Z])/i, '').replace(/^STC\s+[\d-]+\s*;\s*(?=\S)/i, '').replace(/^STC\s+(\d+)$/i, 'LOCAL ROAD (STC $1)').replace(/\bFS\s+(?:ROUTE|ROAD|RD|RTE)\s+(?:NO\.?\s*)?(?=\d)/i, 'FOREST ROAD ');
  if (state === 'NM') return s.replace(/^FR-?(?=\d)/, 'FRONTAGE ROAD ');
  if (state === 'VA')
    return s.replace(/\bU\.?S\.?\s+(?=(?:ROUTE|RTE|RT)\b)/gi, '').replace(/\b(?:ROUTE|RTE|RT)\.?\s*0*(\d{1,4})(?=\D|$)/gi, (_, x: string) => {
      const n = Number(x);
      return VA_I.has(n) ? `I-${n}` : VA_US.has(n) ? `US ${n}` : n < 600 ? `VA ${n}` : `ROUTE ${n}`;
    });
  if (state === 'OH') return s
    .replace(/\bI\.\s?R\.\s*(?=\d)/g, 'I-')
    .replace(/\bCUY\.?\s+R(?:IVER|IV|VR)?\b\.?/gi, 'CUYAHOGA RIVER')
    .replace(/\b(?:GR|GREAT|GRT)\.?\s+MIAMI\s+R(?:IVER|IV|VR)?\b\.?/gi, 'GREAT MIAMI RIVER')
    .replace(/\bOH(?:IO)? TPKE?\b/gi, 'OHIO TURNPIKE')
    .replace(/\bSPRG GRV\b/gi, 'SPRING GROVE')
    .replace(/\bTR\s*0*(?=\d)/g, 'TOWNSHIP ROAD ').replace(/(?<=[\s/&])IR[\s-]*0*(?=\d)/g, 'I-');
  if (state === 'TN')
    return s
      .replace(/^NFA\s+([A-Z]?\d+)\b.*$/i, 'LOCAL ROAD (NFA $1)')
      .replace(/^FA[PS]\s+\d+.*\(\s*(SR\s*\d+)\s*\).*$/i, '$1')
      .replace(/^FAU\s+(\d+).*$/i, 'CITY STREET (FAU $1)')
      .replace(/^FA[PS]\s+(\d+).*$/i, 'COUNTY ROAD (FAS $1)')
      .replace(/\bENT RP\b/g, 'ENTRANCE RAMP')
      .replace(/\bEXIT RP\b/g, 'EXIT RAMP')
      .replace(/\bI\s?0*(\d{2,3})\s+RP\b/g, 'I-$1 RAMP')
      .replace(/^(I\s?0*\d+)\s+(?:RT|LT|RL|LL)(?:\s+LN)?$/i, '$1')
      .replace(/\s+(?:RL|LL)\b/g, '');
  if (state === 'AR')
    return s
      .replace(/^IR(?=[\s-]*\d)/, 'I')
      .replace(/^((?:US|SH|I|INTERSTATE|AR)\s*-?\s*\d+[A-Z]?)[\s,-]+(?:SEC(?:TION|\.)?\s*|S-?\s*)?0*\d{1,2}[A-Z]?(?:\s*-\s*|\s+)(?:LM|LOG(?: MILE)?)\.?\s*[\d.]+/i, '$1')
      .replace(/^((?:US|SH|I|INTERSTATE|AR)\s*-?\s*\d+[A-Z]?)[\s,-]*(?:SEC(?:TION|\.)?|S-)\s*0*\d{1,2}[A-Z]?(?:\s*-\s*[\d.]+)?/i, '$1 ')
      .replace(/\s*-\s*(?:DIST(?:RICT)?\.?|DIS\.?)\s*\d+\b/gi, '')
      .replace(/\s+(?:LM|LOG(?: MILE)?)\.?\s*[\d.]+/gi, '')
      .replace(/\b(NO|SO|EA|WE)\.? BND\b/gi, (_, d: string) => `${d[0].toUpperCase()}B`)
      .replace(/\s+LNS?\b/gi, '')
      .replace(/^((?:US|SH|HWY|I|AR)\s*-?\s*\d+[A-Z]?)[\s-]+\d{2}\s*-\s*\d+\.\d+$/i, '$1')
      .replace(/-([NSEW])\.?B\.?(?=\s|$)/gi, ' $1B')
      .replace(/\/SE?C?\d+\/[\d.]+$/i, '');
  if (state === 'VT')
    return s
      .replace(/\s+ML$/, '')
      .replace(/^ALT\s+VT\s*0*(\d+)/i, 'VT $1 (OLD ROAD)')
      .replace(/^(?:I|US|VT)\s?\d+\s+OVER\s*/i, '')
      .replace(/^VT\s?\d+OVER\s*/i, '')
      .replace(/^C([23])0*(\d{1,3})$/, 'TOWN HIGHWAY $2') // "C3064" is class 3, number 64
      .replace(/\bTH\s*(?:NO\.?\s*)?(?=\d)/g, 'TOWN HIGHWAY ')
      .replace(/\bCONN\.?\s+R(?:IV(?:ER)?|VR)?\b/gi, 'CONNECTICUT RIVER');
  if (state === 'IA') return s.replace(/\bCCP R(?:R)?\b/g, 'CCP RR').replace(/\bDD\s*(?:NO\.?|#)?\s*(?=\d)/g, 'DRAINAGE DITCH ');
  if (state === 'HI') return s.replace(/\bFA[IL]-?\s?H-?(?=\d)/gi, 'H-').replace(/\bH(?=\d\b)/g, 'H-').replace(/\s+IB$/, ' inbound').replace(/\s+OB$/, ' outbound');
  if (state === 'CA')
    return s
      .replace(/\bL\.?\s?A\.?\s+RIV(?:ER)?\b\.?/gi, 'LOS ANGELES RIVER')
      .replace(/\bMSSN\b/gi, 'MISSION')
      .replace(/\bBUENA VST\b/gi, 'BUENA VISTA')
      .replace(/\b((?:[NSEW]&)?[NSEW]\d{1,3})\s?-\s?((?:[NSEW]&)?[NSEW]\d{1,3})\b/g, (_, a: string, b: string) => `${caRoute(a)} TO ${caRoute(b)}`)
      .replace(/\bCONNE?C?T?$/, 'CONNECTOR')
      .replace(/\bST(?:ATE)?\.? (?:RTE?|ROUTE)\.?\s*0*(?=\d)/gi, 'STATE ROUTE ').replace(/\bBL\b/g, 'BOULEVARD').replace(/\bLRT\b/g, 'LIGHT RAIL').replace(/\bBCH\b/g, 'BEACH').replace(/\b(RIVER|CREEK|CANAL|SLOUGH) \d{2}$/, '$1');
  if (state === 'NJ')
    return s
      .replace(/\bNJ\s?TPK\b/gi, 'NEW JERSEY TURNPIKE')
      .replace(/\bGSP(?:KY|WY)?\b/g, 'GARDEN STATE PARKWAY')
      .replace(/^(?:ROUTE|RT\.?|RTE)\s+(NJ|US)\s*(?=\d)/i, '$1 ');
  if (state === 'OK')
    return aid(s)
      .replace(/\bT\.?P\.?(?=\W|$)/g, 'TURNPIKE')
      .replace(/\s+UND(?:ER)?\.?$/i, '');
  if (state === 'WV') return s.replace(/\bMID\.(?=\s?WHG)/gi, 'MIDDLE ').replace(/\bWHG\b\.?/gi, 'WHEELING').replace(/\s*\(?SLS\b\)?/g, '').replace(/(^|\s)C(?:O(?:UNTY)?)?\.?\s?R(?:OUTE|TE|T)?\.?\s+0*(?=\d)/gi, '$1COUNTY ROUTE ');
  if (state === 'PR')
    return s
      .replace(/¥/g, 'Ñ')
      .replace(/\s+KM\.?\s*\d+(?:\.\d+)?\b/gi, '')
      .replace(/\s+\d+\.\d+\s*KM\b/gi, '')
      .replace(/\s+(?:E\w{0,2}BD|EASB|EAS)\b/gi, ' EB')
      .replace(/\s+(?:W\w{0,2}BD|WESB|WES)\b/gi, ' WB')
      .replace(/\s+(?:N\w{0,2}BD|NORB|NOTB|NOR)\b/gi, ' NB')
      .replace(/\s+(?:S\w{0,2}BD|SOUB|SOTB|SOU)\b/gi, ' SB');
  if (state === 'AL') return s.replace(/\s+MP\s*[\d.]+$/i, '').replace(/\s*\([+-]\)$/, '');
  if (state === 'MS') return aid(s.replace(/\bBCH\b/g, 'BRANCH'));
  if (state === 'CT') return s.replace(/\s+TR\s*(\d+)\b/g, ' RAMP $1').replace(/\bCONN\.?\s+R(?:IV(?:ER)?|VR)?\b/gi, 'CONNECTICUT RIVER');
  if (state === 'MA') return s.replace(/\b(RED|ORANGE|BLUE|GREEN|SILVER) LN\b/gi, '$1 LINE').replace(/^ST\s?(\d{1,3})(?=\W|$)/, 'ST $1').replace(/\bCONN\.?\s+R(?:IV(?:ER)?|VR)?\b/gi, 'CONNECTICUT RIVER').replace(/(?<=[\s/])ST(?=\d)/g, 'ROUTE ');
  if (state === 'NH') return s.replace(/\bCONN\.?\s+R(?:IV(?:ER)?|VR)?\b/gi, 'CONNECTICUT RIVER');
  if (state === 'MT') return s.replace(/^SEP\s+/i, '').replace(/-(RR|CO RD|CO ROAD)\b/gi, '  $1');
  return aid(s);
}

/** federal-aid numbers stand on no sign: "IL 40 FAP 646" is IL 40; alone the number stays, in brackets */
function aid(s: string): string {
  const bare = s
    .replace(/[\s,/-]*\(?\bFA[PSU][\s-]*0*\d+[A-Z]?\b\)?[\s,/-]*/gi, ' ')
    .trim()
    .replace(/^\(([^()]*)$/, '$1'); // "FAU 8421 (N MINGO", cut off by the field
  if (/^\([^()]*\)$/.test(bare)) return bare.slice(1, -1); // "FAP 821 (IL 15)"
  return /[A-Z\d]/i.test(bare) ? bare : s.replace(/^\(?(FA[PSU])[\s-]*0*(\d+[A-Z]?)\)?$/i, (_, k: string, n: string) => `${k.toUpperCase() === 'FAU' ? 'CITY STREET' : 'COUNTY ROAD'} (${k.toUpperCase()} ${n})`);
}

// Virginia numbers its interstates, US and state routes in one series: "ROUTE 340" is US 340
const VA_I = new Set([64, 66, 77, 81, 85, 95, 195, 264, 295, 381, 395, 464, 495, 564, 581, 664]);
const VA_US = new Set([1, 11, 13, 15, 17, 19, 21, 23, 29, 33, 50, 52, 58, 60, 211, 219, 220, 221, 250, 258, 301, 340, 360, 421, 460, 501, 522]);
// California names ramps by direction and number, "N405-N710 CONN"
const CA_I = new Set([5, 8, 10, 15, 40, 80, 105, 110, 205, 210, 215, 238, 280, 305, 380, 405, 505, 580, 605, 680, 710, 780, 805, 880, 980]);
const CA_US = new Set([6, 50, 95, 97, 101, 199, 395]);
const caRoute = (t: string) => {
  const n = Number(t.replace(/\D/g, '')), both = t.includes('&');
  return `${CA_I.has(n) ? 'I-' : CA_US.has(n) ? 'US ' : 'SR '}${n}${both ? '' : ` ${{ N: 'NORTH', S: 'SOUTH', E: 'EAST', W: 'WEST' }[t[0].toUpperCase()]}`}`;
};
const MINN_I = new Set(['35', '90', '94', '394', '494', '535', '694']);
const MINN_US = new Set('2 8 10 12 14 52 53 59 61 63 65 69 71 75 169 212 218'.split(' '));

// New York files its parkways under reference numbers that no sign shows ("RTE 907M"). The location
// column of the same records names them: GCP, BRP, TSP, SMRP, HRP …
const PARKWAYS: Record<string, string> = {
  '906A': 'I-495 service road', '906B': 'I-495 service road',
  '907A': 'Cross Island Parkway', '907B': 'Belt Parkway', '907C': 'Belt Parkway', '907D': 'Belt Parkway', '907E': 'Bethpage State Parkway', '907F': 'Pelham Parkway',
  '907G': 'Bronx River Parkway', '907H': 'Bronx River Parkway', '907K': 'Cross County Parkway', '907L': 'FDR Drive', '907M': 'Grand Central Parkway', '907P': 'Harlem River Drive',
  '907V': 'Henry Hudson Parkway', '907W': 'Hutchinson River Parkway', '908A': 'Hutchinson River Parkway', '908B': 'Jackie Robinson Parkway', '908C': 'Loop Parkway',
  '908E': 'Meadowbrook State Parkway', '908F': 'Mosholu Parkway', '908G': 'Northern State Parkway', '908J': 'Robert Moses Causeway', '908K': 'Sunken Meadow State Parkway',
  '908M': 'Southern State Parkway', '908T': 'Wantagh State Parkway', '947A': 'Lake Ontario State Parkway', '951A': 'LaSalle Expressway', '957A': 'Niagara Scenic Parkway', '957C': 'Niagara Scenic Parkway',
  '987A': 'Lake Welch Parkway', '987C': 'Palisades Interstate Parkway', '987D': 'Saw Mill River Parkway', '987F': 'Sprain Brook Parkway', '987G': 'Taconic State Parkway', '987H': 'Bear Mountain Parkway',
};
function newYork(raw: string): string {
  const s = raw
    .replace(/(METRO-NORTH RAILROAD)\s+(?:HA|HU|NH|PJ|PV|HM|HAR|HUD)\s+(?:LINE)?/gi, '$1')
    .replace(/\b(?:(?:RTE?|ROUTE|SH|NY)\.?\s*)?(\d{3}[A-Z])(?:\1\w*|\s?X\w*|\d\w*)?(?=\W|$)/gi, (m, c: string) => PARKWAYS[c.toUpperCase()] ?? m)
    // the state's reference markers: "495I495IX5C14A04", "22  22 82051019", "86I 14 62013004"
    .replace(/\b(\d{2,3})I(?:\s*\1I\w*|X\w*)(?=\W|$)/g, 'I-$1')
    .replace(/\b(?:RTE?|ROUTE)\s+(\d{2,3})I(?=\W|$)/g, 'I-$1')
    .replace(/\b0*(\d{1,3})([A-Z]?)\s*(?:\d{1,3}[A-Z]?)?\s*\d{4} ?\d{4}(?=\W|$)/g, (_, n: string, x: string) => (x === 'I' ? `I-${n}` : PARKWAYS[n + x] ?? `Route ${n}${x}`))
    .replace(/\b(\d{2,3})I\b(?: X\b)?/g, 'I-$1')
    .replace(/\b((?:[A-Z][a-z]+ )+(?:Parkway|Drive|Causeway|Expressway))\s+\1\b/g, '$1');
  // the field holds 24 characters: a second route cut off at its end says nothing
  return raw.length >= 23 ? s.replace(/(\S)\s{2,}(?:R|RTE?|ROUTE)\b\.?\s*[A-Z]?\d{0,3}$/i, '$1') : s;
}

// Pennsylvania's four-digit state routes: 0001 to 0999 carry the signed number, 1000 and up do not
const PA_US = new Set([1, 6, 11, 13, 15, 19, 20, 22, 30, 40, 62, 119, 202, 209, 219, 220, 222, 224, 322, 422, 522]);
const PA_I = new Set([70, 76, 78, 79, 80, 81, 83, 84, 86, 90, 95, 99, 176, 180, 276, 279, 283, 295, 376, 380, 476, 579, 676]);
const paSign = (n: number) => (PA_I.has(n) ? `I-${n}` : PA_US.has(n) ? `US ${n}` : `PA ${n}`);

function pennsylvania(raw: string): string {
  const s = raw
    .replace(/\s*\(\s*LR[^)]*\)/gi, '') // old legislative route: "SR 0061 (LR 160)"
    .replace(/^ON TSR\s*/i, 'SR ')
    .replace(/^RP\s+(?=[A-Z]{1,2}\b)/, 'RAMP ')
    .replace(/\b(?:S\.?\s?R\.?|SR|TRAFFIC ROUTE)\s*0*(\d{1,3})(?![\d])/gi, (_, n) => paSign(Number(n)))
    .replace(/\b((?:I-|US |PA )(\d+))\s+TR\.?\s*0*\2\b/gi, '$1')
    .replace(/\bI[- ]?0*(\d{2,3})(?=\D|$)/g, 'I-$1')
    .replace(/\b((?:I-|US |PA )\d+)\b(?:[\s;,/-]+\1\b)+/gi, '$1')
    .replace(/^((?:I-|US |PA )\d+)(\s+[NSEW]BL?)\s*;\s*\1$/i, '$1$2') // "I-81 NB; SR 0081"
    .replace(/^((?:I-|US |PA )\d+)\s+SH$/, '$1')
    .replace(/^PA TPK\b/i, 'PENNSYLVANIA TURNPIKE')
    .replace(/^T-0*(?=\d)/i, 'TOWNSHIP ROAD ')
    .replace(/^L\.DR\.CRK\.?\s?/, 'LITTLE DEER CREEK ')
    .replace(/^\(([^()]*)\)$/, '$1');
  // "SR 1011 PIERCE ST" is Pierce Street
  return s.replace(/^SR\s*(\d{4})[\s,-]+((?:[NSEW]\.? )?[A-Z][A-Z.' ]*?) (ST|STREET|AVE|AVENUE|AV|RD|ROAD|BLVD|DR|DRIVE|LN|LANE|PIKE|WAY)\.?$/i, (_, n, name, end: string) => `${name} ${ROAD_END[end.toUpperCase()] ?? end} (SR ${n})`);
}

/** the state's own highway numbers that carry one signed route all along, read from the records that
 *  file both ("OR 42 (HWY 035)"); 29, 40, 69, 100, 123 and 200 by the state's highway names */
const OREGON: Record<string, string> = {
  1: 'I-5', 2: 'I-84', 3: 'OR 43', 4: 'US 97', 6: 'I-84', 7: 'US 20', 8: 'OR 11', 9: 'US 101', 10: 'OR 82', 12: 'OR 86', 14: 'OR 27', 15: 'OR 126', 16: 'US 20', 17: 'US 20', 18: 'OR 58', 20: 'OR 140', 21: 'OR 66', 22: 'OR 62',
  25: 'US 199', 27: 'OR 34', 28: 'US 395', 29: 'OR 8', 30: 'OR 22', 31: 'US 20', 32: 'OR 22', 33: 'US 20', 35: 'OR 42', 36: 'OR 37', 37: 'OR 6', 38: 'OR 46', 39: 'OR 18', 40: 'OR 10', 41: 'US 26', 42: 'US 97', 45: 'OR 38', 46: 'OR 53',
  47: 'US 26', 48: 'US 395', 49: 'US 395', 50: 'OR 39', 52: 'OR 74', 53: 'US 26', 54: 'US 395', 58: 'OR 99E', 60: 'OR 99', 61: 'I-405', 62: 'OR 126', 63: 'OR 99', 64: 'I-205', 67: 'US 30', 68: 'OR 213', 69: 'Beltline Highway', 70: 'I-82',
  71: 'OR 7', 72: 'OR 22', 81: 'OR 99E', 91: 'OR 99W', 92: 'US 30', 100: 'Historic Columbia River Highway', 123: 'US 30 Bypass', 138: 'OR 138', 144: 'OR 217', 150: 'OR 221', 160: 'OR 213', 161: 'OR 211', 162: 'OR 22', 163: 'OR 214',
  171: 'OR 224', 181: 'OR 229', 191: 'OR 223', 200: 'Territorial Highway', 210: 'OR 34', 211: 'OR 226', 212: 'OR 228', 215: 'OR 126', 226: 'OR 99', 229: 'OR 36', 231: 'OR 138', 233: 'OR 230', 244: 'OR 42S', 270: 'OR 140', 272: 'OR 238',
  273: 'OR 273', 300: 'OR 206', 333: 'OR 207', 340: 'OR 203', 341: 'OR 244', 390: 'OR 207', 431: 'OR 140', 440: 'OR 205', 442: 'OR 78', 449: 'US 30', 456: 'US 95', 493: 'US 30',
};

function parts(raw: string): string[] {
  // commas were lost in the federal file: two or more spaces separate features
  return raw
    .replace(/\s*[;*|]\s*/g, '  ')
    .replace(/\s*@\s*(?=[A-Z]{3})/gi, ' at ')
    .replace(/\s*@\s*/g, ' ')
    .split(/\s{2,}|,\s*/)
    .map((p) => p.trim().replace(/^[-–.&\s]+|[-–&\s]+$/g, ''))
    .filter(Boolean);
}

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1); // "Ramp from Benning Road"

// The inventory cuts a road at 18 characters and a crossing at 24: "LITTLE CANEY BRANC". The word
// is finished where the piece left of it can only be this one; the number is the shortest such piece.
const FULL: [string, number][] = [
  ['AMTRAK', 3], ['AVENUE', 4], ['BEAVER', 5], ['BOULEVARD', 4], ['BRANCH', 4], ['BRIDGE', 3], ['BROADWAY', 6], ['BROOK', 4], ['CANAL', 4], ['CANYON', 4], ['CENTRAL', 6],
  ['CHANNEL', 5], ['CREEK', 4], ['CROSSING', 6], ['DELAWARE', 5], ['DITCH', 3], ['DRIVE', 3], ['EXPRESSWAY', 8], ['FREEWAY', 5], ['HIGHWAY', 5], ['HOLLOW', 4], ['INTERCHANGE', 7],
  ['ISLAND', 4], ['NORFOLK', 5], ['OVERFLOW', 5], ['OVERPASS', 5], ['PARKWAY', 5], ['RAILROAD', 5], ['RAILWAY', 5], ['RELIEF', 4], ['RIVER', 4], ['ROAD', 3], ['SLOUGH', 4],
  ['SPRING', 5], ['STREET', 4], ['TRAIL', 4], ['TRIBUTARY', 5], ['TURNPIKE', 5], ['VALLEY', 4], ['VIADUCT', 5], ['WATERWAY', 6],
];
const FULL_ROAD: [string, number][] = [...FULL, ['CONNECTOR', 5], ['RAMP', 3], ['STREET', 3]];
export function uncut(raw: string, limit: number, state: string): string {
  const w = raw.length === limit && state !== 'PR' ? raw.match(/[A-Za-z]+$/)?.[0] : undefined;
  if (!w) return raw;
  const up = w.toUpperCase();
  const word = /NORFOLK SOUT?H?E?R?$/i.test(raw) ? 'SOUTHERN' : /TOMBIGBEE WATE$/i.test(raw) ? 'WATERWAY' : (limit === 18 ? FULL_ROAD : FULL).find(([f, n]) => up.length >= n && up.length < f.length && f.startsWith(up))?.[0];
  if (!word) return raw;
  const end = word.slice(up.length);
  return raw + (/[a-z]/.test(w) ? end.toLowerCase() : end);
}

/** "RYERSON ROAD" → "Ryerson Road", "I0010" → "I-10", "US 17 SB" → "US 17 southbound" */
export function roadName(raw: string | null | undefined, state: string): string {
  // IRR marks a road on the Indian Reservation Roads list; the route follows it
  let s = tidy(local(rails(uncut(raw ?? '', 18, state).replace(/^IRR(?:A\b|FB\b)?\s*[-/]?\s*(?=[A-Z])/i, '').replace(/\bBIA\s+(RTE|ROUTE)\s+/i, 'BIA $1 ')), state));
  if (!s) return 'Unnamed road';
  if (state === 'MA') s = s.replace(/^HWY\s{2,}/i, '');
  if (state === 'CA') s = s.replace(/^NAT(?:IONAL|'?L)? TRAILS HWY?\b/i, 'NATIONAL TRAILS HIGHWAY');
  const p = [...new Set(parts(s).map((x) => phrase(x, state, false)))].filter(Boolean);
  return capital(
    p
      .join(', ')
      .replace(/, (north|south|east|west)bound/g, ' $1bound')
      .replace(/^((?:north|south|east|west)bound) ((?:I-|US |[A-Z]{2} |Route )\d+[A-Z]?)$/, '$2 $1') // "WB I 80"
      .replace(/^FM$/, state === 'IA' ? 'Farm-to-market road' : 'FM')
      .replace(/^Local$/, 'Local road')
      .replace(/^No Data Entered$/, 'Unnamed road') || 'Unnamed road'
  );
}

/** "BR OF PERKIOMEN CRK" → "Branch of Perkiomen Creek" */
export function crossingName(raw: string | null | undefined, state: string): string {
  let s = tidy(afterRiver(local(rails(uncut(raw ?? '', 24, state).replace(/\s{4,}[A-Z]$/, '')), state))); // Colorado ends some with a lone letter
  if (!s) return '';
  if (state === 'MA') s = s.replace(/^(WATER|HWY|RR|COMB|OTHER|TR)\s+/i, '');
  s = s.replace(/^OVER\s+/i, '');
  s = s.replace(/(?<=\b(?:RIVER|RIV|RAILROAD|RAILWAY|CREEK|CRK|RR))\s?-\s?(?=[A-Z&]{2,}|I-?\d)/g, '  '); // "CUY RIV-B&O RR-BIKE PATH"
  if (state === 'PA')
    s = s
      .replace(/[\s,/]+\d{4}-?[A-Z]\d{1,2}\b.*$/, '') // map grid: "ROCK CREEK 3370E08"
      .replace(/\bMON(?:ONGAHELA)?\.?\s*R(IV(ER)?|V)?\b\.?/gi, 'MONONGAHELA RIVER,')
      .replace(/\bALLE?G(?:H(?:ENY)?)?\.?\s*R(IV(ER)?|V)?\b\.?/gi, 'ALLEGHENY RIVER,')
      .replace(/\bSCHUYL?(?:KILL)?\.?\s*R(IV(ER)?|V)?\b\.?(?!\s*BANK)/gi, 'SCHUYLKILL RIVER,')
      .replace(/\bSUSQ(?:UEHANNA)?\.?\s*R(IV(ER)?|V)?\b\.?/gi, 'SUSQUEHANNA RIVER,')
      .replace(/RIVER,\s*(?=\()/g, 'RIVER ')
      .replace(/\bLINCOLN D$/, 'LINCOLN DRIVE');
  if (state === 'MT') s = s.replace(/[\s,]+0\d{2}$/, ''); // milepost: "JEFFERSON RIVER  063"
  if (/^R\.?\s?R\.?$/i.test(s)) return 'railroad';
  s = s.replace(/\bRRS\s+(?=[A-Z]{3})/g, 'RRS  '); // "3 RRS CARSON ST"
  if ((raw ?? '').length >= 23) s = s.replace(/\s+(?:IN|AT|OF|ON|TO|THE|AND)$/, ''); // cut off by the field
  // a slash separates two things under the bridge, except in "CR 52/8" and "N/S"
  s = s.replace(/\s*(?<!\b[NSEW])\/(?![NSEW]\b)\s*/g, (m, at: number, all: string) => (/\d$/.test(all.slice(0, at)) && /^\d/.test(all.slice(at + m.length)) && m === '/' ? m : '  '));
  if (/^(?:CK|CR|CRK|CRE+K)\.?$/i.test(s)) return 'Creek';
  if (/^(?:TERRAIN|LAND|NONE|N\/?A)\.?$/i.test(s)) return ''; // nothing to name under it
  const p = [...new Set(parts(s).map((x) => phrase(x, state, true)))].filter(Boolean);
  return p.slice(0, 3).join(', ').replace(/,\s*&\s*/g, ' & ');
}

/** "Ryerson Road over Cedar Creek" */
export function recordName(b: { facilityCarried: string | null; featuresIntersected: string | null; state: string }): string {
  const over = crossingName(b.featuresIntersected, b.state);
  const road = roadName(b.facilityCarried, b.state);
  return over ? `${road} over ${over}` : road;
}
