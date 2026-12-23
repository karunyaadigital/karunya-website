// The Karunya stage: one doctor, one city, eight scene changes.
// createWorld() builds everything once; frame(s, vis, t) draws scene position s (0 to 7).
import * as T from './vendor/three.module.min.js';

import { BLUE, NAVY, LIME, SKY, WHITE, GOLD, SINDOOR, lerp, clamp, smooth, rnd, vinyl, mesh, canvasTex, drawButa, drawFlower, drawElephant, stoneMat, quality } from './kit.js';
import { buildKashi } from './kashi.js';
import { makeDoctor } from './doctor.js';
import { buildCrowd } from './people.js';
import { CLIENTS } from './clients.js';

/* ------------------------------------------------------------------ scenes
   bg/city: colours. cam/look: camera. need: world units that must fit across
   a narrow screen. doc: x, z, scale, turn. Weights (0..1) raise each set piece. */
export const SCENES = [
  { night: 1, bg: BLUE,      city: '#2A74D0', cam: [0, 3.1, 11.5], look: [0, 1.75, 0], need: 4.6, doc: [0, 0, 1, 0],        vis: 0,    crowd: 1,  eyes: 0,  phone: 0, reels: 0, layers: 0, seo: 0, web: 0, fame: 0, arms: [2.5, 0.15], head: [0, 0] },
  { night: 1, bg: NAVY,      city: '#0D3F7F', cam: [0.6, 3.0, 11.5], look: [0, 2.5, 0], need: 5.4, doc: [1.95, 1.0, .8, -.75], vis: 0,  crowd: 0,  eyes: 0,  phone: 1, reels: 0, layers: 0, seo: 0, web: 0, fame: 0, arms: [0.12, 0.12], head: [-.35, .22] },
  { night: 0.45, bg: '#2F7FD6', city: '#5B9DE5', cam: [0, 3.4, 12], look: [0, 2.45, 0], need: 6.2, doc: [0, .6, 1, 0],         vis: .66,  crowd: 0,  eyes: 1,  phone: 0, reels: 1, layers: 0, seo: 0, web: 0, fame: 0, arms: [1.15, 1.15], head: [0, 0] },
  { night: 0, bg: SKY,       city: '#D3EFF3', cam: [-1.2, 3.6, 12], look: [0, 2.5, 0], need: 6.4, doc: [2.35, 1.7, .62, -.7], vis: .76, crowd: 0,  eyes: 1,  phone: 0, reels: 0, layers: 1, seo: 0, web: 0, fame: 0, arms: [0.2, 1.6], head: [-.2, -.1] },
  { night: 0, bg: '#F3F6FA', city: '#D5E3F3', cam: [0, 8.2, 14], look: [0, 2.35, 0], need: 6.6, doc: [0, 0, 1, 0],          vis: .94,  crowd: .8, eyes: .6, phone: 0, reels: 0, layers: 0, seo: 1, web: 0, fame: 0, arms: [0.2, 2.4], head: [0, -.1] },
  { night: 0, bg: '#ECFFB4', city: '#D3EE86', cam: [.5, 3.1, 12], look: [0, 2.55, 0], need: 6.4, doc: [1.75, 1.5, .86, -.3], vis: .97, crowd: 0,  eyes: 1,  phone: 0, reels: 0, layers: 0, seo: 0, web: 1, fame: 0, arms: [0.15, 1.35], head: [-.1, 0] },
  { night: 0, bg: LIME,      city: '#B4E516', cam: [0, 5.0, 16.5], look: [0, 3.25, 0], need: 9.2, doc: [0, 0, 1.12, 0],       vis: 1,   crowd: 1,  eyes: 1,  phone: 0, reels: 0, layers: 0, seo: 0, web: 0, fame: 1, arms: [2.6, 2.6], head: [0, -.08] },
  { night: 1, bg: BLUE,      city: '#2A74D0', cam: [0, 2.9, 10], look: [0, 1.85, 0], need: 4.4, doc: [0, 0, 1, 0],           vis: 1,   crowd: 1,  eyes: 1,  phone: 0, reels: 0, layers: 0, seo: 0, web: 0, fame: 0, arms: [2.5, 0.6], head: [0, 0] },
];

// On a phone the picture has the top of the screen to itself and the words sit below it.
// wide/tall: world units that must fit in that picture. look/cam/doc: a closer composition for it.
const PHONE = [
  { look: [0, 1.75, 0], cam: [0, 2.6, 11.5], wide: 4.2, tall: 4.1 },
  { look: [.35, 2.75, 0], cam: [.9, 2.9, 11.5], wide: 4.9, tall: 5.9, doc: [1.9, 1.5, .86, -.75] },
  { look: [0, 2.6, 0], cam: [0, 3.0, 12], wide: 5.4, tall: 5.4, doc: [0, .6, 1.08, 0] },
  { look: [.1, 2.75, 0], cam: [-1.2, 3.3, 12], wide: 4.9, tall: 5.9, doc: [1.62, 1.75, .62, -.7] },
  { look: [0, 2.75, 0], cam: [0, 7.6, 14], wide: 5.4, tall: 6.2 },
  { look: [.1, 2.8, 0], cam: [.5, 3.1, 12], wide: 5.5, tall: 6 },
  { look: [.3, 3.2, 0], cam: [0, 4.2, 16.5], wide: 7, tall: 6.9 },
  { look: [0, 1.85, 0], cam: [0, 2.6, 10], wide: 4.2, tall: 4.2 },
].map((p, i) => ({ ...SCENES[i], ...p }));

/* ------------------------------------------------------------------ helpers */

function roundRect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function screenGeo(w, h, r) {
  const g = new T.ShapeGeometry(roundRect(w, h, r), 8), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}
