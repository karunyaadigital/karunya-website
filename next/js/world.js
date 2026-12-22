// The Karunya stage: one doctor, one city, eight scene changes.
// createWorld() builds everything once; frame(s, vis, t) draws scene position s (0 to 7).
import * as T from './vendor/three.module.min.js';

const BLUE = '#0251B0', NAVY = '#012A5E', LIME = '#D1FF42', SKY = '#B0E0E6', WHITE = '#FFFFFF';
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

// Repeatable random numbers, so the city looks the same on every visit.
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ------------------------------------------------------------------ scenes
   bg/city: colours. cam/look: camera. need: world units that must fit across
   a narrow screen. doc: x, z, scale, turn. Weights (0..1) raise each set piece. */
const SCENES = [
  { bg: BLUE,      city: '#2A74D0', cam: [0, 3.1, 11.5], look: [0, 1.75, 0], need: 4.6, doc: [0, 0, 1, 0],        vis: 0,    crowd: 1,  eyes: 0,  phone: 0, reels: 0, layers: 0, seo: 0, web: 0, fame: 0, arms: [2.5, 0.15], head: [0, 0] },
  { bg: NAVY,      city: '#0D3F7F', cam: [0.6, 3.0, 11.5], look: [0, 2.5, 0], need: 5.4, doc: [1.95, 1.0, .8, -.75], vis: 0,  crowd: 0,  eyes: 0,  phone: 1, reels: 0, layers: 0, seo: 0, web: 0, fame: 0, arms: [0.12, 0.12], head: [-.35, .22] },
  { bg: '#2F7FD6', city: '#5B9DE5', cam: [0, 3.4, 12], look: [0, 2.45, 0], need: 6.2, doc: [0, .6, 1, 0],         vis: .66,  crowd: 0,  eyes: 1,  phone: 0, reels: 1, layers: 0, seo: 0, web: 0, fame: 0, arms: [1.15, 1.15], head: [0, 0] },
  { bg: SKY,       city: '#D3EFF3', cam: [-1.2, 3.6, 12], look: [0, 2.5, 0], need: 6.4, doc: [2.35, 1.7, .62, -.7], vis: .76, crowd: 0,  eyes: 1,  phone: 0, reels: 0, layers: 1, seo: 0, web: 0, fame: 0, arms: [0.2, 1.6], head: [-.2, -.1] },
  { bg: '#F3F6FA', city: '#D5E3F3', cam: [0, 8.2, 14], look: [0, 2.35, 0], need: 6.6, doc: [0, 0, 1, 0],          vis: .94,  crowd: .8, eyes: .6, phone: 0, reels: 0, layers: 0, seo: 1, web: 0, fame: 0, arms: [0.2, 2.4], head: [0, -.1] },
  { bg: '#ECFFB4', city: '#D3EE86', cam: [.5, 3.1, 12], look: [0, 2.55, 0], need: 6.4, doc: [1.75, 1.5, .86, -.3], vis: .97, crowd: 0,  eyes: 1,  phone: 0, reels: 0, layers: 0, seo: 0, web: 1, fame: 0, arms: [0.15, 1.35], head: [-.1, 0] },
  { bg: LIME,      city: '#B4E516', cam: [0, 5.0, 16.5], look: [0, 3.25, 0], need: 9.2, doc: [0, 0, 1.12, 0],       vis: 1,   crowd: 1,  eyes: 1,  phone: 0, reels: 0, layers: 0, seo: 0, web: 0, fame: 1, arms: [2.6, 2.6], head: [0, -.08] },
  { bg: BLUE,      city: '#2A74D0', cam: [0, 2.9, 10], look: [0, 1.85, 0], need: 4.4, doc: [0, 0, 1, 0],           vis: 1,   crowd: 1,  eyes: 1,  phone: 0, reels: 0, layers: 0, seo: 0, web: 0, fame: 0, arms: [2.5, 0.6], head: [0, 0] },
];

/* ------------------------------------------------------------------ helpers */
const vinyl = (color, rough = .42, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };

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
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const pill = (g, x, y, w, h, r, fill, stroke) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } };
const cover = (g, img, x, y, w, h, fy = .3) => {
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * fy, sw, sh, x, y, w, h);
};
const loadImage = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const flat = (map, extra = {}) => new T.MeshBasicMaterial({ map, ...extra });

/* --------------------------------------------------- appearing-body material
   Skin and hair are cut away by a noisy line that climbs from the feet to the
   top of the head as "visibility" goes up. The cutting edge glows lime. */
function bodyMat(color, vis, rough = .5) {
  const m = vinyl(color, rough);
  m.onBeforeCompile = sh => {
    sh.uniforms.uVis = vis;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform float uVis;
      float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float edge=pow(uVis,.7)*3.3+.25-(vW.y+(n3(vW*9.)-.5)*.75);
      if(edge<0.&&uVis<.995) discard;`)
      .replace('#include <opaque_fragment>', `outgoingLight=mix(vec3(.64,1.,.055),outgoingLight,smoothstep(0.,.1,edge)*step(uVis,.995)+step(.995,uVis));
      #include <opaque_fragment>`);
  };
  return m;
}
function ghostMat(vis) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uVis: vis },
    vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 n,v;uniform float uVis;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.6);gl_FragColor=vec4(1.,1.,1.,f*.55*(1.-uVis));}',
  });
}

