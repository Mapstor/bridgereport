"""Which covered bridges still stand: the opening lines of their encyclopedia articles and the lists by state."""
import json, os, time, urllib.parse, urllib.request
UA = 'bridgereport.org data build (contact: https://www.bridgereport.org/contact)'
API = 'https://en.wikipedia.org/w/api.php'
os.makedirs('out', exist_ok=True)
def api(**p):
    p.update(format='json', formatversion='2', maxlag='5')
    for i in range(6):
        try:
            req = urllib.request.Request(API, data=urllib.parse.urlencode(p).encode(), headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=120) as r: d = json.load(r)
            if 'error' in d: raise RuntimeError(str(d['error'])[:200])
            return d
        except Exception as e:
            print('retry', i + 1, repr(e)[:200], flush=True); time.sleep(5 * (i + 1))
    return {}
titles = json.load(open('titles.json')); out = {}
for i in range(0, len(titles), 20):
    chunk, cont = titles[i:i + 20], {}
    back = {t: t for t in chunk}
    while True:
        d = api(action='query', prop='extracts|coordinates|categories', exintro='1', explaintext='1', exlimit='20', colimit='500', cllimit='500', redirects='1', titles='|'.join(chunk), **cont)
        q = d.get('query', {})
        for r in q.get('normalized', []) + q.get('redirects', []): back[r['to']] = back.get(r['from'], r['from'])
        for p in q.get('pages', []):
            e = out.setdefault(back.get(p['title'], p['title']), {'title': p['title'], 'text': '', 'cats': [], 'coord': None})
            if p.get('missing'): e['missing'] = True
            e['text'] = p.get('extract') or e['text']
            e['cats'] += [c['title'][9:] for c in p.get('categories', [])]
            if p.get('coordinates'): e['coord'] = [p['coordinates'][0]['lat'], p['coordinates'][0]['lon']]
        if 'continue' not in d: break
        cont = d['continue']
    time.sleep(0.5)
json.dump(out, open('out/intros.json', 'w'), ensure_ascii=False); print('intros', len(out), flush=True)
lists = set()
for pre in ('List of covered bridges', 'Covered bridges in', 'List of bridges in Parke', 'List of Vermont covered', 'List of Alabama covered', 'List of Pennsylvania covered', 'List of Oregon covered', 'List of Ohio covered', 'List of Indiana covered', 'List of New Hampshire covered', 'Parke County Covered'):
    d = api(action='query', list='allpages', apprefix=pre, aplimit='200')
    lists |= {p['title'] for p in d.get('query', {}).get('allpages', [])}
todo, seen = ['Category:Lists of covered bridges', 'Category:Lists of covered bridges in the United States', 'Category:Covered bridges in the United States by state'], set()
while todo and len(seen) < 80:
    c = todo.pop(); seen.add(c)
    d = api(action='query', list='categorymembers', cmtitle=c, cmlimit='500')
    for m in d.get('query', {}).get('categorymembers', []):
        if m['title'].startswith('Category:'):
            if m['title'] not in seen and 'overed bridges' in m['title']: todo.append(m['title'])
        elif m['title'].startswith('List of'): lists.add(m['title'])
lists = sorted(lists); print(lists, flush=True)
pages = {}
for i in range(0, len(lists), 10):
    d = api(action='query', prop='revisions', rvprop='content|timestamp', rvslots='main', redirects='1', titles='|'.join(lists[i:i + 10]))
    for p in d.get('query', {}).get('pages', []):
        if p.get('revisions'): pages[p['title']] = {'at': p['revisions'][0]['timestamp'], 'text': p['revisions'][0]['slots']['main']['content']}
    time.sleep(0.5)
json.dump(pages, open('out/lists.json', 'w'), ensure_ascii=False); print('lists', len(pages), {k: len(v['text']) for k, v in pages.items()}, flush=True)
