"""Fetch public-domain / CC0 reference data for bridgereport.org (runs in GitHub Actions)."""
import csv, io, json, os, re, sys, time, urllib.parse, urllib.request
OUT = 'out'; os.makedirs(OUT, exist_ok=True)
UA = 'bridgereport.org data build (contact: https://www.bridgereport.org/contact)'
log = []
def say(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); log.append(s)
def get(url, timeout=300, headers=None, data=None, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': UA, **(headers or {})})
            with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()
        except Exception as e:
            say('  try', i + 1, url[:120], repr(e)[:200]); time.sleep(5 + 15 * i)
    return None
def save(name, b):
    if b is None: say('MISSING', name); return
    open(os.path.join(OUT, name), 'wb').write(b); say('saved', name, len(b))
# --- Census: place boundaries, gazetteers, population ---
for y in (2024, 2023):
    b = get(f'https://www2.census.gov/geo/tiger/GENZ{y}/shp/cb_{y}_us_place_500k.zip')
    if b: save(f'cb_{y}_us_place_500k.zip', b); break
for y in (2025, 2024, 2023):
    b = get(f'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/{y}_Gazetteer/{y}_Gaz_zcta_national.zip', tries=1)
    if b: save(f'{y}_Gaz_zcta_national.zip', b); break
for y in (2025, 2024, 2023):
    b = get(f'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/{y}_Gazetteer/{y}_Gaz_place_national.zip', tries=1)
    if b: save(f'{y}_Gaz_place_national.zip', b); break
for y in (2025, 2024, 2023):
    b = get(f'https://www2.census.gov/programs-surveys/popest/datasets/2020-{y}/cities/totals/sub-est{y}.csv', tries=1)
    if b: save(f'sub-est{y}.csv', b); break
for y in (2025, 2024):
    b = get(f'https://www2.census.gov/programs-surveys/popest/datasets/2020-{y}/state/totals/NST-EST{y}-ALLDATA.csv', tries=1)
    if b: save(f'NST-EST{y}-ALLDATA.csv', b); break
# --- Natural Earth rivers (public domain) ---
for n in ('ne_10m_rivers_lake_centerlines', 'ne_10m_rivers_north_america'):
    save(n + '.zip', get(f'https://naturalearth.s3.amazonaws.com/10m_physical/{n}.zip'))
# --- USGS GNIS: list the bucket to find the archived national file with the Bridge class ---
keys = []
for prefix in ('StagedProducts/GeographicNames/',):
    tok = ''
    for _ in range(20):
        u = 'https://prd-tnm.s3.amazonaws.com/?list-type=2&prefix=' + urllib.parse.quote(prefix) + (('&continuation-token=' + urllib.parse.quote(tok)) if tok else '')
        x = get(u)
        if not x: break
        t = x.decode('utf8', 'replace'); keys += re.findall(r'<Key>([^<]+)</Key><LastModified>[^<]*</LastModified><ETag>[^<]*</ETag>(?:<ChecksumAlgorithm>[^<]*</ChecksumAlgorithm>)*(?:<ChecksumType>[^<]*</ChecksumType>)?<Size>(\d+)', t)
        m = re.search(r'<NextContinuationToken>([^<]+)<', t)
        if not m: break
        tok = m.group(1)
open(OUT + '/gnis_keys.txt', 'w').write('\n'.join(f'{k}\t{s}' for k, s in keys)); say('gnis keys', len(keys))
for k, s in keys:
    if re.search(r'(NationalFile|AllNames|Archive|Historical|National)', k, re.I) and re.search(r'\.zip$', k) and int(s) < 95_000_000: say('  cand', k, s)
import zipfile
def bridges_from(b, name):
    n = 0; z = zipfile.ZipFile(io.BytesIO(b))
    for i in z.infolist():
        if not i.filename.lower().endswith('.txt'): continue
        with z.open(i) as f:
            t = io.TextIOWrapper(f, encoding='utf-8-sig', errors='replace'); head = t.readline()
            rows = [head]
            for line in t:
                if '|Bridge|' in line: rows.append(line)
            if len(rows) > 1:
                open(f'{OUT}/gnis_bridge_{name}_{os.path.basename(i.filename)}', 'w').write(''.join(rows)); n += len(rows) - 1; say('  bridges', i.filename, len(rows) - 1)
    return n
tried = []
for k in ['StagedProducts/GeographicNames/NationalFile_20210825.zip', 'StagedProducts/GeographicNames/Archive/NationalFile_20210825.zip', 'StagedProducts/GeographicNames/NationalFile.zip'] + [k for k, s in keys if re.search(r'National', k) and k.endswith('.zip')][:12]:
    if k in tried: continue
    tried.append(k); b = get('https://prd-tnm.s3.amazonaws.com/' + urllib.parse.quote(k), tries=1)
    if b:
        try: c = bridges_from(b, re.sub(r'\W+', '_', os.path.basename(k)))
        except Exception as e: say('  zip fail', k, repr(e)[:100]); c = 0
        say('GNIS', k, len(b), 'bridge rows', c)
        if c > 1000: break
if not any(f.startswith('gnis_bridge') for f in os.listdir(OUT)):
    b = get('https://geonames.usgs.gov/docs/stategaz/NationalFile.zip', tries=1)
    if b: say('geonames', len(b), bridges_from(b, 'geonames'))
# --- National Register: spreadsheet links on the NPS data page ---
p = get('https://www.nps.gov/subjects/nationalregister/data-downloads.htm')
if p:
    t = p.decode('utf8', 'replace'); links = sorted(set(re.findall(r'href="([^"]+\.(?:xlsx|zip|csv|xls))"', t))); say('nps links', links)
    for l in links:
        if re.search(r'listed|spatial|national-register', l, re.I):
            u = urllib.parse.urljoin('https://www.nps.gov/', l); b = get(u, tries=2)
            if b and len(b) < 95_000_000: save('nps_' + os.path.basename(l), b)
# --- Wikidata (CC0) ---
def sparql(q, name):
    for ep, extra in (('https://query.wikidata.org/sparql', {}), ('https://qlever.dev/api/wikidata', {}), ('https://qlever.cs.uni-freiburg.de/api/wikidata', {})):
        body = urllib.parse.urlencode({'query': q}).encode()
        b = get(ep, timeout=120, headers={'Accept': 'text/csv' if 'wikidata.org' in ep else 'text/csv', 'Content-Type': 'application/x-www-form-urlencoded'}, data=body, tries=2)
        if b and len(b) > 100: save(name, b); say('  via', ep, 'lines', b.count(b'\n')); return True
    say('SPARQL FAILED', name); return False
P = '''PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> PREFIX p: <http://www.wikidata.org/prop/> PREFIX psn: <http://www.wikidata.org/prop/statement/value-normalized/> PREFIX schema: <http://schema.org/>
'''
B = '?item wdt:P17 wd:Q30 . ?item wdt:P31/wdt:P279* wd:Q12280 . '
sparql(P + 'SELECT DISTINCT ?item ?label ?coord ?links WHERE { ' + B + ' OPTIONAL { ?item wdt:P625 ?coord } OPTIONAL { ?item rdfs:label ?label FILTER(LANG(?label)="en") } OPTIONAL { ?item wikibase:sitelinks ?links } }', 'wd_bridges.csv')
sparql(P + 'SELECT DISTINCT ?item ?type ?typeLabel WHERE { ' + B + ' ?item wdt:P31 ?type . ?type rdfs:label ?typeLabel FILTER(LANG(?typeLabel)="en") }', 'wd_types.csv')
sparql(P + 'SELECT DISTINCT ?item ?crosses ?crossesLabel WHERE { ' + B + ' ?item wdt:P177 ?crosses . ?crosses rdfs:label ?crossesLabel FILTER(LANG(?crossesLabel)="en") }', 'wd_crosses.csv')
sparql(P + 'SELECT DISTINCT ?item ?carries ?carriesLabel WHERE { ' + B + ' ?item wdt:P2505 ?carries . ?carries rdfs:label ?carriesLabel FILTER(LANG(?carriesLabel)="en") }', 'wd_carries.csv')
for prop, nm in (('P2043', 'length'), ('P2787', 'longest_span'), ('P2048', 'height'), ('P2793', 'clearance'), ('P5524', 'horizontal_depth')):
    sparql(P + 'SELECT DISTINCT ?item ?m WHERE { ' + B + f' ?item p:{prop}/psn:{prop}/wikibase:quantityAmount ?m }}', f'wd_{nm}.csv')
for prop, nm in (('P571', 'inception'), ('P1619', 'opened'), ('P649', 'nrhp'), ('P1435', 'heritage'), ('P5816', 'state_of_conservation'), ('P3999', 'closed'), ('P576', 'dissolved')):
    sparql(P + 'SELECT DISTINCT ?item ?v WHERE { ' + B + f' ?item wdt:{prop} ?v }}', f'wd_{nm}.csv')
sparql(P + 'SELECT DISTINCT ?item ?article WHERE { ' + B + ' ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }', 'wd_enwiki.csv')
sparql(P + 'SELECT DISTINCT ?item ?alt WHERE { ' + B + ' ?item <http://www.w3.org/2004/02/skos/core#altLabel> ?alt FILTER(LANG(?alt)="en") }', 'wd_alt.csv')
sparql(P + 'SELECT DISTINCT ?item ?label WHERE { ?item rdfs:label ?label . VALUES ?label { "covered bridge"@en "suspension bridge"@en "cable-stayed bridge"@en "footbridge"@en "railway bridge"@en "road bridge"@en } ?item wdt:P279 ?x }', 'wd_classes.csv')
sparql(P + 'SELECT DISTINCT ?item ?adm ?admLabel WHERE { ' + B + ' ?item wdt:P131 ?adm . ?adm rdfs:label ?admLabel FILTER(LANG(?admLabel)="en") }', 'wd_admin.csv')
open(OUT + '/log.txt', 'w').write('\n'.join(log))