/* ------------------------------------------------------------------ doctor */
function makeDoctor(vis, { woman = true, badge } = {}) {
  const root = new T.Group();
  const white = vinyl('#FFFFFF', .5, { side: T.DoubleSide }), navy = vinyl(NAVY, .5), lime = vinyl(LIME, .3), dark = vinyl('#011B3D', .6);
  const skin = bodyMat(woman ? '#D89C74' : '#B57A54', vis), skin2 = bodyMat(woman ? '#C98A63' : '#A36A47', vis), hair = bodyMat('#14182B', vis, .38);
  const ghost = ghostMat(vis), body = [];
  const flesh = (geo, mat, x, y, z, parent) => { const m = mesh(geo, mat, x, y, z); parent.add(m); body.push(m); return m; };
  const V = (r, y) => new T.Vector2(r, y);

  // Legs and shoes
  for (const x of [-.2, .2]) {
    root.add(mesh(new T.CapsuleGeometry(.165, .55, 6, 18), navy, x, .55, 0));
    const shoe = mesh(new T.SphereGeometry(.2, 24, 16), dark, x, .13, .1); shoe.scale.set(.95, .62, 1.55); root.add(shoe);
    const sole = mesh(new T.CylinderGeometry(.2, .2, .05, 28), lime, x, .03, .1); sole.scale.set(.98, 1, 1.55); root.add(sole);
  }
  // Shirt, tie, open coat
  const shirt = mesh(new T.LatheGeometry([V(.5, .82), V(.5, 1.1), V(.45, 1.6), V(.41, 1.85), V(.31, 2), V(.19, 2.09)], 40), vinyl(SKY, .6, { side: T.DoubleSide })); shirt.scale.z = .8; root.add(shirt);
  const coat = mesh(new T.LatheGeometry([V(.67, .66), V(.69, .69), V(.665, .73), V(.6, 1.15), V(.53, 1.6), V(.48, 1.87), V(.36, 2.03), V(.23, 2.1)], 56, .36, Math.PI * 2 - .72), white); coat.scale.z = .82; root.add(coat);
  const inner = mesh(new T.CircleGeometry(.2, 24), dark, 0, 2.06, 0); inner.rotation.x = -Math.PI / 2; root.add(inner);
  const collar = mesh(new T.TorusGeometry(.205, .045, 12, 32), white, 0, 2.11, 0); collar.rotation.x = Math.PI / 2 - .12; root.add(collar);
  const tieShape = new T.Shape([V(-.05, .1), V(.05, .1), V(.035, .02), V(.085, -.52), V(0, -.64), V(-.085, -.52), V(-.035, .02)]);
  const tie = mesh(new T.ExtrudeGeometry(tieShape, { depth: .03, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }), lime, 0, 1.97, .27); tie.rotation.x = -.21; root.add(tie);
  for (const k of [-1, 1]) {
    const lap = new T.Shape([V(0, .3), V(.17 * k, .2), V(.21 * k, .03), V(.13 * k, .02), V(.02 * k, -.38)]);
    const l = mesh(new T.ExtrudeGeometry(lap, { depth: .02, bevelSize: .012, bevelThickness: .01, bevelSegments: 2 }), white, .13 * k, 1.79, .375); l.rotation.set(-.2, .3 * k, 0); root.add(l);
    const pocket = mesh(new T.ExtrudeGeometry(roundRect(.23, .2, .04), { depth: .02, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 }), white, .43 * k, 1.12, .36); pocket.rotation.set(-.1, .72 * k, 0); root.add(pocket);
  }
  if (badge) { const b = new T.Mesh(screenGeo(.2, .2, .05), flat(badge)); b.position.set(.345, 1.63, .4); b.rotation.set(-.13, .68, 0); root.add(b); }

  // Stethoscope
  const tube = pts => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 40, .028, 8);
  root.add(mesh(tube([[0, 2.16, -.24], [-.22, 2.14, -.1], [-.27, 2.03, .16], [-.23, 1.8, .42], [-.13, 1.56, .5], [0, 1.47, .52]]), dark));
  root.add(mesh(tube([[0, 2.16, -.24], [.22, 2.14, -.1], [.27, 2.03, .16], [.23, 1.8, .42], [.12, 1.56, .5], [0, 1.47, .52], [-.03, 1.36, .54]]), dark));
  const chest = mesh(new T.CylinderGeometry(.085, .1, .05, 28), vinyl('#DCE8F2', .15, { metalness: .7 }), -.03, 1.28, .56); chest.rotation.x = Math.PI / 2 - .1; root.add(chest);

  // Arms
  const arms = [1, -1].map(k => {
    const sh = new T.Group(); sh.position.set(.45 * k, 1.87, 0); root.add(sh);
    sh.add(mesh(new T.CapsuleGeometry(.15, .38, 6, 18), white, 0, -.22, 0));
    const el = new T.Group(); el.position.y = -.5; sh.add(el);
    el.add(mesh(new T.CapsuleGeometry(.145, .3, 6, 18), white, 0, -.14, 0));
    const cuff = mesh(new T.CylinderGeometry(.15, .165, .12, 24, 1, true), white, 0, -.33, 0); el.add(cuff);
    const hole = mesh(new T.CircleGeometry(.148, 20), dark, 0, -.37, 0); hole.rotation.x = Math.PI / 2; el.add(hole);
    const hand = flesh(new T.SphereGeometry(.14, 24, 18), skin, 0, -.5, 0, el); hand.scale.set(.85, 1.15, .7);
    flesh(new T.CapsuleGeometry(.04, .09, 4, 10), skin, -.11 * k, -.46, .02, el).rotation.z = -.7 * k;
    const gh = new T.Mesh(hand.geometry, ghost); gh.position.copy(hand.position); gh.scale.copy(hand.scale); el.add(gh);
    return { sh, el, k };
  });

  // Head
  const head = new T.Group(); head.position.y = 2.68; root.add(head);
  flesh(new T.CylinderGeometry(.13, .15, .26, 20), skin2, 0, 2.17, 0, root);
  const skull = flesh(new T.SphereGeometry(.53, 48, 36), skin, 0, 0, 0, head); skull.scale.set(1, .97, .95);
  const gs = new T.Mesh(skull.geometry, ghost); gs.scale.copy(skull.scale); head.add(gs);
  const cap = flesh(new T.SphereGeometry(.565, 48, 24, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .03, -.03, head); cap.rotation.x = -.42;
  if (woman) {
    const back = flesh(new T.SphereGeometry(.56, 40, 28), hair, 0, -.1, -.24, head); back.scale.set(1.03, 1.02, .66);
    flesh(new T.SphereGeometry(.23, 28, 20), hair, 0, .5, -.34, head);
    for (const k of [-1, 1]) { const f = flesh(new T.SphereGeometry(.3, 28, 20), hair, .27 * k, .36, .22, head); f.scale.set(1.05, .55, .75); f.rotation.set(.45, 0, -.5 * k); }
    flesh(new T.SphereGeometry(.026, 12, 10), bodyMat('#B3123F', vis), 0, .2, .49, head);
    for (const k of [-1, 1]) flesh(new T.SphereGeometry(.045, 14, 12), bodyMat('#F4C64F', vis, .2), .5 * k, -.17, .1, head);
  } else {
    for (const [x, y, z, r] of [[-.2, .45, .24, .2], [.04, .5, .27, .23], [.26, .43, .22, .19]]) flesh(new T.SphereGeometry(r, 24, 18), hair, x, y, z, head);
    const m = flesh(new T.CapsuleGeometry(.035, .2, 4, 12), hair, 0, -.15, .485, head); m.rotation.z = Math.PI / 2; m.scale.z = .7;
  }
  for (const k of [-1, 1]) {
    flesh(new T.SphereGeometry(.09, 18, 14), skin2, .52 * k, -.03, 0, head).scale.x = .55;
    const ch = flesh(new T.SphereGeometry(.075, 18, 14), bodyMat('#D9776B', vis), .3 * k, -.17, .385, head); ch.scale.set(1.1, .7, .3); ch.rotation.y = .6 * k;
    const br = flesh(new T.CapsuleGeometry(.018, .12, 4, 10), hair, .19 * k, .2, .465, head); br.rotation.z = Math.PI / 2 - .16 * k;
  }
  const eyes = [-1, 1].map(k => {
    const e = flesh(new T.SphereGeometry(.052, 18, 14), bodyMat('#14182B', vis, .15), .185 * k, .02, .472, head); e.scale.set(1, 1.35, .6);
    flesh(new T.SphereGeometry(.016, 8, 8), bodyMat('#FFFFFF', vis), .185 * k + .018, .05, .507, head); return e;
  });
  flesh(new T.SphereGeometry(.052, 18, 14), skin2, 0, -.08, .505, head);
  const smile = flesh(new T.TorusGeometry(.13, .02, 10, 24, Math.PI * .8), bodyMat('#7A2230', vis), 0, -.15, .462, head); smile.rotation.set(.22, 0, Math.PI * 1.1);
  // Things people can always see: glasses and the head mirror
  for (const k of [-1, 1]) {
    head.add(mesh(new T.TorusGeometry(.155, .024, 12, 40), lime, .19 * k, .02, .53));
    const arm = mesh(new T.CylinderGeometry(.016, .016, .5, 8), lime, .42 * k, .05, .28); arm.rotation.set(Math.PI / 2, 0, -.33 * k); head.add(arm);
    const lens = new T.Mesh(new T.CircleGeometry(.145, 28), new T.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: .16, depthWrite: false })); lens.position.set(.19 * k, .02, .53); head.add(lens);
  }
  const br = mesh(new T.TorusGeometry(.045, .02, 8, 16, Math.PI), lime, 0, .03, .54); head.add(br);
  const band = mesh(new T.TorusGeometry(.565, .032, 10, 64), vinyl(WHITE, .4), 0, .24, -.02); band.rotation.x = Math.PI / 2 - .25; band.scale.set(.98, .98, 1); head.add(band);
  const mirror = mesh(new T.CylinderGeometry(.165, .165, .04, 36), vinyl('#E8F2FA', .08, { metalness: .85 }), .0, .43, .53); mirror.rotation.x = Math.PI / 2 - .35; head.add(mirror);
  const rim = mesh(new T.TorusGeometry(.165, .022, 10, 40), lime, 0, .43, .545); rim.rotation.x = -.35; head.add(rim);

  return { root, head, arms, eyes, body, ghosts: ghost };
}

