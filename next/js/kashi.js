// Kashi: ghats, havelis, temples, river, boats and lamps around the stage.
import * as T from './vendor/three.module.min.js';
import { Bag, BLUE, NAVY, LIME, SKY, WHITE, GOLD, MARIGOLD, SINDOOR, lerp, clamp, smooth, rnd, cyl, lathe, flatten, cusped, extrude, petal, drawButa, drawFlower, drawElephant, canvasTex, stoneMat, vinyl, NOISE } from './kit.js';

/* ------------------------------------------------------------- building parts
   Each part goes into: s (stone, tinted by the scene), p (paint, own colours), g (glow behind windows). */
const kalash = lathe([[0, 0], [.5, 0], [.55, .12], [.3, .22], [.62, .5], [.62, .72], [.28, .98], [.36, 1.08], [.16, 1.2], [.2, 1.36], [.05, 1.7], [0, 2.1]], 12);
const dome = lathe([[1.02, 0], [1.1, .16], [1.08, .4], [.93, .72], [.62, 1], [.26, 1.18], [.1, 1.3], [0, 1.32]], 18);
const ribbed = (r, h, n = 14) => { const g = new T.SphereGeometry(1, n * 2, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .075 * Math.cos(a * n); p.setXYZ(i, p.getX(i) * r * k, p.getY(i) * h, p.getZ(i) * r * k); } g.computeVertexNormals(); return g; };
const amalaka = ribbed(1, .34);
const column = lathe([[.16, 0], [.16, .06], [.1, .1], [.115, .2], [.085, .3], [.08, .78], [.12, .84], [.1, .88], [.17, .95], [.17, 1]], 10);