const slabGeo = (w, h, r, d) => {
  const g = new T.ExtrudeGeometry(roundRect(w, h, r), { depth: d, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -d - .03); return g;
};
const pill = (g, x, y, w, h, r, fill, stroke) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } };
const cover = (g, img, x, y, w, h, fy = .3) => {
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * fy, sw, sh, x, y, w, h);
};
const loadImage = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const flat = (map, extra = {}) => new T.MeshBasicMaterial({ map, ...extra });

/* ------------------------------------------------------------------- world */
export async function createWorld(canvas, { mobile = false, reduced = false, base = '' } = {}) {
  const url = p => base + p; quality.lite = mobile;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 2.2 : 1.75);
  const scene = new T.Scene(), bg = new T.Color(BLUE); scene.background = bg; scene.fog = new T.Fog(bg, 17, 46);
  const cam = new T.PerspectiveCamera(32, 1, .1, 120);

  await Promise.all(['400 20px Waylimo', '500 20px Figtree', '700 20px Figtree'].map(f => document.fonts.load(f).catch(() => {})));
  const [logo, webA, webB] = await Promise.all([url('assets/k-lime.png'), url('img/site-nurture.jpg'), url('img/site-sangeeta.jpg')].map(loadImage));

  // Light: a soft studio room for reflections, one key light with a shadow
  const room = new T.Scene(); room.background = new T.Color('#9fb8d6');
  for (const [x, y, z, w, h, c] of [[0, 9, 2, 12, 8, 4], [-9, 3, 4, 5, 8, 2.4], [9, 4, 1, 3, 9, 1.6]]) { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c, c, c), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 1, 0); room.add(p); }
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .05).texture; scene.environmentIntensity = .55; pm.dispose();
  const hemi = new T.HemisphereLight('#ffffff', BLUE, 1.15); scene.add(hemi);
  const key = new T.DirectionalLight('#fff8ea', 2.0); key.position.set(-5, 10, 8); key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 34 }); key.shadow.radius = 6; key.shadow.normalBias = .03; scene.add(key);

  // Warm lamplight from the ghats, and a soft light that stays on the doctor
  const lamp = new T.PointLight('#ff9a3d', 20, 16, 1.6); lamp.position.set(0, 2.2, -6.2); scene.add(lamp);
  const follow = new T.SpotLight('#fff4e0', 60, 26, .27, .9, 1.4); follow.position.set(-3, 9.5, 9); scene.add(follow, follow.target);

  /* Kashi: the plaza, the river, the ghats -------------------------------- */
  const uni = { t: { value: 0 }, lit: { value: 0 }, night: { value: 1 }, bg: { value: bg }, fog: { value: new T.Vector2(17, 46) }, px: { value: 800 } };
  const dummy = new T.Object3D(), col = new T.Color(), kashi = buildKashi(scene, { mobile, uni });
  // Plaza floor: a lotus mandala inlaid in stone, with elephants walking round the rim
  const plazaTex = canvasTex(mobile ? 1024 : 2048, mobile ? 1024 : 2048, (g, w) => {
    const u = w / 2048; g.fillStyle = '#E9EDF3'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.scale(u, u);
    const ring = (r, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    const around = (n, r, f, off = 0) => { for (let k = 0; k < n; k++) { g.save(); g.rotate((k + off) / n * Math.PI * 2); g.translate(0, -r); f(k); g.restore(); } };
    const leaf = (l, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-b, -l * .3, -b * .7, -l * .75, 0, -l); g.bezierCurveTo(b * .7, -l * .75, b, -l * .3, 0, 0); g.fill(); };
    for (let r = 120; r < 1010; r += 74) { ring(r, 2, 'rgba(1,42,94,.16)'); around(Math.round(r / 26), r, () => { g.fillStyle = 'rgba(1,42,94,.14)'; g.fillRect(-1, -74, 2, 74); }, (r / 74 % 2) * .5); }
    ring(985, 26, '#8FA9C6'); ring(930, 5, '#8FA9C6'); around(36, 955, k => drawFlower(g, 0, 0, 17, 8, k % 2 ? '#F7F2E6' : '#F1C98A', '#2F6DB5'));
    around(24, 858, k => drawElephant(g, 0, 0, .74, false, '#7C9CC2', '#F1C98A')); ring(790, 5, '#8FA9C6'); ring(775, 3, '#C98F6A');
    around(40, 640, k => { leaf(120, 46, k % 2 ? '#B9CCE2' : '#9DB8D6'); leaf(78, 24, '#F0E3C8'); }); ring(640, 7, '#7C9CC2');
    around(28, 555, k => drawButa(g, 0, 0, .82, 0, '#7C9CC2', '#EFD3A4')); ring(480, 5, '#7C9CC2'); around(20, 330, k => { leaf(140, 58, k % 2 ? '#8FB0D4' : '#A9C3DF'); leaf(96, 34, '#F5EBD5'); leaf(50, 14, '#C98F6A'); });
  });
  const plazaMat = stoneMat(1, { map: plazaTex, vertexColors: false, roughness: .55 }), plaza = new T.Mesh(new T.CircleGeometry(7.9, 96).rotateX(-Math.PI / 2), plazaMat); plaza.receiveShadow = true; scene.add(plaza);
  const curb = new T.Mesh(new T.LatheGeometry([[8.5, -.7], [8.5, -.42], [8.28, -.42], [8.28, -.24], [8.08, -.24], [8.08, -.05], [7.96, 0], [7.88, 0]].map(p => new T.Vector2(...p)), 120).toNonIndexed(), stoneMat(0, { vertexColors: false, side: T.DoubleSide })); curb.geometry.computeVertexNormals(); scene.add(curb);
  // Temple flags
  const flagGeo = new T.PlaneGeometry(1, .5, 10, 1).translate(.5, 0, 0), flags = []; { const p = flagGeo.attributes.position; for (let q = 0; q < p.count; q++) p.setY(q, p.getY(q) * (1 - p.getX(q) * .96)); }
  const flagMat = new T.MeshStandardMaterial({ color: LIME, side: T.DoubleSide, roughness: .7, emissive: LIME, emissiveIntensity: .25 });
  for (const [a, r, s] of [[3.29, 18.7, 1.32], [2.42, 19.6, 1.35], [4.1, 19.8, 1.5], [1.6, 19.8, 1.3], [4.85, 20, 1.3]]) { const g = flagGeo.clone(), f = new T.Mesh(g, flagMat), rr = r - 1.35 * -s, y = 2.05 + 5.55 * s; f.position.set(Math.sin(a) * rr, y, Math.cos(a) * rr); f.scale.setScalar(s * .85); f.rotation.y = -.25; scene.add(f); const pole = new T.Mesh(new T.CylinderGeometry(.02, .025, 1.2, 6), vinyl(GOLD, .3, { metalness: .6 })); pole.position.copy(f.position); pole.position.y -= .3 * s; scene.add(pole); flags.push(f); }

  /* Podium: a carved lotus seat with brass and lacquer --------------------- */
  const podMat = stoneMat(1, { vertexColors: false, roughness: .6 }), podium = new T.Group(); scene.add(podium);
  podium.add(mesh(new T.LatheGeometry([[0, .11], [1.38, .11], [1.42, .1], [1.44, .07], [1.4, .04], [1.4, -.02], [1.62, -.06], [1.66, -.09], [1.66, -.11]].map(p => new T.Vector2(...p)), 96), podMat));
  const lotus = new T.SphereGeometry(.13, 14, 10); lotus.scale(.95, 1.25, .42); lotus.translate(0, .07, 0); lotus.rotateX(.55);
  const petals = new T.InstancedMesh(lotus, vinyl(WHITE, .45), 64); for (let q = 0; q < 64; q++) { const low = q >= 32, a = ((q % 32) + (low ? .5 : 0)) / 32 * Math.PI * 2, r = low ? 1.57 : 1.46; dummy.position.set(Math.sin(a) * r, low ? -.1 : -.055, Math.cos(a) * r); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(low ? 1.02 : .92); dummy.updateMatrix(); petals.setMatrixAt(q, dummy.matrix); petals.setColorAt(q, col.set(low ? '#F3A9B8' : '#FFE9EC')); } petals.castShadow = petals.receiveShadow = true; podium.add(petals);
  const topTex = canvasTex(1024, 1024, (g, w) => { g.fillStyle = '#F7F9FC'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); const around = (n, r, f) => { for (let k = 0; k < n; k++) { g.save(); g.rotate(k / n * Math.PI * 2); g.translate(0, -r); f(k); g.restore(); } }; for (const [r, lw, c] of [[494, 22, '#0251B0'], [470, 6, '#E3B24A'], [368, 6, '#E3B24A'], [352, 3, '#0251B0']]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } around(26, 420, k => k % 2 ? drawFlower(g, 0, 0, 30, 8, '#E3B24A', '#C8324A') : drawButa(g, 0, 0, .8, 0, '#0251B0', '#B0E0E6')); around(16, 250, k => { g.fillStyle = k % 2 ? '#CFE0F4' : '#E6EEF8'; g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(-60, 20, -40, -60, 0, -92); g.bezierCurveTo(40, -60, 60, 20, 0, 60); g.fill(); }); });
  const top = new T.Mesh(new T.CircleGeometry(1.385, 72).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: topTex, roughness: .35 })); top.position.y = .113; top.receiveShadow = true; podium.add(top);
  const ringMat = new T.MeshBasicMaterial({ color: LIME }), ring = new T.Mesh(new T.TorusGeometry(1.415, .022, 10, 120), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = .2; scene.add(ring);

  /* Doctors --------------------------------------------------------------- */
  const vis = { value: 0 }, vis2 = { value: 1 };
  const badge = logo ? canvasTex(128, 128, (g, w, h) => { g.fillStyle = LIME; g.fillRect(0, 0, w, h); g.drawImage(logo, 0, 0, w, h); }) : null;
  const doc = makeDoctor(vis, { woman: true, badge }); scene.add(doc.root);
  const pal = makeDoctor(vis2, { woman: false, badge }); pal.root.visible = false; scene.add(pal.root);
  for (const b of pal.body) b.castShadow = true;

  // Spotlight cone that finds the doctor
  const cone = new T.Mesh(new T.CylinderGeometry(.5, 1.75, 11, 48, 1, true), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } },
    vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float y;uniform float k;void main(){gl_FragColor=vec4(.64,1.,.055,k*.2*smoothstep(0.,.25,y)*(1.-y*.6));}' }));
  cone.position.y = 5.6; scene.add(cone);

  /* Crowd ----------------------------------------------------------------- */
  const crowd = buildCrowd(scene, mobile ? 64 : 132);
  const inst = (geo, rough, n) => { const m = new T.InstancedMesh(geo, vinyl(WHITE, rough), n); m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); return m; };

  /* Hearts ---------------------------------------------------------------- */
  const hs = new T.Shape(); hs.moveTo(0, -.5); hs.bezierCurveTo(-.9, .05, -.55, .75, 0, .32); hs.bezierCurveTo(.55, .75, .9, .05, 0, -.5);
  const HN = mobile ? 26 : 48, hearts = inst(new T.ExtrudeGeometry(hs, { depth: .16, bevelSize: .06, bevelThickness: .06, bevelSegments: 4 }).translate(0, 0, -.08), .3, HN), H = [];
  for (let i = 0; i < HN; i++) { const a = rnd() * 6.283, r = 2.2 + rnd() * 5.5; const x = Math.sin(a) * r, z = Math.cos(a) * r * .8 - 1; H.push({ x: z > -.5 && Math.abs(x) < 1.7 ? x + Math.sign(x) * 1.7 : x, z, o: rnd(), v: .1 + rnd() * .1, s: .13 + rnd() * .16 }); hearts.setColorAt(i, col.set(i % 3 ? '#FF4D73' : WHITE)); }

  /* Scene 1: the giant phone with your name missing ------------------------ */
  const phoneSet = new T.Group(); scene.add(phoneSet);
  phoneSet.add(mesh(slabGeo(2.75, 5.3, .36, .2), vinyl('#001531', .25)));
  const searchTex = canvasTex(620, 1240, (g, w, h) => {
    g.fillStyle = '#F3F6FA'; g.fillRect(0, 0, w, h); g.fillStyle = NAVY; g.font = '700 34px Figtree'; g.fillText('11:40', 48, 74);
    pill(g, 40, 116, 540, 92, 46, WHITE); g.lineWidth = 7; g.strokeStyle = BLUE; g.beginPath(); g.arc(92, 158, 15, 0, 7); g.moveTo(103, 169); g.lineTo(115, 181); g.stroke();
    g.font = '500 35px Figtree'; g.fillStyle = NAVY; g.fillText('gynaecologist near me', 138, 174);
    g.fillStyle = '#CDE3F6'; g.beginPath(); g.roundRect(40, 236, 540, 250, 32); g.fill(); g.save(); g.clip();
    g.strokeStyle = WHITE; g.lineWidth = 16; for (const [a, b, c, d] of [[0, 300, 620, 420], [150, 200, 260, 520], [430, 200, 380, 520], [0, 460, 620, 260]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.restore();
    for (const [x, y] of [[180, 330], [330, 400], [470, 310]]) { g.fillStyle = '#E0475B'; g.beginPath(); g.arc(x, y, 19, Math.PI * .85, Math.PI * .15); g.lineTo(x, y + 42); g.fill(); g.fillStyle = WHITE; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    ['Clinic A', 'Clinic B', 'Clinic C'].forEach((n, i) => {
      const y = 516 + i * 164; pill(g, 40, y, 540, 144, 28, WHITE); g.fillStyle = [SKY, '#C9DCF3', '#DCE4EE'][i]; g.beginPath(); g.arc(112, y + 72, 42, 0, 7); g.fill();
      g.fillStyle = NAVY; g.font = '700 38px Figtree'; g.fillText(n, 180, y + 62); g.fillStyle = '#F2A81D'; g.font = '34px Figtree'; g.fillText('★★★★★', 180, y + 108);
    });
    g.setLineDash([18, 14]); g.lineWidth = 5; pill(g, 42, 1012, 536, 150, 28, null, '#E0475B'); g.setLineDash([]);
    g.fillStyle = '#E0475B'; g.font = '700 42px Figtree'; g.fillText('You?', 180, 1078); g.font = '500 31px Figtree'; g.fillText('No photos, no videos', 180, 1122);
    g.beginPath(); g.arc(112, 1087, 40, 0, 7); g.setLineDash([12, 10]); g.strokeStyle = '#E0475B'; g.stroke();
  });
  const ps = new T.Mesh(screenGeo(2.55, 5.1, .28), flat(searchTex)); ps.position.z = .02; phoneSet.add(ps);

  /* Scene 2: wall of real reels -------------------------------------------- */
  // A film replaces its still only when it has a decoded picture, so a screen never flashes black
  const onFrame = (v, fn) => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(fn); else { const t = () => { if (v.currentTime > 0 && v.readyState > 2) { v.removeEventListener('timeupdate', t); fn(); } }; v.addEventListener('timeupdate', t); } };
  const reelNames = ['devyani-iui', 'alka-chai', 'manisha-rating', 'tanu-asherman', 'garima', 'neetu-camp', 'tanima', 'alka2'];
  const loader = new T.TextureLoader(), reelGroup = new T.Group(); scene.add(reelGroup);
  const pBody = slabGeo(1.02, 1.82, .13, .07), pScreen = screenGeo(.94, 1.68, .09), pMat = vinyl(NAVY, .25);
  const reels = reelNames.map((n, i) => {
    const g = new T.Group(); g.add(mesh(pBody, pMat));
    const t = loader.load(url(`media/loops/${n}.jpg`)); t.colorSpace = T.SRGBColorSpace;
    const s = new T.Mesh(pScreen, flat(t)); s.position.z = .012; g.add(s); reelGroup.add(g);
    let video = null;
    if (!reduced) {
      video = document.createElement('video'); Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none', src: url(`media/loops/${n}.mp4`) });
      video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
      onFrame(video, () => { const v = new T.VideoTexture(video); v.colorSpace = T.SRGBColorSpace; s.material.map = v; s.material.needsUpdate = true; });
    }
    return { g, video, row: i % 2, i: Math.floor(i / 2) };
  });
  let playing = false;
  const playReels = on => { if (on === playing) return; playing = on; for (const r of reels) if (r.video) on ? r.video.play().catch(() => {}) : r.video.pause(); };

  /* Scene 3: the doctor's raw clip and our edit of it, with a moving divider ---- */
  const layerSet = new T.Group(); scene.add(layerSet);
  const LW = 2.62, LH = LW * 16 / 9, split = { value: .5 };
  const compareMat = flat(loader.load(url('media/before-after.jpg'), t => { t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; }));
  // One film holds both halves side by side, so raw and edited can never drift apart
  compareMat.onBeforeCompile = sh => {
    sh.uniforms.uSplit = split;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSplit;').replace('#include <map_fragment>', `
      vec4 clip = texture2D(map, vec2(vMapUv.x * .5 + step(uSplit, vMapUv.x) * .5, vMapUv.y));
      #ifdef DECODE_VIDEO_TEXTURE
        clip = sRGBTransferEOTF(clip);
      #endif
      diffuseColor *= clip; diffuseColor.rgb = mix(vec3(.64, 1., .055), diffuseColor.rgb, step(.0065, abs(vMapUv.x - uSplit)));`);
  };
  layerSet.add(mesh(slabGeo(LW + .16, LH + .16, .2, .12), vinyl(NAVY, .25)));
  const compare = new T.Mesh(screenGeo(LW, LH, .15), compareMat); compare.position.z = .014; layerSet.add(compare);
  const knob = mesh(new T.CylinderGeometry(.17, .17, .05, 32).rotateX(Math.PI / 2), vinyl(LIME, .3), 0, -.9, .06); layerSet.add(knob);
  for (const k of [-1, 1]) { const a = new T.Mesh(new T.CircleGeometry(.055, 3), new T.MeshBasicMaterial({ color: NAVY })); a.position.set(k * .065, 0, .028); a.rotation.z = k > 0 ? 0 : Math.PI; knob.add(a); }
  const chip = (text, w, fill, ink, x, y, z) => { const c = new T.Mesh(screenGeo(w, .36, .18), flat(canvasTex(Math.round(w * 300), 108, (g, W1, H1) => { g.fillStyle = fill; g.fillRect(0, 0, W1, H1); g.fillStyle = ink; g.textAlign = 'center'; g.font = '700 52px Figtree'; g.fillText(text, W1 / 2, 72); }), { side: T.DoubleSide })); c.position.set(x, y, z); layerSet.add(c); return c; };
  chip('Raw clip', .98, '#5A6D8C', WHITE, -LW / 2 + .5, LH / 2 + .32, .02); chip('Our edit', .98, NAVY, WHITE, LW / 2 - .5, LH / 2 + .32, .02);
  const extras = [['Colour', .86, 1.35], ['Captions', 1.04, .75], ['Animation', 1.16, .15], ['Sound', .84, -.45]].map(([n, w, y], i) => chip(n, w, i % 2 ? LIME : BLUE, i % 2 ? NAVY : WHITE, LW / 2 + .1 + w / 2, y, .34));
  let compareVideo = null;
  if (!reduced) {
    compareVideo = document.createElement('video'); Object.assign(compareVideo, { muted: true, loop: true, playsInline: true, preload: 'none', src: url('media/before-after.mp4') });
    compareVideo.setAttribute('playsinline', ''); compareVideo.setAttribute('muted', '');
    onFrame(compareVideo, () => { const v = new T.VideoTexture(compareVideo); v.colorSpace = T.SRGBColorSpace; compareMat.map = v; compareMat.needsUpdate = true; });
  }
  const playCompare = on => { if (!compareVideo || on !== compareVideo.paused) return; on ? compareVideo.play().catch(() => {}) : compareVideo.pause(); };

  /* Scene 4: search bar, pins, paths --------------------------------------- */
  const seoSet = new T.Group(); scene.add(seoSet);
  const bar = new T.Group(); bar.add(mesh(slabGeo(4.7, .86, .42, .16), vinyl(WHITE, .35)));
  const bt = new T.Mesh(screenGeo(4.66, .82, .4), flat(canvasTex(1140, 200, (g, w, h) => { g.fillStyle = WHITE; g.fillRect(0, 0, w, h); g.lineWidth = 13; g.strokeStyle = BLUE; g.beginPath(); g.arc(98, 92, 30, 0, 7); g.moveTo(120, 114); g.lineTo(144, 138); g.stroke(); g.fillStyle = NAVY; g.font = '500 74px Figtree'; g.fillText('doctor near me', 186, 125); pill(g, w - 232, 32, 196, 136, 68, LIME); g.fillStyle = NAVY; g.font = '700 54px Figtree'; g.fillText('Call', w - 186, 118); }))); bt.position.z = .012; bar.add(bt); bar.position.set(0, 5.35, 0); seoSet.add(bar);
  const pinGeo = new T.LatheGeometry([[0, 0], [.1, .22], [.3, .62], [.42, .95], [.42, 1.2], [.3, 1.45], [.12, 1.56], [0, 1.58]].map(p => new T.Vector2(...p)), 32);
  const pin = new T.Group(); pin.add(mesh(pinGeo, vinyl(LIME, .25))); const dot = mesh(new T.SphereGeometry(.2, 24, 18), vinyl(NAVY, .4), 0, 1.07, .27); pin.add(dot); seoSet.add(pin);
  const PN = 13, pins = inst(pinGeo, .3, PN), pinAt = [];
  for (let i = 0; i < PN; i++) { const a = 1.5 + (i / (PN - 1)) * 3.3, r = 11.4 + (i % 3) * 1.1; pinAt.push([Math.sin(a) * r, Math.cos(a) * r]); pins.setColorAt(i, col.set(i % 2 ? '#8DB9EC' : WHITE)); }
  const AN = 9, BE = 16, beads = new T.InstancedMesh(new T.SphereGeometry(.07, 12, 10), new T.MeshBasicMaterial({ color: BLUE }), AN * BE); beads.frustumCulled = false; scene.add(beads);
  const arcs = Array.from({ length: AN }, (_, i) => { const a = i / AN * 6.283 + .35, r = 6.5 + (i % 3); return new T.QuadraticBezierCurve3(new T.Vector3(Math.sin(a) * r, .9, Math.cos(a) * r), new T.Vector3(Math.sin(a) * r * .5, 4.1, Math.cos(a) * r * .5), new T.Vector3(0, 1.6, 0)); });

  /* Scene 5: two websites we run --------------------------------------------*/
  const webSet = new T.Group(); scene.add(webSet);
  const makeWindow = (img, host) => {
    const g = new T.Group(); g.add(mesh(slabGeo(4.1, 2.62, .16, .12), vinyl(WHITE, .35)));
    const t = canvasTex(1024, 654, (c, w, h) => { c.fillStyle = WHITE; c.fillRect(0, 0, w, h); ['#E0475B', '#F2C14E', '#8BC53F'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(44 + i * 38, 42, 12, 0, 7); c.fill(); }); pill(c, 200, 16, 640, 52, 26, '#E8EEF6'); c.fillStyle = NAVY; c.font = '500 28px Figtree'; c.textAlign = 'center'; c.fillText(host, 520, 52); if (img) c.drawImage(img, 0, 84, 1024, 560); });
    const s = new T.Mesh(screenGeo(4.04, 2.56, .13), flat(t)); s.position.z = .012; g.add(s); webSet.add(g); return g;
  };
  const winA = makeWindow(webA, 'nurturesmile.in'), winB = makeWindow(webB, 'sangeetahospitalmeerut.com');

  /* Scene 6: hoardings with real clients ------------------------------------ */
  const fameSet = new T.Group(); scene.add(fameSet);
  // Five hoardings turn over, so every doctor gets a turn
  const posters = CLIENTS.map(([file, name, city]) => {
    let img = null; const c = document.createElement('canvas'); c.width = 440; c.height = 574; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const paint = () => { const g = c.getContext('2d'); g.fillStyle = BLUE; g.fillRect(0, 0, 440, 574); if (img) cover(g, img, 0, 0, 440, 480, .1); g.fillStyle = NAVY; g.fillRect(0, 478, 440, 96); g.fillStyle = WHITE; let s = 36; do g.font = `700 ${s--}px Figtree`; while (g.measureText(name).width > 400); g.fillText(name, 20, 522); g.fillStyle = LIME; g.font = '500 27px Figtree'; g.fillText(city, 20, 557); tex.needsUpdate = true; };
    paint(); return { tex, load() { if (img !== null) return; img = false; loadImage(url(`media/dr/${file}.jpg`)).then(i => { img = i; paint(); }); } };
  });
  const boards = Array.from({ length: 5 }, (_, i) => {
    const g = new T.Group(), big = i % 2 ? 1 : 1.12, a = (i - 2) * .36, r = 8.4, turn = new T.Group(); turn.position.y = 4.9; g.add(turn);
    turn.add(mesh(slabGeo(2.3, 3, .1, .14), vinyl(NAVY, .4)));
    const s = new T.Mesh(screenGeo(2.2, 2.9, .06), flat(posters[i].tex)); s.position.z = .012; turn.add(s);
    for (const x of [-.7, .7]) g.add(mesh(new T.CylinderGeometry(.07, .07, 3.5, 12), vinyl(NAVY, .5), x, 1.75, -.1));
    g.position.set(Math.sin(a) * r + .75, 0, -Math.cos(a) * r + 1.6); g.rotation.y = -a * .8; g.scale.setScalar(big); fameSet.add(g); return { g, big, i, turn, s };
  });

  /* ---------------------------------------------------------------- drawing */
  let W0 = 1, H0 = 1, narrow = false, shiftX = 0, shiftY = 0; const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  function resize() {
    W0 = canvas.clientWidth || innerWidth; H0 = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(W0, H0, false); cam.aspect = W0 / H0;
    narrow = W0 < 860 && H0 > W0; shiftX = narrow ? 0 : .205; shiftY = narrow ? .215 : .02;
  }
  const A = new T.Color(), Bc = new T.Color(), cityA = new T.Color(), target = new T.Vector3();
  const rise = (g, w, drop = 7) => { g.visible = w > .004; g.position.y = -(1 - w) * drop; };
  const UP = new T.Vector3(0, 1, 0); let last = 0;

  // room (phones): { top, bottom, clip, turn, push } in screen pixels, radians and 0..1
  function frame(s, visNow, t, room) {
    const dt = Math.min(.05, Math.max(0, t - last)); last = t; if (reduced) t = 2.2;
    s = clamp(s, 0, SCENES.length - 1);
    const set = room ? PHONE : SCENES, i = Math.min(set.length - 2, Math.floor(s)), f = s - i, a = set[i], b = set[i + 1];
    const k = n => lerp(a[n], b[n], f), kv = (n, j) => lerp(a[n][j], b[n][j], f);
    // Set pieces leave before the next ones arrive
    const w = n => a[n] && b[n] ? k(n) : a[n] ? 1 - smooth(0, .55, f) : b[n] ? smooth(.45, 1, f) : 0;
    vis.value = visNow;
    const eyes = i === 0 ? Math.max(visNow * (1 - f), 0) : k('eyes'), crowdW = k('crowd');

    // Colour
    bg.lerpColors(A.set(a.bg), Bc.set(b.bg), f); scene.fog.color.copy(bg); hemi.groundColor.copy(bg);
    const night = k('night'); cityA.lerpColors(A.set(a.city), Bc.set(b.city), f);
    kashi.stone.color.copy(cityA).lerp(A.set(night > .5 ? '#5E86C4' : '#F3D3A6'), lerp(.56, .3, night)); plazaMat.color.copy(cityA).lerp(A.set(WHITE), lerp(.62, .22, night)); kashi.stone.color.multiplyScalar(lerp(.86, .82, night)); kashi.steps.color.copy(kashi.stone.color).multiplyScalar(lerp(1, .92, night)); curb.material.color.copy(kashi.stone.color); plazaMat.color.multiplyScalar(lerp(.9, .8, night));
    key.intensity = lerp(2.05, 1.0, night); key.color.set('#fff2dc').lerp(A.set('#bcd6ff'), night); hemi.intensity = lerp(1.0, .7, night); scene.environmentIntensity = lerp(.42, .3, night); lamp.intensity = night * 26; follow.intensity = lerp(6, 95, night); follow.target.position.set(kv('doc', 0), 1.4, kv('doc', 1)); podMat.color.copy(cityA).lerp(A.set(WHITE), .5);
    uni.t.value = t; uni.night.value = night; uni.lit.value = clamp((i === 1 && f < .4 ? .3 : .42 + visNow * .7)); kashi.update(t, night, narrow ? [5.5, 13, .62] : [9, 11.5, .8]);
    const lum = bg.r * .3 + bg.g * .59 + bg.b * .11; ringMat.color.set(LIME).lerp(A.set(BLUE), smooth(.35, .7, lum));

    // Camera
    pointer.sx += (pointer.x - pointer.sx) * .05; pointer.sy += (pointer.y - pointer.sy) * .05;
    target.set(kv('look', 0), kv('look', 1), kv('look', 2));
    cam.position.set(kv('cam', 0), kv('cam', 1), kv('cam', 2)).sub(target);
    const dist = cam.position.length(), tan = 2 * Math.tan(16 * Math.PI / 180), usable = narrow ? 1 : .54;
    const fit = room ? Math.max(k('wide') / (tan * cam.aspect), k('tall') * H0 / (tan * (room.bottom - room.top))) * (1 - room.push * .07) : k('need') / (tan * cam.aspect * usable);
    cam.position.multiplyScalar(room ? fit / dist : Math.max(1, fit / dist));
    if (room) cam.position.applyAxisAngle(UP, room.turn);
    cam.position.add(target);
    cam.position.x += pointer.sx * .8; cam.position.y += -pointer.sy * .35 + Math.sin(f * Math.PI) * 1.1;
    cam.lookAt(target); scene.fog.near = 16 + Math.max(0, fit - dist); scene.fog.far = 58 + Math.max(0, fit - dist); uni.fog.value.set(scene.fog.near, scene.fog.far); uni.px.value = H0 * dpr;
    if (room) {
      // Centre the picture in its own space, and draw nothing behind the words
      cam.setViewOffset(W0, H0, 0, H0 / 2 - (room.top + room.bottom) / 2, W0, H0);
      const high = Math.max(1, Math.min(H0, Math.ceil(room.clip))); renderer.setScissorTest(high < H0); renderer.setScissor(0, H0 - high, W0, high);
    } else { cam.setViewOffset(W0, H0, -shiftX * W0, -(shiftY + (narrow ? .055 * k('seo') : 0)) * H0, W0, H0); renderer.setScissorTest(false); }

    // Doctor
    const D = doc.root, bob = Math.sin(t * 2.1) * .014;
    D.position.set(kv('doc', 0), .22 * smooth(1.2, 0, Math.hypot(kv('doc', 0), kv('doc', 1))) + Math.abs(Math.sin(t * 3.4)) * .1 * k('fame'), kv('doc', 1)); D.scale.setScalar(kv('doc', 2)); D.scale.y *= 1 + bob;
    D.rotation.y = kv('doc', 3) + Math.sin(t * .7) * .05;
    doc.head.rotation.set(kv('head', 1) + pointer.sy * .16 + Math.sin(t * 1.3) * .025, kv('head', 0) + pointer.sx * .4, Math.sin(t * .9) * .045);
    doc.arms.forEach(({ sh, el, k: side }, n) => { const up = kv('arms', n), wave = smooth(1.6, 2.4, up); sh.rotation.z = side * (up * .92 + .06 + Math.sin(t * 1.7 + n) * .03); sh.rotation.x = -.12; el.rotation.z = side * (wave * (.3 + Math.sin(t * 6.5) * .33) + (1 - wave) * .12); el.rotation.x = -.35 * (1 - wave); });
    const blink = (t % 3.7) < .12 ? .12 : 1.35; doc.eyes.forEach(e => e.scale.y = blink); pal.eyes.forEach(e => e.scale.y = blink);
    for (const m of doc.body) { m.visible = visNow > .015; m.castShadow = visNow > .85; }
    const fame = w('fame'); pal.root.visible = fame > .01;
    if (pal.root.visible) { pal.root.position.set(2.15, Math.abs(Math.sin(t * 3.4 + 1)) * .1 - (1 - fame) * 4, .5); pal.root.rotation.y = -.25; pal.head.rotation.z = Math.sin(t * 1.1) * .06; pal.arms.forEach(({ sh, el, k: side }, n) => { sh.rotation.z = side * (n ? .3 : 2.35); el.rotation.z = side * (n ? .3 : .3 + Math.sin(t * 6 + 1) * .3); }); D.position.x -= fame * .55; }
    const podW = smooth(1.4, .4, Math.hypot(D.position.x + fame * .55, D.position.z)); podium.scale.set(1 + fame * .75, podW + .001, 1 + fame * .2); podium.position.y = .11 * podW; podium.position.x = fame * .75; ring.scale.set(1 + fame * .75, 1 + fame * .2, 1); ring.position.x = podium.position.x; ring.visible = podium.visible = podW > .02; ring.position.y = .2 * podW;
    cone.material.uniforms.k.value = (i === 0 ? visNow * (1 - f) : s > 6 ? s - 6 : 0) * 1.2; cone.visible = cone.material.uniforms.k.value > .01;

    crowd.update(t, reduced ? 0 : dt, eyes, crowdW, !narrow);
    const love = eyes * crowdW; hearts.visible = love > .05;
    if (hearts.visible) { H.forEach((h, n) => { const q = (h.o + t * h.v) % 1, z = h.s * Math.sin(q * Math.PI) * smooth(.1, .8, love); dummy.position.set(h.x + Math.sin(t + n) * .2, .9 + q * 4.6, h.z); dummy.rotation.set(0, Math.sin(t * 1.4 + n) * .7, Math.sin(t + n * 2) * .2); dummy.scale.setScalar(z); dummy.updateMatrix(); hearts.setMatrixAt(n, dummy.matrix); }); hearts.instanceMatrix.needsUpdate = true; }

    // Set pieces
    const p1 = w('phone'); rise(phoneSet, p1); phoneSet.position.x = -.35; phoneSet.position.y += 2.95 + Math.sin(t * .8) * .04; phoneSet.position.z = -.6; phoneSet.rotation.set(-.04, .2 + Math.sin(t * .5) * .03, 0);
    const p2 = w('reels'); reelGroup.visible = p2 > .004; playReels(p2 > .1 && !reduced);
    if (reelGroup.visible) reels.forEach(r => { const q = ((r.i + .5 * r.row) / 4 + t * .022 * (r.row ? 1 : -1) + 20) % 1, th = (q - .5) * 3.1, edge = smooth(0, .12, q) * smooth(1, .88, q); r.g.position.set(Math.sin(th) * 3.15, (r.row ? 3.75 : 1.7) - (1 - p2) * (5 + r.i), -Math.cos(th) * 2.5 + .6); r.g.rotation.set(r.row ? .06 : -.04, -th * .72, 0); r.g.scale.setScalar(edge * 1.0 + .001); });
    const p3 = w('layers'); rise(layerSet, p3); playCompare(p3 > .1); layerSet.position.y += 2.72 + Math.sin(t * .8) * .03; layerSet.position.x = -.75; layerSet.rotation.set(-.02, .24 + Math.sin(t * .45) * .05, 0);
    split.value = .5 + .4 * Math.sin(t * .75); knob.position.x = (split.value - .5) * LW; extras.forEach((c, n) => { const q = smooth(.45 + n * .1, .7 + n * .1, p3); c.scale.setScalar(q + .001); c.position.z = .34 + Math.sin(t * 1.2 + n) * .06; });
    const p4 = w('seo'); rise(seoSet, p4, -6); seoSet.position.y += Math.sin(t * .9) * .05; pin.position.set(0, 3.4 + Math.abs(Math.sin(t * 2)) * .12, 0); pin.rotation.set(-.35, Math.sin(t * .8) * .25, 0); pin.scale.setScalar(.76); bar.position.y = narrow ? 5.2 : 5.4; bar.rotation.x = -.28;
    pins.visible = beads.visible = p4 > .01;
    if (p4 > .01) { pinAt.forEach(([x, z], n) => { dummy.position.set(x, .7 + (1 - smooth(n / PN * .5, n / PN * .5 + .5, p4)) * 9, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(.72); dummy.updateMatrix(); pins.setMatrixAt(n, dummy.matrix); }); pins.instanceMatrix.needsUpdate = true;
      arcs.forEach((c, n) => { for (let j = 0; j < BE; j++) { const q = (j / BE + t * .09) % 1; c.getPoint(q, dummy.position); dummy.scale.setScalar(Math.sin(q * Math.PI) * p4 * 1.1); dummy.updateMatrix(); beads.setMatrixAt(n * BE + j, dummy.matrix); } }); beads.instanceMatrix.needsUpdate = true; }
    const p5 = w('web'); rise(webSet, p5, 6); winA.position.set(-.75, 2.0 + Math.sin(t * .8) * .04, -.3); winA.rotation.set(-.02, .2, 0); winB.position.set(.75, 4.35 + Math.sin(t * .8 + 2) * .05, -1.9); winB.rotation.set(.04, -.16, 0);
    boards.forEach(({ g, big, i: n }) => { const q = smooth(Math.abs(n - 2) * .15, Math.abs(n - 2) * .15 + .6, fame); g.visible = q > .005; g.scale.set(big, big * (q + .001), big); });
    if (s > 3.6) posters.forEach(p => p.load());
    if (fame > .005) boards.forEach(({ turn, s: face, i: n }) => {
      const beat = t / 4.2 + n * .37, step = Math.floor(beat), flip = reduced ? 0 : smooth(.86, 1, beat - step), at = (n + (step + (flip > .5 ? 1 : 0)) * 5) % posters.length;
      turn.rotation.y = (flip < .5 ? flip : flip - 1) * Math.PI; if (face.material.map !== posters[at].tex) face.material.map = posters[at].tex;
    });
    flags.forEach((fl, n) => { const p = fl.geometry.attributes.position; for (let q = 0; q < p.count; q++) p.setZ(q, Math.sin(p.getX(q) * 7 - t * 5 + n) * .12 * p.getX(q)); p.needsUpdate = true; });

    renderer.render(scene, cam);
  }
  resize();
  return {
    frame, resize, pointer,
    cheaper() { if (dpr > 1) { dpr = Math.max(1, dpr - .35); } else if (renderer.shadowMap.enabled) { key.castShadow = false; renderer.shadowMap.enabled = false; } else return false; resize(); return true; },
    get color() { return '#' + bg.getHexString(); },
    scene,
    get cost() { const { calls, triangles } = renderer.info.render; return { calls, triangles }; },
    pause() { playReels(false); playCompare(false); },
  };
}
