// The drawings of the type pages as picture files with the parts named, for image search and for
// printing: public/diagrams/*.png. Runs against a local build, needs Chrome and puppeteer-core:
//   node scripts/render_diagrams.cjs http://localhost:3124 public/diagrams
// Balloon numbers become names; NUDGE moves a name that would sit on a line (px on a 1180 px drawing).
const puppeteer = require('puppeteer-core');
const [base, out, only] = process.argv.slice(2);

const PARTS = {
  suspension: ['suspension-bridge-parts', 'Parts of a suspension bridge'],
  'cable-stayed': ['cable-stayed-bridge-parts', 'Parts of a cable-stayed bridge'],
  truss: ['truss-bridge-parts', 'Parts of a truss bridge'],
  arch: ['arch-bridge-parts', 'Parts of an arch bridge'],
  cantilever: ['cantilever-bridge-parts', 'Parts of a cantilever bridge'],
  beam: ['beam-bridge-parts', 'Parts of a beam bridge'],
  swing: ['swing-bridge-parts', 'Parts of a swing bridge'],
};
const NUDGE = {
  suspension: { 0: [0, -6], 1: [44, -4], 2: [0, -8], 4: [58, 8] },
  'cable-stayed': { 0: [-34, -4], 1: [0, -8], 3: [34, 8] },
  truss: { 4: [0, -10], 1: [0, 10] },
  arch: { 0: [0, 12], 3: [-30, 8], 4: [0, -10], 2: [0, 14], 1: [0, 10] },
  beam: { 3: [-14, 6], 4: [36, 6], 2: [30, 8] },
  cantilever: { 0: [0, -8], 1: [40, -8], 3: [-20, 30], 4: [-20, 30] },
  swing: { 0: [30, 10], 1: [48, 0], 2: [40, -12], 3: [-20, -8] },
};