function frameArch(o, x, y, z, w, h, { lobes = 7, glow = true, shutters = false, d = .07, paint } = {}) {
  const inner = cusped(w, h, lobes), outer = new T.Shape([new T.Vector2(-w * .66, -.02), new T.Vector2(-w * .66, h * 1.13), new T.Vector2(w * .66, h * 1.13), new T.Vector2(w * .66, -.02)]); outer.holes.push(inner);
  o.s.add(extrude(outer, d, .008), 1.07, [x, y, z]); o.s.box(w * 1.5, .05, d + .07, x, y + h * 1.13, z + d / 2, 1.14); o.s.box(w * 1.44, .045, d + .05, x, y - .05, z + d / 2, 1.1);
  o.p.add(new T.ShapeGeometry(inner, 5), '#0A2145', [x, y, z + .004]);
  if (glow) o.g.add(new T.ShapeGeometry(inner, 5), 1, [x, y + h * .02, z + .01, 0, 0, 0, .9, .94, 1], null, rnd());
  if (shutters) for (const k of [-1, 1]) { o.p.box(w * .4, h * .74, .025, x + k * w * .66, y + .02, z + d + .05, paint || '#2F7FD6', [0, k * .75, 0]); for (let i = 0; i < 4; i++) o.p.box(w * .32, .018, .035, x + k * w * .66, y + .08 + i * h * .16, z + d + .05, WHITE, [0, k * .75, 0]); }
}
// Sloping stone eave on brackets
function chhajja(o, x, y, z, w, d = .26, n = Math.max(3, Math.round(w / .34))) {
  o.s.box(w, .045, d, x, y, z + d * .42, 1.12, [.3, 0, 0]); o.s.box(w, .05, .05, x, y + .02, z + .02, 1.05);
  for (let i = 0; i < n; i++) { const bx = x + (i - (n - 1) / 2) * (w * .94 / Math.max(1, n - 1)); o.s.box(.045, .16, .07, bx, y - .13, z + .04, .82, [.5, 0, 0]); }
}
function parapet(o, x, y, z, w, h = .24) {
  o.s.box(w, .05, .09, x, y, z, 1.08); const n = Math.round(w / .17), g = extrude(petal(.13, h), .05);
  for (let i = 0; i < n; i++) o.s.add(g, i % 2 ? 1.02 : 1.1, [x + (i - (n - 1) / 2) * (w / n), y + .03, z - .025]);
}
function chhatri(o, x, y, z, s = 1, n = 6) {
  o.s.add(cyl(.5, .54, .1, n), 1.05, [x, y, z, 0, 0, 0, s]);
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.283; o.s.add(column, 1.08, [x + Math.sin(a) * .4 * s, y + .1 * s, z + Math.cos(a) * .4 * s, 0, 0, 0, s * .52, s * .72, s * .52]); }
  o.s.add(cyl(.4, .68, .11, n * 2), 1.15, [x, y + .8 * s, z, 0, 0, 0, s]); o.s.add(cyl(.44, .46, .07, 18), .92, [x, y + .9 * s, z, 0, 0, 0, s]);
  o.s.add(dome, 1.1, [x, y + .96 * s, z, 0, 0, 0, .42 * s, .46 * s, .42 * s]); o.p.add(kalash, GOLD, [x, y + 1.54 * s, z, 0, 0, 0, .12 * s]);
  o.g.add(new T.SphereGeometry(.09, 8, 6), 1, [x, y + .52 * s, z, 0, 0, 0, s], null, .05);
}
// Hanging balcony with three arches, a lotus base and a curved Bangla roof
function jharokha(o, x, y, z, w = 1, h = .95) {
  const d = .36; for (let i = 0; i < 5; i++) o.s.box(w * (.34 + i * .165), .062, d * (.3 + i * .18), x, y - .31 + i * .062, z + d * (.15 + i * .09), .84 + i * .06);
  o.s.box(w * 1.1, .07, d + .12, x, y, z + d / 2, 1.14); o.s.box(w, h * .3, .05, x, y + .07, z + d, 1.02);
  for (let i = 0; i < 5; i++) o.p.add(new T.CircleGeometry(.05 * w, 4), '#0A2145', [x + (i - 2) * w * .19, y + .07 + h * .15, z + d + .03]);
  for (const k of [-1.5, -.5, .5, 1.5]) o.s.add(column, 1.12, [x + k * w * .315, y + .07 + h * .28, z + d, 0, 0, 0, .3, h * .62, .3]);
  o.p.box(w * .92, h * .62, .02, x, y + .07 + h * .28, z + .03, '#0A2145'); o.g.box(w * .86, h * .56, .01, x, y + .1 + h * .28, z + .05, 1); o.g.key.fill(rnd() * .5, o.g.key.length - 36);
  const sc = w * .27; for (const k of [-1, 0, 1]) { const sh = new T.Shape([new T.Vector2(-sc * .58, 0), new T.Vector2(-sc * .58, .2), new T.Vector2(sc * .58, .2), new T.Vector2(sc * .58, 0)]); const arc = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; arc.push(new T.Vector2(Math.cos(a) * sc * .5, Math.sin(a) * .15 * (1 - .22 * Math.abs(Math.cos(a * 2.5))))); } sh.holes.push(new T.Path(arc)); o.s.add(extrude(sh, .04), 1.08, [x + k * w * .315, y + .07 + h * .74, z + d - .02]); }
  o.s.box(w * 1.24, .05, d * 1.5, x, y + .07 + h * .95, z + d * .55, 1.15, [.1, 0, 0]);
  o.s.add(new T.SphereGeometry(1, 20, 8, 0, 6.3, 0, 1.57), 1.06, [x, y + .1 + h, z + d * .45, 0, 0, 0, w * .53, .27, d * .8]);
  for (const k of [-1, 0, 1]) o.p.add(kalash, GOLD, [x + k * w * .28, y + (k ? .3 : .35) + h, z + d * .45, 0, 0, 0, .075]);
}
// North Indian temple tower: stepped plan, horizontal courses, small towers hugging the big one
const PLAN = (() => { const q = [[1, .3], [1, .3], [.9, .3], [.9, .56], [.8, .56], [.8, .8], [.56, .8], [.56, .9], [.3, .9], [.3, 1]], out = []; for (let k = 0; k < 4; k++) for (const [a, b] of q) { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; out.push([a * c - b * s, a * s + b * c]); } return out; })();
function tower(h, r, levels) {
  const pos = [], ring = l => { const t = l / levels, c = Math.pow(1 - Math.pow(t, 2.1), .72) * .84 + .16, k = r * c * (l % 2 ? .945 : 1); return PLAN.map(([x, z]) => [x * k, t * h, z * k]); };
  for (let l = 0; l < levels; l++) { const a = ring(l), b = ring(l + 1); for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; pos.push(...a[i], ...b[i], ...a[j], ...a[j], ...b[i], ...b[j]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
const tBig = tower(1, .34, 34), tSmall = tower(1, .34, 16), horseshoe = extrude(cusped(1, 1, 5, .25), .12);
function shikhara(o, x, y, z, h, detail = 1) {
  const put = (g, px, py, pz, s, c) => { o.s.add(g, c, [x + px, y + py, z + pz, 0, 0, 0, s]); const top = py + s; o.s.add(cyl(.07, .1, .05, 12), .95, [x + px, y + top - .01, z + pz, 0, 0, 0, s]); o.s.add(amalaka, 1.16, [x + px, y + top + .065 * s, z + pz, 0, 0, 0, .125 * s]); o.p.add(kalash, GOLD, [x + px, y + top + .1 * s, z + pz, 0, 0, 0, .075 * s]); };
  put(tBig, 0, 0, 0, h, 1.04);
  if (detail) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, sx = Math.sin(a), cz = Math.cos(a); put(tSmall, sx * h * .245, 0, cz * h * .245, h * .56, 1.1); const b = a + Math.PI / 4; put(tSmall, Math.sin(b) * h * .33, 0, Math.cos(b) * h * .33, h * .34, 1); for (let i = 0; i < 3; i++) o.s.add(horseshoe, 1.2, [x + sx * h * (.315 - i * .035), y + h * (.6 + i * .11), z + cz * h * (.315 - i * .035), 0, a, 0, h * (.1 - i * .02)]); }
}

/* ---------------------------------------------------------------- prototypes */
const kinds = {
  haveli() { // three floors, arcade, hanging balcony, corner pavilions
    const o = bags(), w = 3.5; o.s.box(w, 3.3, 2, 0, 0, -1, .97); o.s.box(w + .2, .22, 2.2, 0, 0, -1, .88);
    for (const x of [-1.15, 0, 1.15]) frameArch(o, x, .24, 0, .68, .9, { d: .09 }); o.s.box(w + .06, .07, .1, 0, 1.36, 0, 1.12); chhajja(o, 0, 1.45, 0, w + .1);
    jharokha(o, 0, 1.86, 0, 1.15, .82); for (const x of [-1.22, 1.22]) { frameArch(o, x, 1.74, 0, .46, .72, { shutters: true, lobes: 5, paint: '#6CC4C0' }); }
    o.s.box(w + .06, .06, .08, 0, 2.84, 0, 1.1); for (let i = 0; i < 9; i++) o.s.add(extrude(petal(.2, .24), .03), 1.14, [(i - 4) * .4, 2.93, 0]);
    chhajja(o, 0, 3.24, 0, w + .24, .3); parapet(o, 0, 3.32, .02, w + .1, .26); for (const x of [-1.4, 1.4]) chhatri(o, x, 3.34, -.5, .82); return o;
  },
  palace() { // river palace: bare bastions below, all the windows on top
    const o = bags(), w = 4.2; o.s.box(w, 3.9, 2.2, 0, 0, -1.1, .95);
    for (const x of [-2, 2]) { o.s.add(cyl(.62, .78, 3.9, 8), 1.02, [x, 0, -.15, 0, .39]); for (const y of [.5, 1.5, 2.5, 3.5]) o.s.add(cyl(.69, .69, .07, 8), 1.14, [x, y, -.15, 0, .39, 0, 1.12 - y * .045, 1, 1.12 - y * .045]); for (const a of [-.4, .4]) o.p.add(new T.ShapeGeometry(cusped(.22, .5, 5), 4), '#0A2145', [x + Math.sin(a) * .63, 2.75, -.15 + Math.cos(a) * .63, 0, a]); o.s.add(cyl(.8, .66, .1, 16), 1.12, [x, 3.86, -.15]); chhatri(o, x, 3.96, -.15, 1.18, 8); }
    o.s.box(2.9, .08, .16, 0, 1.62, 0, 1.1); frameArch(o, 0, 0, .06, .72, 1.45, { lobes: 9, d: .16 });
    for (let i = 0; i < 5; i++) frameArch(o, (i - 2) * .57, 2.62, 0, .34, .78, { lobes: 5 }); jharokha(o, 0, 1.86, 0, .85, .5); chhajja(o, 0, 3.66, 0, 3.1, .3); parapet(o, 0, 3.9, 0, 3, .28); chhatri(o, 0, 3.92, -.9, 1.25, 8); o.murals = [[-.86, 2.12, .03, .92], [.86, 2.12, .03, .92], [-.86, .95, .03, 1], [.86, .95, .03, 1]]; return o;
  },
  house(v = 0) { // lived-in house: painted walls, balcony, tank, washing
    const o = bags(), w = 2.3, h = v ? 3.1 : 2.5, wall = v ? '#F4C6C2' : '#9FD0EE'; o.s.box(w, h, 1.8, 0, 0, -.9, 1); o.p.box(w - .12, .95, .02, 0, .06, 0, wall); o.p.box(w - .12, .12, .03, 0, 1, 0, v ? SINDOOR : BLUE);
    frameArch(o, v ? .4 : -.35, .05, .02, .52, .9, { lobes: 5 }); o.p.box(.2, .7, .02, (v ? .4 : -.35) - .13, .07, .03, v ? '#2F7FD6' : '#D95F43'); o.p.box(.2, .7, .02, (v ? .4 : -.35) + .13, .07, .03, v ? '#2F7FD6' : '#D95F43'); o.murals = [[v ? -.5 : .55, .5, .035, 1]];
    o.s.box(w * .94, .07, .46, 0, 1.3, .2, 1.1); for (let i = 0; i < 13; i++) o.p.box(.022, .3, .022, (i - 6) * .172, 1.37, .4, '#24476F'); o.p.box(w * .92, .03, .04, 0, 1.66, .4, '#24476F'); for (const x of [-.55, .5]) frameArch(o, x, 1.42, 0, .4, .68, { lobes: 5, shutters: true, paint: v ? LIME : '#F2B53C' });
    if (v) for (const x of [-.6, 0, .6]) frameArch(o, x, 2.36, 0, .26, .42, { lobes: 5 }); chhajja(o, 0, h - .06, 0, w + .12, .22); o.s.box(w, .22, .07, 0, h, -.03, 1.02); o.s.box(.07, .22, 1.7, -w / 2 + .03, h, -.9, 1.02); o.s.box(.07, .22, 1.7, w / 2 - .03, h, -.9, 1.02);
    o.p.add(cyl(.26, .28, .42, 16), '#1B2C44', [.62, h + .22, -1]); o.p.add(cyl(.12, .26, .08, 16), '#1B2C44', [.62, h + .64, -1]); for (const x of [.45, .8]) o.p.box(.03, .24, .03, x, h, -1, '#5A6D8C');
    o.p.box(.02, .8, .02, -.75, h, -.8, '#5A6D8C'); for (let i = 0; i < 4; i++) o.p.box(.4 - i * .07, .016, .016, -.75, h + .5 + i * .09, -.8, '#5A6D8C');
    if (!v) { o.p.box(1.5, .012, .012, -.1, h + .62, -.35, '#24476F'); [['#E0567B', -.6], [LIME, -.2], ['#F7F2E6', .2], [MARIGOLD, .52]].forEach(([c, x]) => o.p.box(.3, .5, .012, x, h + .12, -.35, c, [.06, .08, 0])); } return o;
  },
  temple() { // tower, porch with a stepped roof, flag post
    const o = bags(); o.s.box(2.7, .24, 3.2, 0, 0, -.7, .86); o.s.box(2.45, .2, 2.9, 0, .24, -.7, 1.02); o.s.box(1.75, .95, 1.6, 0, .44, -1.35, .97);
    for (let i = 0; i < 4; i++) o.s.box(1.85 + (i % 2) * .08, .06, 1.7 + (i % 2) * .08, 0, .5 + i * .27, -1.35, 1.1 - (i % 2) * .1); shikhara(o, 0, 1.38, -1.35, 3.5);
    for (const x of [-.62, .62]) for (const z of [-.3, .5]) o.s.add(column, 1.1, [x, .44, z, 0, 0, 0, .75, .95, .75]); for (let i = 0; i < 7; i++) o.s.box(1.7 - i * .22, .1, 1.35 - i * .17, 0, 1.4 + i * .1, .1, i % 2 ? .92 : 1.12); o.s.add(amalaka, 1.15, [0, 2.14, .1, 0, 0, 0, .15]); o.p.add(kalash, GOLD, [0, 2.17, .1, 0, 0, 0, .12]);
    frameArch(o, 0, .46, -.53, .6, .82, { lobes: 7, d: .05 }); o.p.add(lathe([[.13, 0], [.05, .16], [.13, .3], [.15, .3], [.03, .34]], 12), GOLD, [0, 1.06, .52]); for (let i = 0; i < 4; i++) o.s.box(1.1, .11, .2, 0, .33 - i * .11, .98 + i * .2, 1.05 - i * .05); return o;
  },
  shrine() { const o = bags(); o.s.box(1.1, .3, 1.1, 0, 0, 0, .9); o.s.box(.8, .62, .8, 0, .3, 0, 1); frameArch(o, 0, .34, .4, .36, .48, { lobes: 5, d: .05 }); o.g.key.fill(0); shikhara(o, 0, .92, 0, 1.7); return o; },
};
const bags = () => ({ s: new Bag(), p: new Bag(), g: new Bag() });

/* ----------------------------------------------------------------- the scene */
export function buildKashi(scene, { mobile, uni }) {
  const stone = stoneMat(), paint = vinyl(WHITE, .62, { vertexColors: true }), dummy = new T.Object3D(), col = new T.Color(), RIVER = 11.2, TOP = 2.05;
  // Lamplight behind windows: each window switches on at its own moment
  const glow = new T.ShaderMaterial({
    uniforms: { uLit: uni.lit, uNight: uni.night, uBg: uni.bg, uFog: uni.fog }, transparent: true, depthWrite: false,
    vertexShader: `attribute float key;varying float k;varying vec2 q;varying float d;void main(){vec4 p=vec4(position,1.);float s=0.;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;s=fract(dot(instanceMatrix[3].xz,vec2(.413,.297)));
      #endif
      k=fract(key*.97+s*1.7);q=position.xy;p=modelViewMatrix*p;d=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying float k,d;varying vec2 q;uniform float uLit,uNight;uniform vec3 uBg;uniform vec2 uFog;void main(){float on=smoothstep(k-.02,k+.05,uLit);vec3 c=mix(vec3(1.,.5,.13),vec3(1.,.8,.36),fract(k*7.));
      c*=.8+.3*fract(k*13.);vec2 j=abs(fract(vec2(q.x+q.y,q.x-q.y)*8.)-.5);float jali=smoothstep(.36,.46,max(j.x,j.y));c*=1.-.45*jali*(1.-smoothstep(16.,26.,d));float f=smoothstep(uFog.x,uFog.y,d);gl_FragColor=vec4(mix(c,uBg,f),on*mix(.32,1.,uNight));\n#include <colorspace_fragment>\n}`,
  });
  const muralTex = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#FFF6E2'; g.fillRect(0, 0, w, h); g.strokeStyle = SINDOOR; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = BLUE; for (let i = 0; i < 17; i++) { g.beginPath(); g.arc(20 + i * 13.5, 20, 4, 0, 7); g.arc(20 + i * 13.5, h - 20, 4, 0, 7); g.fill(); }
    drawElephant(g, 108, 104, 1.12, false, '#2A5FAE', MARIGOLD); g.fillStyle = MARIGOLD; g.beginPath(); g.ellipse(208, 132, 18, 21, 0, 0, 7); g.fill(); g.fillStyle = SINDOOR; g.fillRect(196, 104, 24, 8); g.fillStyle = '#4C9A54'; for (const a of [-.7, 0, .7]) { g.save(); g.translate(208, 104); g.rotate(a); g.beginPath(); g.ellipse(0, -18, 6, 18, 0, 0, 7); g.fill(); g.restore(); }
  });
  // Second wall painting: a pair of fish under a lotus, the sign of plenty
  const fishTex = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#FBE3B8'; g.fillRect(0, 0, w, h); g.strokeStyle = BLUE; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = SINDOOR; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(20 + i * 18, 14); g.lineTo(29 + i * 18, 26); g.lineTo(38 + i * 18, 14); g.fill(); }
    for (const k of [-1, 1]) { g.save(); g.translate(w / 2, 128); g.scale(k, 1); g.rotate(-.35); g.fillStyle = '#1F8F86'; g.beginPath(); g.ellipse(52, 12, 44, 19, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(88, 12); g.lineTo(116, -8); g.lineTo(110, 12); g.lineTo(116, 32); g.fill(); g.strokeStyle = '#FBE3B8'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(42 + i * 12, 12, 13, -1, 1); g.stroke(); } g.fillStyle = WHITE; g.beginPath(); g.arc(22, 7, 6, 0, 7); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.arc(21, 7, 3, 0, 7); g.fill(); g.restore(); }
    for (const [a, c] of [[-1.1, '#E0708A'], [1.1, '#E0708A'], [-.55, '#F09AAE'], [.55, '#F09AAE'], [0, '#F7BCC8']]) { g.save(); g.translate(w / 2, 96); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, -28, 13, 30, 0, 0, 7); g.fill(); g.restore(); }
  });
  const murals = [], place = (kind, list, arg) => {
    const o = kinds[kind](arg), mats = [stone, paint, glow];
    [o.s, o.p, o.g].forEach((b, n) => { if (!b.pos.length) return; const m = new T.InstancedMesh(b.build(), mats[n], list.length); list.forEach(([a, r, s, y = TOP, turn = 0], i) => { dummy.position.set(Math.sin(a) * r, y, Math.cos(a) * r); dummy.rotation.set(0, a + Math.PI + turn, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (n === 0) m.setColorAt(i, col.setHSL(lerp(.02, .12, rnd()), .22 * rnd(), .9 + rnd() * .1)); if (n === 1 && o.murals) for (const q of o.murals) murals.push([dummy.matrix.clone(), q]); }); m.frustumCulled = false; if (n < 2) m.receiveShadow = true; scene.add(m); });
  };
  // Front row on top of the steps, then two rows behind that thin into haze
  place('haveli', [[2.12, 16.2, 1.02], [2.93, 16.4, .95], [3.62, 16, 1.06], [4.42, 16.4, 1], [1.35, 16.8, 1], [5.1, 17, 1]]);
  place('palace', [[2.55, 17.1, 1.02], [3.97, 17, 1.05], [1.7, 17.4, 1], [4.75, 17.6, .98]]);
  place('house', [[2.33, 16.3, 1], [3.18, 16.2, 1.02], [3.8, 16.4, .94], [1.52, 16.7, 1], [4.6, 16.6, 1], [1.14, 17.2, 1.1], [5.32, 17.4, 1.1]], 0);
  place('house', [[2.75, 16.5, 1], [3.4, 16.6, 1], [4.2, 16.2, 1.03], [1.92, 16.6, 1], [4.94, 16.8, 1.05]], 1);
  place('temple', [[3.29, 18.7, 1.32], [2.42, 19.6, 1.35], [4.1, 19.8, 1.5], [1.6, 19.8, 1.3], [4.85, 20, 1.3]]);
  place('shrine', [[2.2, 12.9, .82, .95], [3.55, 12.4, .86, .7], [4.35, 13, .8, .95], [2.86, 13.4, .74, 1.2]]);
  if (!mobile) { place('palace', [[2.2, 23, 1.35], [2.95, 23.5, 1.3], [3.6, 23.4, 1.35], [4.4, 23.6, 1.3], [1.45, 23, 1.3], [5, 23.4, 1.3]]); place('haveli', [[2.6, 24, 1.5], [3.3, 25, 1.5], [4, 24.5, 1.55], [1.85, 24, 1.5], [4.7, 24, 1.5]]); }
  [muralTex, fishTex].forEach((map, k) => {
    const list = murals.filter((_, i) => (i + (i >> 1)) % 2 === k), m = new T.InstancedMesh(new T.PlaneGeometry(.72, .56), new T.MeshStandardMaterial({ map, roughness: .8 }), list.length);
    list.forEach(([at, [x, y, z, s]], i) => m.setMatrixAt(i, at.clone().multiply(new T.Matrix4().makeTranslation(x, y, z)).scale(new T.Vector3(s, s, 1)))); m.frustumCulled = false; scene.add(m);
  });

  /* Steps down to the river, worn and uneven, with platforms jutting out */
  const steps = 10, prof = []; for (let i = 0; i < steps; i++) prof.push([RIVER + i * .44, -.6 + i * .265], [RIVER + i * .44, -.6 + (i + 1) * .265]); prof.push([40, TOP]);
  const ghatBag = new Bag(); ghatBag.add(flatten(lathe(prof, mobile ? 90 : 150, .86, 6.283 - 1.72)), 1);
  const fixPos = ghatBag.nor; if (fixPos[1] < -.5) for (let i = 0; i < fixPos.length; i++) fixPos[i] *= -1;
  const stepMat = stoneMat(0, { side: T.DoubleSide }), ghat = new T.Mesh(ghatBag.build(), stepMat); ghat.receiveShadow = true; scene.add(ghat);
  const plat = { s: new Bag(), p: new Bag() }, umb = [], lamps = [];
  for (const [a, r, s] of [[1.75, 12.1, 1], [2.38, 12.4, 1.15], [2.68, 12, .95], [3.1, 12.2, 1.1], [3.8, 12.1, 1.15], [4.12, 12.4, 1], [4.62, 12.2, 1.1]]) {
    const x = Math.sin(a) * r, z = Math.cos(a) * r; plat.s.add(cyl(.95, 1.02, 1.35, 8), 1.05, [x, -.7, z, 0, a + .39, 0, s, 1, s]); plat.s.add(cyl(1.02, .96, .08, 8), 1.16, [x, .65, z, 0, a + .39, 0, s, 1, s]); umb.push([x, .72, z, a, 1]); for (let i = 0; i < 14; i++) { const b = i / 14 * 6.283; lamps.push([x + Math.sin(b) * .86 * s, .78, z + Math.cos(b) * .86 * s]); }
  }
  for (let i = 0; i < 11; i++) { const a = lerp(1.5, 4.8, (i + rnd() * .6) / 11), n = 2 + Math.floor(rnd() * 6), r = RIVER + n * .44 + .25; umb.push([Math.sin(a) * r, -.6 + (n + 1) * .265, Math.cos(a) * r, a, .8 + rnd() * .3]); }
  // Palm-leaf umbrellas
  const leaf = lathe([[0, .3], [.2, .27], [.45, .18], [.72, .05], [.98, -.1], [1, -.13], [.96, -.12], [.5, .1], [0, .22]], 26), leafTex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#E9D7A6'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(120,84,30,${.12 + rnd() * .22})`; g.fillRect(x, 0, 1.6, h); } g.fillStyle = SINDOOR; g.fillRect(0, 40, w, 6); g.fillStyle = BLUE; g.fillRect(0, 62, w, 9); g.fillStyle = LIME; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 58); g.lineTo(x + 16, 46); g.lineTo(x + 32, 58); g.fill(); } });
  const um = new T.InstancedMesh(leaf, new T.MeshStandardMaterial({ map: leafTex, roughness: .9, side: T.DoubleSide }), umb.length), poles = new Bag();
  umb.forEach(([x, y, z, a, s], i) => { dummy.position.set(x, y + 1.2 * s, z); dummy.rotation.set(Math.cos(a) * -.16, rnd() * 6, Math.sin(a) * .16); dummy.scale.setScalar(s * .92); dummy.updateMatrix(); um.setMatrixAt(i, dummy.matrix); poles.add(cyl(.025, .03, 1.5, 6), '#8A6236', [x, y, z, 0, 0, 0, 1, s, 1]); poles.box(.8 * s, .1, .6 * s, x, y, z, '#A87B45', [0, a, 0]); poles.box(.74 * s, .03, .54 * s, x, y + .1, z, i % 2 ? '#E0567B' : '#F3E8CF', [0, a, 0]); });
  um.frustumCulled = false; scene.add(um);
  // Akash-deep: lamps in little baskets on bamboo, raised for Kartik
  const high = []; for (const [a, r, h] of [[2.28, 13.2, 4.6], [2.5, 13.6, 5.2], [3.02, 13.3, 4.9], [3.72, 13.4, 5.1], [3.95, 13.1, 4.5], [4.3, 13.6, 5.3], [1.85, 13.4, 5]]) { const x = Math.sin(a) * r, z = Math.cos(a) * r; poles.add(cyl(.02, .035, h, 6), '#B08A4E', [x, .4, z, .04, 0, .05]); high.push([x - .05 * h, h + .28, z + .04 * h]); poles.add(lathe([[.1, 0], [.17, .1], [.15, .24], [.03, .34]], 8), '#C89A55', [x - .05 * h, h + .16, z + .04 * h]); }
  // Laundry of saris drying along the steps
  [[2.02, '#E0567B', GOLD], [2.62, '#8E2B5E', GOLD], [3.45, '#F7F2E6', SINDOOR], [4.02, '#2F7FD6', LIME], [4.52, MARIGOLD, '#7B2A5B']].forEach(([a, c, b], i) => { const n = 3 + i % 3; for (let k = 0; k < 3; k++) { const r = RIVER + (n + k) * .44, y = -.6 + (n + k + 1) * .265 + .008; plat.p.box(.62, .012, .44, Math.sin(a) * (r + .22), y, Math.cos(a) * (r + .22), c, [0, a, 0]); plat.p.box(.62, .265, .012, Math.sin(a) * (r - .006), y - .265, Math.cos(a) * (r - .006), c, [0, a, 0]); for (const e of [-.28, .28]) plat.p.box(.05, .014, .44, Math.sin(a) * (r + .22) + Math.cos(a) * e, y + .002, Math.cos(a) * (r + .22) - Math.sin(a) * e, b, [0, a, 0]); } });
  // A peepal and two neem trees
  const leafMat = vinyl(WHITE, .85, { vertexColors: true }), trees = new Bag();
  for (const [a, r, y, s] of [[2.64, 14.9, TOP - .3, 1], [3.5, 15, TOP - .3, .82], [4.3, 15, TOP - .3, .95], [1.62, 15, TOP - .3, 1]]) {
    const x = Math.sin(a) * r, z = Math.cos(a) * r; plat.s.add(cyl(.62, .68, .4, 8), 1.05, [x, y, z]); poles.add(cyl(.1, .2, 1.7 * s, 9), '#6B4A2E', [x, y + .3, z, .05, 0, .08]); for (const k of [-1, 1]) poles.add(cyl(.05, .09, .9 * s, 7), '#6B4A2E', [x - .1, y + 1.5 * s, z, 0, 0, k * .7]);
    for (let i = 0; i < (mobile ? 90 : 210); i++) { const u = rnd() * 6.283, v = Math.acos(2 * rnd() - 1), R = .72 + rnd() * .35; trees.add(new T.IcosahedronGeometry(.17, 0), ['#1F6B4A', '#2E8757', '#4BA45F', '#7FBF4D'][Math.floor(rnd() * 4)], [x - .1 + Math.sin(v) * Math.cos(u) * R * 1.15 * s, y + 2.25 * s + Math.cos(v) * R * .78 * s, z + Math.sin(v) * Math.sin(u) * R * s, u, v, 0, s, s * .55, s]); }
  }
  scene.add(new T.Mesh(trees.build(), leafMat), new T.Mesh(poles.build(), paint)); const pm = new T.Mesh(plat.s.build(), stone); scene.add(pm, new T.Mesh(plat.p.build(), paint));

  /* River -------------------------------------------------------------------- */
  const water = new T.Mesh(new T.RingGeometry(7.6, 60, 120, 1), new T.ShaderMaterial({
    uniforms: { t: uni.t, uBg: uni.bg, uFog: uni.fog, uLit: uni.lit, uNight: uni.night },
    vertexShader: 'varying vec3 w;varying float d;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;p=viewMatrix*p;d=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 w;varying float d;uniform float t,uLit,uNight;uniform vec3 uBg;uniform vec2 uFog;${NOISE}
      void main(){float a=atan(w.x,w.z),r=length(w.xz);vec2 q=vec2(a*11.,r*3.4);
      float n=n3(vec3(q.x*1.2,q.y-t*.35,t*.25))+.55*n3(vec3(q.x*3.1,q.y*2.6+t*.4,t*.4));
      vec3 deep=mix(uBg*vec3(.62,.72,.8),uBg*vec3(.4,.52,.68),uNight),lite=mix(uBg*.8+vec3(.08,.13,.16),uBg*1.35+vec3(.02,.05,.09),uNight);deep=mix(mix(deep,vec3(.1,.36,.5),.55),deep,uNight);lite=mix(mix(lite,vec3(.34,.66,.78),.5),lite,uNight);
      vec3 c=mix(deep,lite,smoothstep(.45,1.15,n));
      float col=n3(vec3(floor(a*46.)*3.7,1.,2.)),near=smoothstep(8.2,11.2,r);
      float streak=smoothstep(.5,.95,col+.16*sin(r*9.+t*2.+col*40.))*near*(1.-smoothstep(.42,.5,abs(fract(a*46.)-.5)));
      c+=vec3(1.,.55,.16)*streak*uLit*uNight*.85; c+=vec3(1.)*smoothstep(1.24,1.36,n)*mix(.5,.25,uNight);
      c=mix(c,uBg,smoothstep(uFog.x,uFog.y,d)*.7);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
  water.rotation.x = -Math.PI / 2; water.position.y = -.46; scene.add(water);

  /* Boats: painted planks, eyes on the prow, a canopy on some */
  const hull = (() => { const pos = [], uv = [], L = 14, H = 6, at = (i, j) => { const u = i / L * 2 - 1, v = j / H * 2 - 1, wd = .4 * Math.pow(1 - u * u * .98, .62), y = .34 * Math.pow(Math.abs(v), 1.7) + .3 * Math.pow(Math.abs(u), 3.2); return [u * 1.55 * (1 + .06 * Math.abs(v)), y, v * wd * (.72 + .28 * Math.abs(v))]; }; for (let i = 0; i < L; i++) for (let j = 0; j < H; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]; q.forEach(p => pos.push(...p)); [[i, j], [i, j + 1], [i + 1, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].forEach(([a, b]) => uv.push(a / L, Math.abs(b / H * 2 - 1))); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; })();
  const boatTex = (a, b, c) => canvasTex(512, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(0,20,50,.24)'; g.fillRect(0, i * 18, w, 2); } g.fillStyle = b; g.fillRect(0, 0, w, 22); g.fillStyle = c; g.fillRect(0, 26, w, 7); for (let x = 60; x < w - 40; x += 40) drawFlower(g, x, 56, 12, 8, c, b); for (const x of [30, w - 30]) { g.fillStyle = WHITE; g.beginPath(); g.ellipse(x, 50, 15, 9, 0, 0, 7); g.fill(); g.fillStyle = NAVY; g.beginPath(); g.arc(x, 50, 6, 0, 7); g.fill(); } });
  const boats = [[2.18, 10, '#2F7FD6', LIME, WHITE, 1], [2.78, 9.7, '#F7F2E6', SINDOOR, BLUE, 0], [3.36, 10.2, '#1F8F86', MARIGOLD, WHITE, 1], [3.98, 9.9, '#E0567B', WHITE, GOLD, 0], [4.55, 9.8, LIME, BLUE, WHITE, 1], [1.7, 10, '#F2B53C', BLUE, WHITE, 0]].map(([a, r, c1, c2, c3, roof], i) => {
    const g = new T.Group(), h = new T.Mesh(hull, new T.MeshStandardMaterial({ map: boatTex(c1, c2, c3), roughness: .45, side: T.DoubleSide })); g.add(h); const b = new Bag();
    for (const x of [-.8, -.2, .4, .95]) b.box(.16, .03, .66 - Math.abs(x) * .22, x, .25, 0, '#B98A52'); b.add(cyl(.02, .02, 1.7, 6), '#B98A52', [-.3, .34, .3, 1.15, .3, 0]);
    if (roof) { for (const x of [-.5, .5]) for (const z of [-.26, .26]) b.add(cyl(.016, .016, .72, 6), '#8A6236', [x, .3, z]); for (let k = 0; k < 7; k++) { const q = (k - 3) / 3; b.box(1.24, .02, .115, 0, 1.04 - q * q * .13, q * .3, k % 2 ? WHITE : c2, [q * .42, 0, 0]); } }
    b.add(lathe([[0, 0], [.13, .01], [.14, .05], [.1, .3], [.06, .4], [0, .41]], 12), WHITE, [1.05, .27, 0]); b.add(new T.SphereGeometry(.09, 12, 10), '#8A5637', [1.05, .75, 0]); b.add(new T.TorusGeometry(.075, .035, 6, 12), SINDOOR, [1.05, .81, 0, 1.57]);
    g.add(new T.Mesh(b.build(), paint)); g.position.set(Math.sin(a) * r, -.5, Math.cos(a) * r); g.rotation.y = a + (i % 2 ? .25 : -.2) + (i % 3) * .1; scene.add(g); lamps.push([Math.sin(a) * r, .12, Math.cos(a) * r]); return { g, i };
  });

  /* Diyas: rows of clay lamps on every step, lit one by one ---------------------- */
  for (let i = 0; i < steps; i++) { if (i % 2 && mobile) continue; const r = RIVER + i * .44 + .09, n = mobile ? 90 : 190; for (let k = 0; k < n; k++) { const a = lerp(1.05, 5.23, (k + (i % 2) * .5) / n); if (rnd() > .84) continue; lamps.push([Math.sin(a) * r, -.6 + (i + 1) * .265 + .07, Math.cos(a) * r]); } }
  for (let i = 0; i < (mobile ? 50 : 120); i++) { const a = lerp(1.3, 5, rnd()), r = 8.6 + rnd() * 2.3; lamps.push([Math.sin(a) * r, -.4, Math.cos(a) * r]); }
  for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283; lamps.push([Math.sin(a) * 1.98, .2, Math.cos(a) * 1.98]); }
  high.forEach(p => lamps.push(p, p));
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(lamps.flat(), 3)); pg.setAttribute('key', new T.Float32BufferAttribute(lamps.map(() => rnd()), 1));
  const flames = new T.Points(pg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: uni.t, uLit: uni.lit, uNight: uni.night, px: uni.px },
    vertexShader: `attribute float key;varying float o;uniform float t,uLit,px;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float on=smoothstep(key-.03,key+.05,uLit*1.1);
      float fl=.82+.18*sin(t*(7.+key*6.)+key*90.);o=on*fl;gl_Position=projectionMatrix*p;gl_PointSize=px*.46*(.7+key*.6)*fl/-p.z;}`,
    fragmentShader: `varying float o;uniform float uNight;void main(){vec2 q=gl_PointCoord-.5;q.y*=.82;float r=length(q);float core=smoothstep(.13,.03,length(vec2(q.x*1.5,q.y+.03))),halo=pow(max(0.,1.-r*2.),2.4);
      vec3 c=vec3(1.,.93,.62)*core+vec3(1.,.42,.07)*halo*.75;gl_FragColor=vec4(c,(core+halo*.7)*o*uNight);\n#include <colorspace_fragment>\n}` }));
  flames.frustumCulled = false; scene.add(flames);
  // The clay cups themselves
  const cups = new T.InstancedMesh(lathe([[.03, 0], [.06, .035], [.045, .036], [0, .018]], 7), vinyl('#B4623A', .8), lamps.length); lamps.forEach(([x, y, z], i) => { dummy.position.set(x, y - .065, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1.1); dummy.updateMatrix(); cups.setMatrixAt(i, dummy.matrix); }); cups.frustumCulled = false; scene.add(cups);

  /* Sky: soft gradient, stars, the full moon of Kartik; kites by day ------------- */
  const sky = new T.Mesh(new T.SphereGeometry(100, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { uBg: uni.bg, uNight: uni.night, t: uni.t },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 uBg;uniform float uNight,t;${NOISE}
      void main(){float h=max(d.y,0.);vec3 c=mix(mix(uBg,vec3(1.),.3),uBg,smoothstep(0.,.34,h));vec3 n=mix(uBg*1.25+vec3(.05,.07,.08),uBg*.72,smoothstep(0.,.42,h));
      c=mix(c,n,uNight);float cl=smoothstep(.5,.8,n3(vec3(d.x*5.,d.y*16.,d.z*5.)+vec3(t*.012,0.,0.))*.65+n3(vec3(d.x*13.,d.y*38.,d.z*13.))*.35);c+=cl*mix(.13,.035,uNight)*smoothstep(.02,.12,h);
      vec3 g=floor(d*150.);float s=step(.9975,h3(g))*smoothstep(.09,.25,h)*smoothstep(.3,.05,length(fract(d*150.)-.5));c+=s*uNight*(.35+.4*sin(t*2.+h3(g+3.)*60.));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
  sky.renderOrder = -10; scene.add(sky);
  const moonMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNight: uni.night },
    vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;uniform float uNight;${NOISE}\nvoid main(){float r=length(q)*2.4;float disc=smoothstep(1.,.975,r);float m=n3(vec3(q*5.,1.))*.6+n3(vec3(q*12.,4.))*.4;vec3 c=mix(vec3(1.,.97,.84),vec3(.8,.84,.82),smoothstep(.42,.7,m)*.7);c*=.86+.14*sqrt(max(0.,1.-r*r));
      float halo=pow(max(0.,1.-length(q)),2.6)*.5;gl_FragColor=vec4(mix(vec3(.8,.92,1.),c,disc),max(disc,halo)*uNight);\n#include <colorspace_fragment>\n}` });
  const moon = new T.Mesh(new T.PlaneGeometry(13, 13), moonMat); moon.renderOrder = -9; scene.add(moon);
  const kiteShape = new T.Shape([new T.Vector2(0, .62), new T.Vector2(.5, 0), new T.Vector2(0, -.55), new T.Vector2(-.5, 0)]);
  const kites = [[-7, 9.4, -16, LIME, BLUE], [1.5, 10.6, -19, SINDOOR, WHITE], [6.4, 9.6, -15, '#2F7FD6', LIME], [11, 11, -20, MARIGOLD, NAVY], [-2.6, 11.8, -21, WHITE, SINDOOR]].map(([x, y, z, a, b], i) => {
    const g = new T.Group(), t = canvasTex(128, 128, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(0, h / 2, w, h / 2); c.beginPath(); c.arc(w / 2, h * .42, 18, 0, 7); c.fill(); }), geo = new T.ShapeGeometry(kiteShape), p = geo.attributes.position, u = geo.attributes.uv; for (let k = 0; k < p.count; k++) u.setXY(k, p.getX(k) + .5, (p.getY(k) + .55) / 1.17);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, transparent: true })); g.add(m); const line = new T.Line(new T.BufferGeometry().setFromPoints(new T.QuadraticBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3(x > 0 ? -1.4 : 1.4, -5.5, 1), new T.Vector3(x > 0 ? -3.4 : 3.4, -y + 3.5, 2)).getPoints(24)), new T.LineBasicMaterial({ color: WHITE, transparent: true, opacity: .55 })); g.add(line); g.position.set(x, y, z); g.scale.setScalar(1.25); scene.add(g); return { g, m, line, x, y, i };
  });
  // Pigeons circling the towers
  const BN = mobile ? 14 : 30, wing = new T.BufferGeometry(); wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, .1, .34, 0, -.02, 0, 0, -.1, 0, 0, .1, 0, 0, -.1, -.34, 0, -.02], 3));
  const birds = new T.InstancedMesh(wing, new T.MeshBasicMaterial({ color: WHITE, side: T.DoubleSide }), BN), bd = Array.from({ length: BN }, () => [rnd() * .9, 5.5 + rnd() * 1.6, rnd() * 6, rnd() * 1.6]); birds.frustumCulled = false; scene.add(birds);

  return {
    stone, steps: stepMat,
    update(t, night, moonAt) {
      for (const { g, i } of boats) { g.position.y = -.5 + Math.sin(t * .9 + i * 1.7) * .035; g.rotation.x = Math.sin(t * .8 + i) * .035; g.rotation.z = Math.sin(t * .6 + i * 2) * .02; }
      moon.visible = night > .02; moon.position.set(moonAt[0], moonAt[1], -38); moon.scale.setScalar(moonAt[2]);
      for (const k of kites) { const o = 1 - night; k.g.visible = o > .02; k.m.material.opacity = o; k.line.material.opacity = o * .5; k.g.position.set(k.x + Math.sin(t * .4 + k.i * 2) * .7, k.y + Math.sin(t * .7 + k.i) * .35, k.g.position.z); k.g.rotation.z = Math.sin(t * .9 + k.i) * .22 + .15; }
      bd.forEach(([a, y, p, o], i) => { const q = a - t * .13, r = 5.5 + o; dummy.position.set(3 + Math.sin(q) * r, y + 2 + Math.sin(t + p) * .25, -17 + Math.cos(q) * r * .6); dummy.rotation.set(0, q + (Math.PI / 2) * 3, 0); const f = Math.sin(t * 9 + p); dummy.scale.set(.75 * (.55 + .45 * Math.abs(f)), 1, .9); dummy.rotation.z = .15; dummy.updateMatrix(); birds.setMatrixAt(i, dummy.matrix); }); birds.instanceMatrix.needsUpdate = true;
    },
  };
}
export const stairTop = 2.05;
