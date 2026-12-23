// Workshop tools for the 3D world: a geometry bag, Indian ornament shapes and hand-made textures.
import * as T from './vendor/three.module.min.js';

export const BLUE = '#0251B0', NAVY = '#012A5E', LIME = '#D1FF42', SKY = '#B0E0E6', WHITE = '#FFFFFF', GOLD = '#F2B53C', MARIGOLD = '#F79A1C', SINDOOR = '#C8324A';
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const V2 = (x, y) => new T.Vector2(x, y);

// Repeatable random numbers, so the city looks the same on every visit.
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* A bag collects many small pieces and sews them into one geometry with colours. */
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
export class Bag {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.key = []; }
  add(geo, color = 1, [x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] = [], base = null, key = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); if (base) M.premultiply(base);
    const nm = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3();
    typeof color === 'number' ? C.setRGB(color, color, color) : C.set(color);
    const flip = M.determinant() < 0;
    for (let f = 0; f < p.count; f += 3) for (const o of flip ? [0, 2, 1] : [0, 1, 2]) {
      const i = f + o;
      v.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z);
      this.col.push(C.r, C.g, C.b); this.uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); this.key.push(key);
    }
    return this;
  }
  box(w, h, d, x, y, z, c, r = [0, 0, 0], base) { return this.add(BOX, c, [x, y, z, ...r, w, h, d], base); } // y is the bottom
  build() {
    const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('key', f(this.key, 1));
    return g;
  }
}
const BOX = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
export const cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0);
export const lathe = (pts, n = 20, ...r) => new T.LatheGeometry(pts.map(p => V2(...p)), n, ...r);
export const flatten = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };

/* ------------------------------------------------------------ ornament shapes */
// Many-lobed Mughal arch, standing on y = 0
export function cusped(w, h, lobes = 7, spring = .5) {
  const pts = [V2(-w / 2, 0)], y0 = h * spring, R = h - y0;
  for (let i = 0; i <= lobes * 6; i++) {
    const a = Math.PI * (1 - i / (lobes * 6)), k = 1 - .15 * (1 - Math.abs(Math.sin(a * lobes))), tip = 1 + .16 * Math.pow(Math.sin(a), 14);
    pts.push(V2(Math.cos(a) * w / 2 * k, y0 + Math.sin(a) * R * .87 * k * tip));
  }
  pts.push(V2(w / 2, 0)); return new T.Shape(pts);
}
export const extrude = (shape, d, bevel = 0, curveSegments = 6) => new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments });
export const petal = (w, h) => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-w * .75, h * .2, -w * .5, h * .72, 0, h); s.bezierCurveTo(w * .5, h * .72, w * .75, h * .2, 0, 0); return s; };
// Buta: the curled mango-flower of Banarasi brocade
export function drawButa(g, x, y, s, rot, a, b) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineJoin = 'round';
  const body = k => { g.beginPath(); g.moveTo(0, 34 * k); g.bezierCurveTo(-34 * k, 26 * k, -28 * k, -14 * k, 0, -26 * k); g.bezierCurveTo(12 * k, -33 * k, 24 * k, -30 * k, 22 * k, -18 * k); g.bezierCurveTo(12 * k, -24 * k, 8 * k, -12 * k, 18 * k, -2 * k); g.bezierCurveTo(30 * k, 12 * k, 20 * k, 30 * k, 0, 34 * k); };
  g.fillStyle = a; body(1); g.fill(); g.fillStyle = b; body(.66); g.fill(); g.fillStyle = a; body(.36); g.fill();
  g.strokeStyle = a; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 34); g.quadraticCurveTo(-4, 46, -16, 50); g.moveTo(0, 34); g.quadraticCurveTo(4, 46, 16, 50); g.stroke();
  for (const [px, py] of [[-18, 50], [18, 50], [0, 46]]) { g.beginPath(); g.arc(px, py, 4, 0, 7); g.fill(); }
  g.restore();
}
export function drawFlower(g, x, y, r, n, a, b) {
  g.fillStyle = a; for (let i = 0; i < n; i++) { const t = i / n * 6.283; g.beginPath(); g.ellipse(x + Math.cos(t) * r * .58, y + Math.sin(t) * r * .58, r * .44, r * .24, t, 0, 7); g.fill(); }
  g.fillStyle = b; g.beginPath(); g.arc(x, y, r * .27, 0, 7); g.fill();
}
// Elephant and fish, as painted beside Banaras doorways for good luck
export function drawElephant(g, x, y, s, flip, body, trim) {
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s); g.fillStyle = body;
  g.beginPath(); g.moveTo(-40, 40); g.lineTo(-40, 0); g.bezierCurveTo(-42, -34, 8, -40, 22, -24); g.bezierCurveTo(30, -44, 62, -38, 60, -12); g.bezierCurveTo(66, 2, 60, 20, 68, 26); g.bezierCurveTo(74, 30, 78, 24, 76, 18); g.lineTo(84, 18); g.bezierCurveTo(86, 38, 64, 42, 58, 30); g.bezierCurveTo(52, 20, 52, 10, 46, 6); g.lineTo(34, 10); g.lineTo(34, 40); g.lineTo(18, 40); g.lineTo(18, 16); g.lineTo(-20, 16); g.lineTo(-20, 40); g.closePath(); g.fill();
  g.fillStyle = trim; g.beginPath(); g.moveTo(-26, -27); g.lineTo(6, -30); g.lineTo(8, 6); g.lineTo(-28, 6); g.closePath(); g.fill();
  g.fillStyle = body; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-21 + i * 8, -2, 2.4, 0, 7); g.fill(); } drawFlower(g, -10, -14, 9, 8, body, body);
  g.strokeStyle = trim; g.lineWidth = 3; g.beginPath(); g.arc(30, -10, 13, -1.2, 2.2); g.stroke(); g.fillStyle = trim; g.beginPath(); g.arc(50, -18, 3, 0, 7); g.fill();
  g.beginPath(); g.moveTo(54, 6); g.quadraticCurveTo(66, 8, 70, 0); g.lineTo(58, -2); g.fill(); g.restore();
}

