// Renders the hero pictures of the inner pages from the 3D city, so every page shares one world.
//   node next/stills.js [name ...]      needs playwright (Chromium) and ImageMagick
// Writes next/img/hero/<name>.webp (wide) and <name>-m.webp (phone).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = __dirname + '/', out = root + 'img/hero/', types = { '.js': 'text/javascript', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2' };
const off = { crowd: 0, eyes: 0, phone: 0, reels: 0, layers: 0, seo: 0, web: 0, fame: 0 };
// scene to start from, what to change in it, visibility, moment
const STILLS = {
  city: [7, {}, 1, 1], half: [0, { crowd: 1, eyes: .7, arms: [2.5, .6] }, .5, 2], search: [1, {}, 0, 1], reels: [2, {}, .9, 3], edit: [3, {}, 1, 4], seo: [4, {}, 1, 1], web: [5, {}, 1, 1], fame: [6, {}, 1, 1],
  lost: [1, { ...off, doc: [0, 0, 1, .3], arms: [1.1, 1.1], look: [0, 1.75, 0], cam: [0, 3, 10.5] }, 0, 2],
  ghat: [7, { ...off, crowd: .35, cam: [2.5, 5.2, 17], look: [0, 2.4, 0], doc: [0, 0, 1, .2], arms: [.2, 2.2] }, 1, 4],
  gynae: [2, { ...off, doc: [0, 0, 1, -.25], cam: [-.6, 2.7, 8.6], look: [0, 1.75, 0], need: 3.8, arms: [.2, 2.3] }, 1, 2],
  ivf: [3, { ...off, doc: [0, 0, 1, .25], cam: [1.6, 3.6, 9.4], look: [0, 1.8, 0], need: 4, arms: [1.2, 1.2] }, 1, 5],
  ortho: [5, { ...off, doc: [0, 0, 1, -.3], cam: [-1.8, 2.6, 8.8], look: [0, 1.8, 0], need: 3.8, arms: [2.5, .2] }, 1, 3],
  dental: [4, { ...off, doc: [0, 0, 1, .1], cam: [.8, 2.5, 8.2], look: [0, 1.85, 0], need: 3.7, arms: [.6, 2.5] }, 1, 7],
};
const html = `<style>@font-face{font-family:Waylimo;src:url(fonts/Waylimo.woff2)}@font-face{font-family:Figtree;font-weight:500;src:url(fonts/figtree-latin-500-normal.woff2)}@font-face{font-family:Figtree;font-weight:700;src:url(fonts/figtree-latin-700-normal.woff2)}body{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c></canvas><script type=module>import {createWorld,SCENES} from './js/world.js';window.S=SCENES;window.w=await createWorld(c,{mobile:innerWidth<860});window.ok=1</script>`;
http.createServer((q, r) => {
  const u = q.url.split('?')[0]; if (u === '/t.html') { r.setHeader('content-type', 'text/html'); return r.end(html); }
  fs.readFile(root + u, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[path.extname(u)] || 'text/plain'); r.end(d); });
}).listen(0, async function () {
  const want = process.argv.slice(2), names = want.length ? want : Object.keys(STILLS), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); fs.mkdirSync(out, { recursive: true });
  await Promise.all([['', 1800, 900], ['-m', 780, 1000]].map(async ([suffix, width, height]) => {
    const p = await b.newPage({ viewport: { width, height } }); await p.goto(`http://localhost:${this.address().port}/t.html`); await p.waitForFunction('window.ok', null, { timeout: 90000 });
    for (const n of names) {
      const [scene, change, vis, t] = STILLS[n]; const shot = () => p.evaluate(([scene, change, vis, t]) => { const old = { ...S[scene] }; Object.assign(S[scene], change); w.frame(scene, vis, t); const d = c.toDataURL('image/png'); Object.assign(S[scene], old); return d; }, [scene, change, vis, t]);
      if (n === 'fame') { await shot(); await p.waitForTimeout(1500); }
      const png = `/tmp/still-${n}${suffix}.png`; fs.writeFileSync(png, Buffer.from((await shot()).split(',')[1], 'base64')); execFileSync('convert', [png, '-quality', '80', `${out}${n}${suffix}.webp`]); fs.unlinkSync(png);
    }
  }));
  await b.close(); process.exit();
});
