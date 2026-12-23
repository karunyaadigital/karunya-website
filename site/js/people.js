// The crowd: lathe-turned, lacquered wooden toys, the way Varanasi's toy makers turn and paint them.
import * as T from './vendor/three.module.min.js';
import { BLUE, NAVY, LIME, SKY, WHITE, GOLD, MARIGOLD, SINDOOR, lerp, smooth, rnd, lathe, drawButa, drawFlower, canvasTex, vinyl, NOISE } from './kit.js';

// Lacquer: ground colour per toy, painted ornament on top, wood grain and turning marks beneath
function lacquer(map, wood = 1) {
  const m = new T.MeshPhysicalMaterial({ color: WHITE, roughness: .38, clearcoat: .7, clearcoatRoughness: .18 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uPat = { value: map };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=uv;vL=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vP;varying vec3 vL;uniform sampler2D uPat;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec4 p=texture2D(uPat,vP); diffuseColor.rgb=mix(diffuseColor.rgb,p.rgb,p.a);
        float turn=.5+.5*sin(vL.y*260.), grain=n3(vec3(vL.x*60.,vL.y*9.,vL.z*60.));
        diffuseColor.rgb*=1.-${wood ? '.07' : '.02'}*turn-.13*(grain-.3); diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.2,vL.y+${wood ? '0.' : '.3'})); }`);
  };
  return m;
}
const bands = (g, w, h, y, a, b) => { g.fillStyle = a; g.fillRect(0, y, w, 20); g.fillStyle = b; g.fillRect(0, y + 24, w, 6); g.fillRect(0, y - 9, w, 5); };
const sariTex = () => canvasTex(512, 512, (g, w, h) => { // v runs from hem (bottom) to neck
  g.fillStyle = 'rgba(255,246,214,.95)'; for (let y = 0; y < 3; y++) for (let x = 0; x < 8; x++) drawButa(g, x * 64 + (y % 2) * 32 + 12, 190 + y * 74, .46, 0, 'rgba(255,240,196,.95)', 'rgba(200,50,74,.9)');
  g.fillStyle = SINDOOR; g.fillRect(0, h - 92, w, 58); bands(g, w, h, h - 112, GOLD, GOLD); for (let x = 0; x < 13; x++) drawFlower(g, x * 39.4 + 18, h - 63, 17, 8, '#FFE9A8', LIME); g.fillStyle = GOLD; g.fillRect(0, h - 32, w, 8); g.fillStyle = NAVY; g.fillRect(0, h - 14, w, 14);
});
const kurtaTex = () => canvasTex(512, 512, (g, w, h) => {
  bands(g, w, h, h - 66, WHITE, NAVY); bands(g, w, h, 176, NAVY, WHITE); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(118, 60, 20, 210); g.fillStyle = GOLD; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(128, 86 + i * 40, 6, 0, 7); g.fill(); }
  for (let x = 0; x < 16; x++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.moveTo(x * 32, h - 90); g.lineTo(x * 32 + 16, h - 116); g.lineTo(x * 32 + 32, h - 90); g.fill(); } g.fillStyle = NAVY; g.fillRect(0, h - 14, w, 14);
});
// Face looks along +z, which is u = 0.25 on the sphere
const faceTex = woman => canvasTex(512, 256, (g, w, h) => {
  const x = w * .25, y = h * .5; g.lineCap = 'round';
  for (const k of [-1, 1]) { g.fillStyle = WHITE; g.beginPath(); g.ellipse(x + k * 26, y - 2, 13, 10, 0, 0, 7); g.fill(); g.fillStyle = '#1A0F14'; g.beginPath(); g.arc(x + k * 25, y - 1, 7, 0, 7); g.fill(); g.strokeStyle = '#1A0F14'; g.lineWidth = 4; g.beginPath(); g.arc(x + k * 26, y + 3, 15, -2.7, -.45); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(x + k * 27, y - 4, 24, -2.2, -.9); g.stroke(); g.fillStyle = 'rgba(214,84,74,.5)'; g.beginPath(); g.arc(x + k * 37, y + 24, 11, 0, 7); g.fill(); if (woman) { g.beginPath(); g.moveTo(x + k * 38, y); g.lineTo(x + k * 47, y - 6); g.stroke(); } }
  g.strokeStyle = '#8E2B35'; g.lineWidth = 5; g.beginPath(); g.arc(x, y + 20, 15, .35, 2.8); g.stroke();
  if (woman) { g.fillStyle = SINDOOR; g.beginPath(); g.arc(x, y - 27, 6, 0, 7); g.fill(); } else { g.strokeStyle = '#1A0F14'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 17, y + 24); g.quadraticCurveTo(x, y + 13, x + 17, y + 24); g.stroke(); }
});

export function buildCrowd(scene, N) {
  const C = [], dummy = new T.Object3D(), col = new T.Color(), root = new T.Matrix4(), skins = ['#E0AE86', '#CF9A70', '#B37C55', '#EBC29D', '#C58E64'];
  for (let i = 0; i < N; i++) C.push({ a: rnd() * 6.283, r: 2.9 + Math.pow(rnd(), .85) * 4.6, v: (rnd() > .5 ? 1 : -1) * (.05 + rnd() * .07), h: (i % 9 === 0 ? .62 : .86) + rnd() * .24, p: rnd() * 6.283, j: rnd(), w: i % 2 === 0, turban: i % 2 === 1 && rnd() > .55, grey: rnd() > .82 });
  const women = C.filter(c => c.w), men = C.filter(c => !c.w), turb = men.filter(c => c.turban), bare = men.filter(c => !c.turban), parts = [];
  const part = (who, geo, mat, where, color, shadow = true) => { if (!who.length) return; const m = new T.InstancedMesh(geo, mat, who.length); m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); if (color) who.forEach((c, i) => m.setColorAt(i, col.set(color(c)))); scene.add(m); parts.push({ m, who, where }); };
  const sariC = ['#D9466F', LIME, '#2F7FD6', MARIGOLD, '#7B3FA0', '#1F9E8F', '#F2D36B', '#EE7F6A'], kurtaC = ['#F7F3E8', SKY, '#5B9DE5', '#E8C98A', '#8FC7A0', '#F3B8A6', WHITE, LIME];
  for (const c of C) { c.cloth = (c.w ? sariC : kurtaC)[Math.floor(rnd() * 8)]; c.skin = skins[Math.floor(rnd() * 5)]; c.trim = [SINDOOR, GOLD, BLUE, LIME, '#F7F3E8'][Math.floor(rnd() * 5)]; }
  const plain = vinyl(WHITE, .4), neck = lathe([[.06, 0], [.075, .03], [.055, .06], [.075, .1], [.05, .13]], 14);
  part(women, lathe([[0, 0], [.255, 0], [.275, .025], [.265, .07], [.27, .09], [.235, .28], [.165, .47], [.155, .5], [.19, .58], [.195, .66], [.13, .76], [.07, .79], [0, .8]], 26), lacquer(sariTex()), 'body', c => c.cloth);
  part(men, lathe([[0, 0], [.235, 0], [.25, .025], [.235, .06], [.235, .1], [.22, .36], [.205, .4], [.21, .42], [.215, .6], [.2, .68], [.13, .77], [.07, .79], [0, .8]], 26), lacquer(kurtaTex()), 'body', c => c.cloth);
  // pallu across the shoulder; gamcha round the neck
  { const g = new T.TorusGeometry(.2, .045, 6, 22, 4.4); g.scale(1, 1, .5); g.rotateX(Math.PI / 2); g.rotateZ(.62); g.translate(0, .6, 0); part(women, g, plain, 'body', c => c.trim); const f = new T.BoxGeometry(.12, .42, .025, 4, 6, 1); { const p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 60) * .012); f.computeVertexNormals(); } f.rotateX(.12); f.translate(-.13, .5, -.2); part(women, f, plain, 'body', c => c.trim); }
  { const g = new T.TorusGeometry(.115, .034, 8, 24); g.rotateX(Math.PI / 2 - .2); g.translate(0, .765, .01); part(men, g, plain, 'body', c => c.trim); const f = new T.BoxGeometry(.075, .3, .022); f.rotateX(-.1); f.translate(.09, .62, .2); part(men, f, plain, 'body', c => c.trim); }
  part(C, neck.clone().translate(0, .76, 0), vinyl('#D8A46A', .5), 'body');
  const hg = new T.SphereGeometry(.175, 24, 16); part(women, hg, lacquer(faceTex(true), 0), 'head', c => c.skin); part(men, hg, lacquer(faceTex(false), 0), 'head', c => c.skin);
  const hairMat = vinyl(WHITE, .34), hairC = c => c.grey ? '#C9CED6' : '#17131C', cap = new T.SphereGeometry(.188, 20, 10, 0, 6.3, 0, 1.6); cap.rotateX(-.62); cap.translate(0, .006, -.006);
  part(women.concat(bare), cap, hairMat, 'head', hairC); part(women, new T.SphereGeometry(.092, 18, 14).translate(0, .04, -.215), hairMat, 'head', hairC);
  { const g = new T.TorusGeometry(.082, .022, 8, 18); g.translate(0, .04, -.2); part(women.filter((c, i) => i % 2 === 0), g, vinyl(WHITE, .6), 'head', c => c.j > .5 ? '#FFFDF2' : MARIGOLD); }
  { const g = lathe([[.17, .0], [.215, .02], [.215, .055], [.185, .075], [.21, .095], [.2, .13], [.16, .15], [.175, .17], [.13, .215], [0, .235]], 20); g.rotateZ(.12); g.rotateX(-.18); g.translate(0, .06, -.01); part(turb, g, vinyl(WHITE, .6), 'head', c => c.trim); }
  part(C, new T.CapsuleGeometry(.046, .22, 3, 10).translate(0, .02, 0), plain, 'arm', c => c.cloth); part(C, new T.SphereGeometry(.05, 14, 10).translate(0, .165, 0), plain, 'arm', c => c.skin);
  const bangles = new T.TorusGeometry(.05, .01, 6, 16); bangles.rotateX(Math.PI / 2); bangles.translate(0, .115, 0); part(women, bangles, vinyl(GOLD, .25, { metalness: .7 }), 'arm');
  const ph = new T.BoxGeometry(.125, .23, .022); part(C, ph, vinyl('#0D1B33', .25), 'phone'); const scr = new T.PlaneGeometry(.108, .205).translate(0, 0, .013); const back = new T.PlaneGeometry(.108, .205).rotateY(Math.PI).translate(0, 0, -.013);
  part(C, scr, new T.MeshBasicMaterial({ color: '#EAF4FF' }), 'phone', null, false); part(C, back, new T.MeshBasicMaterial({ color: '#BFE3FF' }), 'phone', null, false);
  // soft contact shade under every toy
  const blob = canvasTex(64, 64, (g, w, h) => { const q = g.createRadialGradient(32, 32, 6, 32, 32, 32); q.addColorStop(0, 'rgba(0,16,40,.62)'); q.addColorStop(1, 'rgba(0,16,40,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  part(C, new T.PlaneGeometry(.86, .86).rotateX(-Math.PI / 2).translate(0, .012, 0), new T.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }), 'ground', null, false);

  const m4 = {}; for (const c of C) c.m = { body: new T.Matrix4(), head: new T.Matrix4(), arm: new T.Matrix4(), phone: new T.Matrix4(), ground: new T.Matrix4() };
  return {
    update(t, dt, eyes, weight, wide) {
      const on = weight > .01; for (const p of parts) p.m.visible = on; if (!on) return;
      for (const c of C) {
        const att = smooth(c.j * .55, c.j * .55 + .4, eyes); c.a += c.v * dt * (1 - att); const front = smooth(.35, 1, Math.cos(c.a)), r = c.r * (1 - .26 * front), x = Math.sin(c.a) * r, z = Math.cos(c.a) * r;
        const clear = wide ? smooth(-2.85, -2.65, x - z * .12) + smooth(-3.1, -3.4, z) : 1, size = c.h * smooth(c.j * .5, c.j * .5 + .5, weight) * Math.min(1, clear) * (c.j < .5 ? 1 - smooth(.45, .55, front) : 1) + .0001;
        const walk = c.a + (c.v > 0 ? Math.PI / 2 : -Math.PI / 2); let d = c.a + Math.PI - walk; d = Math.atan2(Math.sin(d), Math.cos(d)); const ry = walk + d * att, hop = Math.abs(Math.sin(t * lerp(7, 5, att) + c.p)) * lerp(.03, .12 * (c.j > .4 ? 1 : .2), att), sway = Math.sin(t * lerp(7, 5, att) + c.p) * lerp(.05, .03, att);
        dummy.position.set(x, 0, z); dummy.rotation.set(0, ry, 0, 'YXZ'); dummy.scale.setScalar(size); dummy.updateMatrix(); c.m.ground.copy(dummy.matrix); dummy.position.y = hop; dummy.rotation.z = sway; dummy.updateMatrix(); root.copy(dummy.matrix); c.m.body.copy(root);
        const local = (out, px, py, pz, rx, rz = 0) => { dummy.position.set(px, py, pz); dummy.rotation.set(rx, 0, rz, 'YXZ'); dummy.scale.setScalar(1); dummy.updateMatrix(); out.multiplyMatrices(root, dummy.matrix); };
        local(c.m.head, 0, 1, .015, lerp(.42, -.26, att), Math.sin(t * 1.3 + c.p) * .06); local(c.m.arm, .2, lerp(.57, .78, att), lerp(.12, .06, att), lerp(1.15, .22, att), lerp(.25, -.12, att)); local(c.m.phone, lerp(.15, .23, att), lerp(.7, 1.05, att), lerp(.31, .1, att), lerp(-.7, .05, att));
      }
      for (const { m, who, where } of parts) { who.forEach((c, i) => m.setMatrixAt(i, c.m[where])); m.instanceMatrix.needsUpdate = true; }
    },
  };
}
