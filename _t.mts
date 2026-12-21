const { stateLists, longestIn, refTo, whatItDoes, lengthPhrase } = await import('./lib/state-lists.ts');
for (const st of 'AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA PR RI SC SD TN TX UT VA VT WA WI WV WY'.split(' ')) {
  const { lead: a, longer } = longestIn(stateLists(st)!.longest);
  console.log(`${st}: ${refTo(a)} ${a.named ? whatItDoes(a) : `crosses ${a.over}`} [${lengthPhrase(a.lengthFt)}]${longer ? ` | longer: ${refTo(longer)} ${lengthPhrase(longer.lengthFt)}` : ''}`);
}
