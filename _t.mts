const { stateLists } = await import('./lib/state-lists.ts');
const n = Number(process.argv[2] ?? 10);
for (const st of 'AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA PR RI SC SD TN TX UT VA VI VT WA WI WV WY'.split(' ')) {
  const l = stateLists(st)!;
  for (const [k, rows] of [['L', l.longest.slice(0, n)], ['B', l.busiest.slice(0, 5)], ['O', l.oldest.slice(0, 5)]] as const) rows.forEach((r: any, i: number) => { if (!r.named) console.log(`${st} ${k}${i + 1} ${r.id} | ${r.title} | ${r.where} ${r.water ? 'W' : '-'}`); });
}
