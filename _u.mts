const { nationalLongest, stateLists } = await import('./lib/state-lists.ts');
const bad = (t: string) => /[A-Z]{3,}|\/|\d[A-Z]|&|\.[A-Z]|\b(Riv|Rd|Sts|Hwy|Rr|Rte|Av|Pt|Etc|Sb|Nb|Eb|Wb|Bv|Pk|Cr|Ck)\b/.test(t.replace(/\b(UPRR|CSX|BNSF|MBTA|DART|HOV|NE|NC|SC|SR|US|SH|FM|NM|WYO|WIS|CSAH)\b/g, '').replace(/I-\d+\/I-\d+/g, ''));
const seen = new Set<string>();
nationalLongest().forEach((r: any, i: number) => { const t = `${r.road} over ${r.over}`; if (bad(t)) { seen.add(r.id); console.log(`N${i + 1} ${r.ids.join(' ')} | ${r.named ? r.title : ''} | ${t}`); } });
for (const st of 'AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA PR RI SC SD TN TX UT VA VT WA WI WV WY'.split(' '))
  stateLists(st)!.longest.slice(0, 10).forEach((r: any, i: number) => { const t = `${r.road} over ${r.over}`; if (bad(t) && !seen.has(r.id)) { seen.add(r.id); console.log(`${st}${i + 1} ${r.ids.join(' ')} | ${r.named ? r.title : ''} | ${t}`); } });