/* ------------------------------------------------------------------- textures */
export function canvasTex(w, h, draw, { color = true, repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
// Woven cotton, for the coat and the dupatta
export const weave = (rx, ry) => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = ((x + y) % 4 < 2 ? 150 : 104) + rnd() * 34; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 4, y * 4, 3.4, 3.4); }
}, { color: false, repeat: [rx, ry] });
// Combed hair
export const strands = (rx, ry) => canvasTex(256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 60 + rnd() * 170; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } }, { color: false, repeat: [rx, ry] });

/* ------------------------------------------------------------------ materials */
export const NOISE = `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export const vinyl = (color, rough = .42, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };

/* Chunar sandstone: block joints, grain, rain streaks and grime near the ground.
   The colour of the scene tints it; `mode` 1 is smooth plaster, without joints. */
export const quality = { lite: false }; // phones skip the finest grain
export function stoneMat(mode = 0, extra = {}) {
  const m = new T.MeshStandardMaterial({ color: WHITE, roughness: .88, vertexColors: true, ...extra });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vNl;varying float vS;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vL=position;vNl=normal;vS=0.;
      #ifdef USE_INSTANCING
      vS=fract(dot(instanceMatrix[3].xz,vec2(.37,.71)));vL*=length(instanceMatrix[0].xyz);
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL,vNl;varying float vS;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vL+vS*31.; float far=smoothstep(34.,12.,length(vViewPosition));
        float grain=${quality.lite ? 'n3(q*19.)' : 'n3(q*17.)*.55+n3(q*41.)*.45'}, big=n3(q*1.3), blotch=${quality.lite ? '.5' : 'n3(q*4.1)'};
        float side=1.-smoothstep(.5,.8,abs(normalize(vNl).y));
        float streak=n3(vec3(q.x*7.+q.z*7.,q.y*.55,3.))*side;
        float shade=.8+.16*grain*far+.15*big+.09*blotch; shade*=1.-.24*smoothstep(.52,.95,streak);
        ${mode ? '' : `vec2 b=vec2(abs(vNl.x)>abs(vNl.z)?vL.z:vL.x,vL.y)/vec2(.52,.235); float row=floor(b.y); b.x+=mod(row,2.)*.5;
        vec2 e=abs(fract(b)-.5); float joint=max(smoothstep(.455,.49,e.x),smoothstep(.43,.48,e.y))*side*far; shade*=1.-.3*joint; shade*=.94+.12*h3(vec3(floor(b.x),row,vS*9.));`}
        diffuseColor.rgb*=shade; diffuseColor.rgb*=mix(vec3(1.05,1.,.93),vec3(.95,1.,1.05),big);
      }`);
  };
  return m;
}

/* Skin, hair: cut away by a noisy line that climbs from the feet to the top of the
   head as "visibility" goes up. The cutting edge glows lime. */
export function bodyMat(color, vis, rough = .5, extra = {}, mottled = 0) {
  const m = vinyl(color, rough, extra);
  m.onBeforeCompile = sh => {
    sh.uniforms.uVis = vis;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uVis;${NOISE}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float edge=pow(uVis,.7)*3.3+.25-(vW.y+(n3(vW*9.)-.5)*.75);
      if(edge<0.&&uVis<.995) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${mottled ? 'diffuseColor.rgb*=.95+.1*n3(vW*26.);' : ''}`)
      .replace('#include <opaque_fragment>', `${mottled ? 'float rimS=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);outgoingLight+=vec3(.42,.13,.06)*rimS*.55;' : ''}
      outgoingLight=mix(vec3(.64,1.,.055),outgoingLight,smoothstep(0.,.1,edge)*step(uVis,.995)+step(.995,uVis));
      #include <opaque_fragment>`);
  };
  return m;
}
export const ghostMat = vis => new T.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uVis: vis },
  vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec3 n,v;uniform float uVis;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.4);gl_FragColor=vec4(1.,1.,1.,(f*.7+.03)*(1.-uVis));}',
});