/* ------------------------------------------------------------------- world */
export async function createWorld(canvas, { mobile = false, reduced = false, base = '' } = {}) {
  const url = p => base + p;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.75);
  const scene = new T.Scene(), bg = new T.Color(BLUE); scene.background = bg; scene.fog = new T.Fog(bg, 17, 46);
  const cam = new T.PerspectiveCamera(32, 1, .1, 120);

  await Promise.all(['400 20px Waylimo', '500 20px Figtree', '700 20px Figtree'].map(f => document.fonts.load(f).catch(() => {})));
  const photoNames = ['garima', 'rishabh', 'manisha', 'raman', 'neetu'];
  const people = { garima: ['Dr. Garima Singh', 'Varanasi'], rishabh: ['Dr. Rishabh Jaiswal', 'Lucknow'], manisha: ['Dr. Manisha Chaudhary', 'Meerut'], raman: ['Dr. Raman Jindal', 'Meerut'], neetu: ['Dr. Neetu Pal', 'Greater Noida'] };
  const [logo, webA, webB, ...photos] = await Promise.all([url('assets/k-lime.png'), url('img/site-nurture.jpg'), url('img/site-sangeeta.jpg'), ...photoNames.map(n => url(`media/p-${n}.jpg`))].map(loadImage));

  // Light: a soft studio room for reflections, one key light with a shadow
  const room = new T.Scene(); room.background = new T.Color('#9fb8d6');
  for (const [x, y, z, w, h, c] of [[0, 9, 2, 12, 8, 4], [-9, 3, 4, 5, 8, 2.4], [9, 4, 1, 3, 9, 1.6]]) { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c, c, c), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 1, 0); room.add(p); }
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .05).texture; scene.environmentIntensity = .55; pm.dispose();
  const hemi = new T.HemisphereLight('#ffffff', BLUE, 1.15); scene.add(hemi);
  const key = new T.DirectionalLight('#fff8ea', 2.0); key.position.set(-5, 10, 8); key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -7, near: 1, far: 34 }); key.shadow.radius = 6; key.shadow.normalBias = .03; scene.add(key);

  const floor = new T.Mesh(new T.CircleGeometry(60, 48), new T.ShadowMaterial({ color: '#001B40', opacity: .26 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* City ------------------------------------------------------------------ */
  const cityMat = vinyl(WHITE, .75), B = [], dummy = new T.Object3D(), col = new T.Color();
  for (let i = 0; i < 118; i++) {
    const a = lerp(.95, Math.PI * 2 - .95, i / 117) + (rnd() - .5) * .05, far = i % 3, r = 13 + far * 5.5 + rnd() * 3;
    B.push({ a, r, w: 1.7 + rnd() * 1.6, d: 1.6 + rnd() * 1.4, h: 1.6 + rnd() * 3.2 + far * 1.5, tone: .86 + rnd() * .16 });
  }
  const blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), cityMat, B.length * 2);
  const tanks = new T.InstancedMesh(new T.CylinderGeometry(.3, .34, .55, 16).translate(0, .28, 0), cityMat, B.length), W = [];
  B.forEach((b, i) => {
    dummy.position.set(Math.sin(b.a) * b.r, 0, Math.cos(b.a) * b.r); dummy.rotation.set(0, b.a + Math.PI, 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix();
    blocks.setMatrixAt(i, dummy.matrix); blocks.setColorAt(i, col.setScalar(b.tone));
    const inv = dummy.clone(); inv.scale.setScalar(1); inv.updateMatrix();
    const at = (x, y, z, sx, sy, sz) => { dummy.position.set(x, y, z).applyMatrix4(inv.matrix); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); return dummy.matrix; };
    blocks.setMatrixAt(B.length + i, at(0, b.h, 0, b.w + .16, .12, b.d + .16)); blocks.setColorAt(B.length + i, col.setScalar(1.06));
    tanks.setMatrixAt(i, at((rnd() - .5) * b.w * .5, b.h + .12, 0, ...(rnd() > .45 ? [1, 1, 1] : [.001, .001, .001]))); tanks.setColorAt(i, col.setScalar(.8));
    const nx = Math.max(2, Math.floor(b.w / .62)), ny = Math.floor(b.h / .8);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) W.push({ m: at((x - (nx - 1) / 2) * (b.w / nx), .55 + y * .78, b.d / 2 + .015, .28, .4, 1).clone(), on: rnd() });
  });
  scene.add(blocks, tanks);
  const windows = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: WHITE }), W.length);
  W.forEach((w, i) => { windows.setMatrixAt(i, w.m); windows.setColorAt(i, col.set(NAVY)); }); scene.add(windows);
  // Temple spires, for a Varanasi skyline
  const spireGeo = new T.LatheGeometry([[1.05, 0], [1.05, .9], [.95, 1], [.98, 1.4], [.86, 2.3], [.6, 3.3], [.26, 4.1], [.3, 4.25], [.12, 4.45], [.03, 4.95], [0, 4.95]].map(p => new T.Vector2(...p)), 20);
  const flagGeo = new T.ShapeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(.75, .2), new T.Vector2(0, .42)])), flagMat = new T.MeshBasicMaterial({ color: LIME, side: T.DoubleSide }), flags = [];
  for (const [a, r, s] of [[2.5, 12, 1.15], [3.9, 12.5, 1.3], [3.4, 20, 1.8], [1.75, 15, 1.2], [4.6, 14, 1.1]]) {
    const g = new T.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.scale.setScalar(s); g.add(new T.Mesh(spireGeo, cityMat));
    const f = new T.Mesh(flagGeo, flagMat); f.position.y = 4.85; g.add(f); flags.push(f); scene.add(g);
  }

  /* Podium ---------------------------------------------------------------- */
  const podMat = vinyl('#ffffff', .5), podium = mesh(new T.CylinderGeometry(1.5, 1.6, .22, 72), podMat, 0, .11, 0); scene.add(podium);
  const ringMat = new T.MeshBasicMaterial({ color: LIME }), ring = new T.Mesh(new T.TorusGeometry(1.53, .035, 10, 96), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = .2; scene.add(ring);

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
  const N = mobile ? 70 : 140, C = [], skins = ['#C98F68', '#A86F4B', '#8A5637', '#DDAE88'], clothes = [WHITE, SKY, '#7FB4F0', '#F2B8C6', LIME, '#F5D98B', '#DCE4EE', '#6FD0C5'];
  for (let i = 0; i < N; i++) C.push({ a: rnd() * 6.283, r: 2.7 + Math.pow(rnd(), .85) * 6.2, v: (rnd() > .5 ? 1 : -1) * (.05 + rnd() * .07), h: .85 + rnd() * .3, p: rnd() * 6.283, j: rnd() });
  const inst = (geo, rough, n = N) => { const m = new T.InstancedMesh(geo, vinyl(WHITE, rough), n); m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); return m; };
  const cBody = inst(new T.LatheGeometry([[0, 0], [.24, .01], [.27, .06], [.25, .35], [.19, .66], [.1, .78], [0, .8]].map(p => new T.Vector2(...p)), 20), .5);
  const cHead = inst(new T.SphereGeometry(.17, 20, 16), .5), cHair = inst(new T.SphereGeometry(.195, 20, 12, 0, 6.3, 0, 1.62), .4), cArm = inst(new T.CapsuleGeometry(.05, .24, 4, 10), .5);
  const cPhone = new T.InstancedMesh(new T.BoxGeometry(.13, .23, .025), new T.MeshBasicMaterial({ color: WHITE }), N); cPhone.frustumCulled = false; scene.add(cPhone);
  C.forEach((c, i) => { const cl = clothes[Math.floor(rnd() * clothes.length)], sk = skins[Math.floor(rnd() * 4)]; cBody.setColorAt(i, col.set(cl)); cHead.setColorAt(i, col.set(sk)); cArm.setColorAt(i, col.set(cl)); cHair.setColorAt(i, col.set(rnd() > .18 ? '#14182B' : '#C7D1DD')); });

  /* Hearts ---------------------------------------------------------------- */
  const hs = new T.Shape(); hs.moveTo(0, -.5); hs.bezierCurveTo(-.9, .05, -.55, .75, 0, .32); hs.bezierCurveTo(.55, .75, .9, .05, 0, -.5);
  const HN = mobile ? 26 : 48, hearts = inst(new T.ExtrudeGeometry(hs, { depth: .16, bevelSize: .06, bevelThickness: .06, bevelSegments: 4 }).translate(0, 0, -.08), .3, HN), H = [];
  for (let i = 0; i < HN; i++) { const a = rnd() * 6.283, r = 2.2 + rnd() * 5.5; H.push({ x: Math.sin(a) * r, z: Math.cos(a) * r * .8 - 1, o: rnd(), v: .1 + rnd() * .1, s: .13 + rnd() * .16 }); hearts.setColorAt(i, col.set(i % 3 ? '#FF4D73' : WHITE)); }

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
  const reelNames = ['garima', 'k-reelbaaz', 'tanima', 'alka', 'raman', 'manisha-testimonial', 'tanu', 'k-why', 'neetu-camp', 'alka2'];
  const loader = new T.TextureLoader(), reelGroup = new T.Group(); scene.add(reelGroup);
  const pBody = slabGeo(1.02, 1.82, .13, .07), pScreen = screenGeo(.94, 1.68, .09), pMat = vinyl(NAVY, .25);
  const reels = reelNames.map((n, i) => {
    const g = new T.Group(); g.add(mesh(pBody, pMat));
    const t = loader.load(url(`media/loops/${n}.jpg`)); t.colorSpace = T.SRGBColorSpace;
    const s = new T.Mesh(pScreen, flat(t)); s.position.z = .012; g.add(s); reelGroup.add(g);
    let video = null;
    if (!reduced && (!mobile || i < 4)) {
      video = document.createElement('video'); Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none', src: url(`media/loops/${n}.mp4`) });
      video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
      video.addEventListener('playing', () => { const v = new T.VideoTexture(video); v.colorSpace = T.SRGBColorSpace; s.material.map = v; s.material.needsUpdate = true; }, { once: true });
    }
    return { g, video, row: i % 2, i: Math.floor(i / 2) };
  });
  let playing = false;
  const playReels = on => { if (on === playing) return; playing = on; for (const r of reels) if (r.video) on ? r.video.play().catch(() => {}) : r.video.pause(); };

  /* Scene 3: one reel, pulled apart into its layers ------------------------- */
  const layerSet = new T.Group(); scene.add(layerSet);
  const face = photos[4], LW = 2.2, LH = 3.9, cw = 440, ch = 780;
  const layerDefs = [
    ['Raw clip', (g) => { g.filter = 'saturate(.25) brightness(.82) contrast(.85)'; if (face) cover(g, face, 0, 0, cw, ch, .4); g.filter = 'none'; }, 1],
    ['Colour', (g) => { g.filter = 'saturate(1.25) contrast(1.06) brightness(1.04)'; if (face) cover(g, face, 0, 0, cw, ch, .4); g.filter = 'none'; }, 1],
    ['Animation', (g) => { g.strokeStyle = LIME; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(cw / 2, 330, 176, -2.6, .9); g.stroke(); g.beginPath(); g.arc(cw / 2, 330, 176, 1.6, 2.7); g.stroke();
      pill(g, 26, 40, 176, 60, 30, LIME); g.fillStyle = NAVY; g.font = '700 30px Figtree'; g.fillText('Tip 1 of 3', 46, 81); g.fillStyle = '#FF4D73'; g.beginPath(); g.arc(372, 560, 34, 0, 7); g.fill(); g.fillStyle = WHITE; g.font = '700 46px Figtree'; g.fillText('+', 359, 576); }, 0],
    ['Captions', (g) => { pill(g, 34, 590, 372, 76, 18, BLUE); pill(g, 74, 676, 292, 70, 18, LIME); g.textAlign = 'center'; g.fillStyle = WHITE; g.font = '700 38px Figtree'; g.fillText('Healthy teeth,', cw / 2, 641); g.fillStyle = NAVY; g.fillText('simply said', cw / 2, 724); }, 0],
    ['Sound', (g) => { for (let i = 0; i < 27; i++) { const h = 14 + Math.abs(Math.sin(i * .9) * Math.cos(i * .37)) * 96; pill(g, 28 + i * 14.6, 480 - h / 2, 8, h, 4, i < 15 ? NAVY : WHITE); } }, 0],
  ];
  const paneGeo = screenGeo(LW, LH, .2), labelGeo = screenGeo(1.12, .34, .17);
  const layers = layerDefs.map(([name, draw, solid], i) => {
    const g = new T.Group();
    const pane = new T.Mesh(paneGeo, flat(canvasTex(cw, ch, (c, w, h) => { if (!solid) { pill(c, 5, 5, w - 10, h - 10, 36, 'rgba(255,255,255,.2)', 'rgba(255,255,255,.95)'); c.lineWidth = 8; pill(c, 5, 5, w - 10, h - 10, 36, null, 'rgba(255,255,255,.95)'); } draw(c); }), { transparent: true, side: T.DoubleSide, depthWrite: !!solid }));
    pane.castShadow = !!solid; pane.renderOrder = 10 + i; g.add(pane);
    const lab = new T.Mesh(labelGeo, flat(canvasTex(336, 102, (c, w, h) => { c.fillStyle = i ? NAVY : '#5A6D8C'; c.fillRect(0, 0, w, h); c.fillStyle = WHITE; c.textAlign = 'center'; c.font = '700 48px Figtree'; c.fillText(name, w / 2, 67); }), { transparent: true }));
    lab.position.set(-.5, LH / 2 + .24, 0); lab.renderOrder = 20 + i; g.add(lab); layerSet.add(g); return g;
  });

  /* Scene 4: search bar, pins, paths --------------------------------------- */
  const seoSet = new T.Group(); scene.add(seoSet);
  const bar = new T.Group(); bar.add(mesh(slabGeo(4.7, .86, .42, .16), vinyl(WHITE, .35)));
  const bt = new T.Mesh(screenGeo(4.66, .82, .4), flat(canvasTex(1140, 200, (g, w, h) => { g.fillStyle = WHITE; g.fillRect(0, 0, w, h); g.lineWidth = 13; g.strokeStyle = BLUE; g.beginPath(); g.arc(98, 92, 30, 0, 7); g.moveTo(120, 114); g.lineTo(144, 138); g.stroke(); g.fillStyle = NAVY; g.font = '500 74px Figtree'; g.fillText('doctor near me', 186, 125); pill(g, w - 232, 32, 196, 136, 68, LIME); g.fillStyle = NAVY; g.font = '700 54px Figtree'; g.fillText('Call', w - 186, 118); }))); bt.position.z = .012; bar.add(bt); bar.position.set(0, 5.35, 0); seoSet.add(bar);
  const pinGeo = new T.LatheGeometry([[0, 0], [.1, .22], [.3, .62], [.42, .95], [.42, 1.2], [.3, 1.45], [.12, 1.56], [0, 1.58]].map(p => new T.Vector2(...p)), 32);
  const pin = new T.Group(); pin.add(mesh(pinGeo, vinyl(LIME, .25))); const dot = mesh(new T.SphereGeometry(.2, 24, 18), vinyl(NAVY, .4), 0, 1.07, .27); pin.add(dot); seoSet.add(pin);
  const PN = 13, pins = inst(pinGeo, .3, PN), pinAt = [];
  for (let i = 0; i < PN; i++) { const a = 1.5 + (i / (PN - 1)) * 3.3, r = 8.6 + (i % 3) * 1.5; pinAt.push([Math.sin(a) * r, Math.cos(a) * r]); pins.setColorAt(i, col.set(i % 2 ? '#8DB9EC' : WHITE)); }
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
  const boards = photoNames.map((n, i) => {
    const g = new T.Group(), big = i % 2 ? 1 : 1.12, a = (i - 2) * .36, r = 8.4;
    g.add(mesh(slabGeo(2.3, 3, .1, .14), vinyl(NAVY, .4), 0, 4.9, 0));
    const t = canvasTex(552, 720, (c, w, h) => { c.fillStyle = BLUE; c.fillRect(0, 0, w, h); if (photos[i]) cover(c, photos[i], 0, 0, w, h - 118, .25); c.fillStyle = NAVY; c.fillRect(0, h - 118, w, 118); c.fillStyle = WHITE; c.font = `700 ${people[n][0].length > 21 ? 38 : 43}px Figtree`; c.fillText(people[n][0], 26, h - 66); c.fillStyle = LIME; c.font = '500 33px Figtree'; c.fillText(people[n][1], 26, h - 24); });
    const s = new T.Mesh(screenGeo(2.2, 2.9, .06), flat(t)); s.position.set(0, 4.9, .012); g.add(s);
    for (const x of [-.7, .7]) g.add(mesh(new T.CylinderGeometry(.07, .07, 3.5, 12), vinyl(NAVY, .5), x, 1.75, -.1));
    g.position.set(Math.sin(a) * r + .75, 0, -Math.cos(a) * r + 1.6); g.rotation.y = -a * .8; g.scale.setScalar(big); fameSet.add(g); return { g, big, i };
  });

  /* ---------------------------------------------------------------- drawing */
  let W0 = 1, H0 = 1, shiftX = 0, shiftY = 0; const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  function resize() {
    W0 = canvas.clientWidth || innerWidth; H0 = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(W0, H0, false); cam.aspect = W0 / H0;
    const narrow = W0 < 860; shiftX = narrow ? 0 : .205; shiftY = narrow ? .215 : .02;
  }
  const A = new T.Color(), Bc = new T.Color(), cityA = new T.Color(), target = new T.Vector3();
  const rise = (g, w, drop = 7) => { g.visible = w > .004; g.position.y = -(1 - w) * drop; };
  let lastLit = -1, lastBlend = -1, last = 0;

  function frame(s, visNow, t) {
    const dt = Math.min(.05, Math.max(0, t - last)); last = t; if (reduced) t = 2.2;
    s = clamp(s, 0, SCENES.length - 1);
    const i = Math.min(SCENES.length - 2, Math.floor(s)), f = s - i, a = SCENES[i], b = SCENES[i + 1];
    const k = n => lerp(a[n], b[n], f), kv = (n, j) => lerp(a[n][j], b[n][j], f);
    // Set pieces leave before the next ones arrive
    const w = n => a[n] && b[n] ? k(n) : a[n] ? 1 - smooth(0, .55, f) : b[n] ? smooth(.45, 1, f) : 0;
    vis.value = visNow;
    const eyes = i === 0 ? Math.max(visNow * (1 - f), 0) : k('eyes'), crowdW = k('crowd');

    // Colour
    bg.lerpColors(A.set(a.bg), Bc.set(b.bg), f); scene.fog.color.copy(bg); hemi.groundColor.copy(bg);
    cityA.lerpColors(A.set(a.city), Bc.set(b.city), f); cityMat.color.copy(cityA); podMat.color.copy(cityA).lerp(A.set(WHITE), .35);
    const lum = bg.r * .3 + bg.g * .59 + bg.b * .11;
    ringMat.color.set(LIME).lerp(A.set(BLUE), smooth(.35, .7, lum));
    // City windows light up with visibility
    if (Math.abs(visNow - lastLit) > .012 || Math.abs(s - lastBlend) > .03) {
      lastLit = visNow; lastBlend = s; const off = cityA.clone().lerp(A.set(NAVY), .28), on = lum > .45 ? Bc.set(BLUE) : Bc.set(LIME);
      const lit = i === 1 && f < .4 ? .16 : .06 + visNow * .62; W.forEach((q, n) => windows.setColorAt(n, q.on < lit ? on : off)); windows.instanceColor.needsUpdate = true;
    }

    // Camera
    pointer.sx += (pointer.x - pointer.sx) * .05; pointer.sy += (pointer.y - pointer.sy) * .05;
    target.set(kv('look', 0), kv('look', 1), kv('look', 2));
    cam.position.set(kv('cam', 0), kv('cam', 1), kv('cam', 2)).sub(target);
    const dist = cam.position.length(), usable = W0 < 860 ? 1 : .54, fit = k('need') / (2 * Math.tan(16 * Math.PI / 180) * cam.aspect * usable);
    cam.position.multiplyScalar(Math.max(1, fit / dist)).add(target);
    cam.position.x += pointer.sx * .8; cam.position.y += -pointer.sy * .35 + Math.sin(f * Math.PI) * 1.1;
    cam.lookAt(target); scene.fog.near = 17 + Math.max(0, fit - dist); scene.fog.far = 46 + Math.max(0, fit - dist);
    cam.setViewOffset(W0, H0, -shiftX * W0, -(shiftY + (W0 < 860 ? .055 * k('seo') : 0)) * H0, W0, H0);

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

    // Crowd
    const showCrowd = crowdW > .01; for (const m of [cBody, cHead, cHair, cArm, cPhone]) m.visible = showCrowd;
    if (showCrowd) {
      C.forEach((c, n) => {
        const att = smooth(c.j * .55, c.j * .55 + .4, eyes); c.a += c.v * dt * (1 - att) * (reduced ? 0 : 1);
        const front = smooth(.35, 1, Math.cos(c.a)), r = c.r * (1 - .3 * front), x = Math.sin(c.a) * r, z = Math.cos(c.a) * r, clear = W0 < 860 ? 1 : smooth(-3.6, -2.5, x - z * .12) + smooth(-1.5, -3.5, z), size = c.h * smooth(c.j * .5, c.j * .5 + .5, crowdW) * Math.min(1, clear) * (c.j < .5 ? 1 - front : 1) + .0001;
        const walk = c.a + (c.v > 0 ? Math.PI / 2 : -Math.PI / 2), face = c.a + Math.PI; let d = face - walk; d = Math.atan2(Math.sin(d), Math.cos(d)); const ry = walk + d * att;
        const y = Math.abs(Math.sin(t * lerp(7, 5, att) + c.p)) * lerp(.035, .13 * (c.j > .4 ? 1 : .2), att);
        const sn = Math.sin(ry), cs = Math.cos(ry), put = (m, ox, oy, oz, rx, rz = 0) => { dummy.position.set(x + (cs * ox + sn * oz) * size, y + oy * size, z + (-sn * ox + cs * oz) * size); dummy.rotation.set(rx, ry, rz, 'YXZ'); dummy.scale.setScalar(size); dummy.updateMatrix(); m.setMatrixAt(n, dummy.matrix); };
        put(cBody, 0, 0, 0, 0); const nod = lerp(.5, -.25, att); put(cHead, 0, .92, .02, nod); put(cHair, 0, .935, 0, nod - .55);
        put(cArm, .19, lerp(.56, .84, att), lerp(.17, .08, att), lerp(-1.15, -2.9, att)); put(cPhone, .19, lerp(.68, 1.13, att), lerp(.33, .13, att), lerp(-.75, .05, att));
      });
      for (const m of [cBody, cHead, cHair, cArm, cPhone]) m.instanceMatrix.needsUpdate = true;
    }
    const love = eyes * crowdW; hearts.visible = love > .05;
    if (hearts.visible) { H.forEach((h, n) => { const q = (h.o + t * h.v) % 1, z = h.s * Math.sin(q * Math.PI) * smooth(.1, .8, love); dummy.position.set(h.x + Math.sin(t + n) * .2, .9 + q * 4.6, h.z); dummy.rotation.set(0, Math.sin(t * 1.4 + n) * .7, Math.sin(t + n * 2) * .2); dummy.scale.setScalar(z); dummy.updateMatrix(); hearts.setMatrixAt(n, dummy.matrix); }); hearts.instanceMatrix.needsUpdate = true; }

    // Set pieces
    const p1 = w('phone'); rise(phoneSet, p1); phoneSet.position.x = -.35; phoneSet.position.y += 2.95 + Math.sin(t * .8) * .04; phoneSet.position.z = -.6; phoneSet.rotation.set(-.04, .2 + Math.sin(t * .5) * .03, 0);
    const p2 = w('reels'); reelGroup.visible = p2 > .004; playReels(p2 > .1 && !reduced);
    if (reelGroup.visible) reels.forEach(r => { const q = ((r.i + .5 * r.row) / 5 + t * .022 * (r.row ? 1 : -1) + 20) % 1, th = (q - .5) * 3.1, edge = smooth(0, .12, q) * smooth(1, .88, q); r.g.position.set(Math.sin(th) * 3.15, (r.row ? 3.75 : 1.7) - (1 - p2) * (5 + r.i), -Math.cos(th) * 2.5 + .6); r.g.rotation.set(r.row ? .06 : -.04, -th * .72, 0); r.g.scale.setScalar(edge * 1.0 + .001); });
    const p3 = w('layers'); rise(layerSet, smooth(0, .5, p3)); layerSet.position.y += 2.55; layerSet.position.x = -.5; layerSet.rotation.set(.06, .82 + Math.sin(t * .45) * .06, 0); layers.forEach((g, n) => { const o = (n - 2) * 1.02 * smooth(.35, 1, p3); g.position.set(0, Math.sin(t * 1.1 + n * .8) * .04, o); });
    const p4 = w('seo'); rise(seoSet, p4, -6); seoSet.position.y += Math.sin(t * .9) * .05; pin.position.set(0, 3.4 + Math.abs(Math.sin(t * 2)) * .12, 0); pin.rotation.set(-.35, Math.sin(t * .8) * .25, 0); pin.scale.setScalar(.76); bar.position.y = W0 < 860 ? 5.2 : 5.4; bar.rotation.x = -.28;
    pins.visible = beads.visible = p4 > .01;
    if (p4 > .01) { pinAt.forEach(([x, z], n) => { dummy.position.set(x, (1 - smooth(n / PN * .5, n / PN * .5 + .5, p4)) * 9, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(.72); dummy.updateMatrix(); pins.setMatrixAt(n, dummy.matrix); }); pins.instanceMatrix.needsUpdate = true;
      arcs.forEach((c, n) => { for (let j = 0; j < BE; j++) { const q = (j / BE + t * .09) % 1; c.getPoint(q, dummy.position); dummy.scale.setScalar(Math.sin(q * Math.PI) * p4 * 1.1); dummy.updateMatrix(); beads.setMatrixAt(n * BE + j, dummy.matrix); } }); beads.instanceMatrix.needsUpdate = true; }
    const p5 = w('web'); rise(webSet, p5, 6); winA.position.set(-.75, 2.0 + Math.sin(t * .8) * .04, -.3); winA.rotation.set(-.02, .2, 0); winB.position.set(.75, 4.35 + Math.sin(t * .8 + 2) * .05, -1.9); winB.rotation.set(.04, -.16, 0);
    boards.forEach(({ g, big, i: n }) => { const q = smooth(Math.abs(n - 2) * .15, Math.abs(n - 2) * .15 + .6, fame); g.visible = q > .005; g.scale.set(big, big * (q + .001), big); });
    flags.forEach((fl, n) => fl.rotation.y = -.3 + Math.sin(t * 2 + n) * .35);

    renderer.render(scene, cam);
  }
  resize();
  return {
    frame, resize, pointer,
    cheaper() { if (dpr > 1) { dpr = Math.max(1, dpr - .35); } else if (renderer.shadowMap.enabled) { key.castShadow = false; renderer.shadowMap.enabled = false; } else return false; resize(); return true; },
    get color() { return '#' + bg.getHexString(); },
    pause() { playReels(false); },
  };
}