(async () => {
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  const shoot = async (path, name, build, arg) => {
    if (only && !name.includes(only)) return;
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false); // the page's own scripts would put its content back
    await page.setViewport({ width: 1280, height: 900 });
    await page.setRequestInterception(true);
    page.on('request', (r) => (/googletagmanager|clarity|google-analytics|openstreetmap/.test(r.url()) ? r.abort() : r.continue()));
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto(base + path, { waitUntil: 'load' });
    await page.evaluate(build, arg);
    await page.setViewport({ width: 1600, height: 1000 });
    await page.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 250));
    const height = await page.evaluate(() => document.body.firstElementChild.offsetHeight);
    await page.screenshot({ path: `${out}/${name}.png`, clip: { x: 0, y: 0, width: 1600, height } });
    console.log(name);
    await page.close();
  };
  // a white sheet with the drafting grid, a title and the address at the foot
  const sheet = `window.sheet = (title, foot, body) => {
    const css = getComputedStyle(document.querySelector('h1')).fontFamily, sans = getComputedStyle(document.body).fontFamily;
    document.documentElement.style.cssText = 'overflow:hidden;background:#fff';
    document.body.className = '';
    document.body.style.cssText = 'margin:0;background:#fff;color:#17212b;font-family:' + sans;
    document.body.innerHTML = '<div style="position:relative;box-sizing:border-box;width:1600px;padding:48px 64px 26px;background-image:linear-gradient(#eef3f7 1px,transparent 1px),linear-gradient(90deg,#eef3f7 1px,transparent 1px);background-size:32px 32px"><div style="font:700 78px/1 ' + css.replace(/"/g, "'") + '">' + title + '</div>' + body + '<div style="margin-top:44px;gap:40px;display:flex;justify-content:space-between;font-size:24px;color:#3c4854;border-top:3px solid #17212b;padding-top:14px"><span>' + foot + '</span><b>bridgereport.org</b></div></div>';
  };`;
  for (const [slug, [name, title]] of Object.entries(PARTS))
    await shoot(`/types-of-bridges/${slug}`, name, new Function('a', `${sheet}
      const svg = [...document.querySelectorAll('main figure svg')][0].cloneNode(true);
      const names = [...document.querySelectorAll('main ol li strong')].map((x) => x.textContent);
      const font = getComputedStyle(document.querySelector('h1')).fontFamily;
      const caption = document.querySelector('main figcaption').textContent;
      svg.querySelectorAll('text').forEach((t) => {
        const i = Number(t.textContent) - 1;
        if (!(i >= 0) || !names[i]) return;
        const g = t.parentNode, ball = [...g.querySelectorAll('circle')].pop(), n = (a.nudge || {})[i] || [0, 0];
        ball.remove();
        t.textContent = names[i];
        t.setAttribute('x', Number(t.getAttribute('x')) + n[0]);
        t.setAttribute('y', Number(t.getAttribute('y')) + n[1] + 2);
        t.setAttribute('font-size', '30');
        t.setAttribute('font-family', font);
        t.setAttribute('stroke', '#fff'); t.setAttribute('stroke-width', '7'); t.setAttribute('paint-order', 'stroke');
      });
      svg.querySelectorAll('[class*=sail]').forEach((p) => p.remove());
      svg.querySelectorAll('[class*=flow]').forEach((p) => p.setAttribute('stroke-dasharray', '9 13'));
      svg.style.cssText = 'display:block;width:1472px;height:auto;overflow:visible;margin-top:34px';
      sheet(a.title, caption, svg.outerHTML);
      const f = document.body.querySelector('span'); f.style.maxWidth = '1180px';`), { title, nudge: NUDGE[slug] });
  // twelve trusses on one sheet
  await shoot('/types-of-bridges/truss', 'types-of-truss-bridges', new Function('a', `${sheet}
      const font = getComputedStyle(document.querySelector('h1')).fontFamily.replace(/"/g, "'");
      const cells = [...document.querySelectorAll('#types h3')].map((h) => '<div><div style="font:700 34px/1.1 ' + font + ';margin-top:4px">' + h.previousElementSibling.outerHTML + h.textContent + '</div></div>').join('');
      sheet('Types of truss bridges', 'Red members are pushed together, dark ones pulled apart, grey ones idle: the same load on every joint of the floor', '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:26px 40px;margin-top:34px">' + cells + '</div>');`), {});
  await shoot('/types-of-bridges/beam', 'types-of-beam-and-girder-bridges', new Function('a', `${sheet}
      const font = getComputedStyle(document.querySelector('h1')).fontFamily.replace(/"/g, "'");
      const cells = [...document.querySelectorAll('#types h3')].map((h) => { const n = h.querySelector('span'); const num = n ? n.textContent : ''; if (n) n.remove(); return '<div>' + h.previousElementSibling.outerHTML + '<div style="display:flex;gap:18px;justify-content:space-between;font:700 34px/1.1 ' + font + '"><span>' + h.textContent + '</span><span style="color:#c62828">' + num + '</span></div></div>'; }).join('');
      sheet('The 9 types of beam and girder bridges', 'Cross-sections, with the number of each in the 2025 National Bridge Inventory', '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:34px 64px;margin-top:40px">' + cells + '</div>');`), {});
  await shoot('/types-of-bridges/drawbridge', 'types-of-movable-bridges', new Function('a', `${sheet}
      const font = getComputedStyle(document.querySelector('h1')).fontFamily.replace(/"/g, "'");
      const cells = [...document.querySelectorAll('main figure svg')].slice(0, 3).map((v, i) => { v.querySelectorAll('[class*=pass]').forEach((p) => p.remove()); v.setAttribute('viewBox', '0 -4 360 182'); return '<div>' + v.outerHTML + '<div style="font:700 44px/1.1 ' + font + ';margin-top:10px">' + ['Bascule bridge', 'Vertical lift bridge', 'Swing bridge'][i] + '</div><div style="font-size:26px;line-height:1.35;color:#3c4854;margin-top:8px">' + ['The leaves tip up like a seesaw. Counterweights balance them.', 'The span rises between two towers and stays level.', 'The span turns on a pier in the middle of the channel.'][i] + '</div></div>'; }).join('');
      sheet('Three types of movable bridges', 'Red: counterweights and the turning bearing', '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0 56px;margin-top:40px">' + cells + '</div>');`), {});
  await shoot('/types-of-bridges', 'types-of-bridges', new Function('a', `${sheet}
      const font = getComputedStyle(document.querySelector('h1')).fontFamily.replace(/"/g, "'");
      const ids = ['beam', 'truss', 'arch', 'tied-arch', 'cantilever', 'suspension', 'stayed', 'movable', 'frame'];
      const cells = ids.map((id) => { const d = document.getElementById(id); const h = d.querySelector('h3'); const n = h.querySelector('span'); if (n) n.remove(); return '<div>' + d.querySelector('svg').outerHTML + '<div style="font:700 40px/1.1 ' + font + ';margin-top:2px">' + h.textContent + '</div></div>'; }).join('');
      sheet('Types of bridges', 'Side views, not to scale', '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:26px 56px;margin-top:30px">' + cells + '</div>');`), {});
  await browser.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
