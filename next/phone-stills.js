// Renders the still pictures that phones show in place of the live 3D city: one for each scene.
//   node next/phone-stills.js      after build/build.py; needs playwright (Chromium) and ImageMagick
// Writes next/img/phone/s0.webp (doctor unseen), s0v.webp (seen), s1..s7.webp and rooms.json
// (where each picture's room ends, in CSS px on a 393 px wide screen). Run build/build.py again afterwards.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const site = path.join(__dirname, '../site/'), out = path.join(__dirname, 'img/phone/'), types = { '.js': 'text/javascript', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const VIS = [0, 0, .66, .76, .94, .97, 1, 1], T = [1, 1, 3, 4, 1, 1, 1, 1];
http.createServer((q, r) => { let u = q.url.split('?')[0]; if (u === '/') u = '/index.html'; fs.readFile(site + u, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[path.extname(u)] || 'text/plain'); r.end(d); }); }).listen(0, async function () {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 393, height: 740 }, deviceScaleFactor: 780 / 393, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });   // reduced motion: the scenes use their still pictures, not films
  await p.goto(`http://localhost:${this.address().port}/?3d`); await p.waitForFunction('window.__stage && window.__stage.world', null, { timeout: 120000 });
  await p.evaluate(() => window.__stage.stop());
  const rooms = await p.evaluate(() => [...[...document.querySelectorAll('.beat .say')].map(x => x.offsetTop - 14), document.querySelector('.final .say').offsetTop - 14]);
  const shot = (i, vis) => p.evaluate(([i, vis, t, bottom]) => { window.__stage.world.frame(i, vis, t, { top: 58, bottom, clip: 9999, turn: 0, push: .5 }); return document.querySelector('#stage').toDataURL('image/png'); }, [i, vis, T[i], rooms[i]]);
  for (let i = 0; i < 8; i++) await shot(i, VIS[i]);   // first pass loads every picture the scenes use
  await p.waitForTimeout(4000);
  const json = {}, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-stills-'));
  for (const [name, i, vis] of [['s0', 0, 0], ['s0v', 0, 1], ...[1, 2, 3, 4, 5, 6, 7].map(i => ['s' + i, i, VIS[i]])]) {
    const png = path.join(tmp, name + '.png'); fs.writeFileSync(png, Buffer.from((await shot(i, vis)).split(',')[1], 'base64'));
    execFileSync('convert', [png, '-resize', '780x1480!', '-crop', '780x1180+0+0', '+repage', '-quality', '72', out + name + '.webp']); json[name] = rooms[i];
  }
  fs.writeFileSync(out + 'rooms.json', JSON.stringify(json)); await b.close(); process.exit();
});
