// The doctor: cotton coat, Banarasi kurta, jasmine in her hair. Her body appears with visibility.
import * as T from './vendor/three.module.min.js';
import { BLUE, NAVY, LIME, SKY, WHITE, GOLD, SINDOOR, V2, cusped, extrude, drawButa, drawFlower, canvasTex, weave, strands, vinyl, mesh, bodyMat, ghostMat } from './kit.js';

const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const slab = (shape, d, b = .01) => new T.ExtrudeGeometry(shape, { depth: d, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 });
// Cloth: soft vertical folds that deepen towards the hem
function drape(geo, amp, n, y0, y1) {
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = Math.max(0, Math.min(1, (y1 - y) / (y1 - y0))), f = 1 + amp * k * k * (Math.sin(a * n) + .5 * Math.sin(a * n * 1.9 + 1.3)); p.setXYZ(i, x * f, y, z * f); } geo.computeVertexNormals(); return geo;
}
const kurtaTex = () => canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#7CC6D6'; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) drawButa(g, x * 64 + (y % 2) * 32 + 16, 70 + y * 62, .42, 0, '#F6DC8E', '#2B7FA8');
  g.fillStyle = '#1D5E93'; g.fillRect(0, h - 104, w, 104); g.fillStyle = GOLD; g.fillRect(0, h - 104, w, 7); g.fillRect(0, h - 12, w, 12); g.fillRect(0, h - 90, w, 3);
  for (let x = 0; x < 20; x++) { drawFlower(g, x * 51.2 + 25, h - 50, 22, 8, '#F6DC8E', SINDOOR); g.fillStyle = LIME; g.beginPath(); g.arc(x * 51.2, h - 50, 5, 0, 7); g.fill(); }
});

export function makeDoctor(vis, { woman = true, badge } = {}) {
  const root = new T.Group(), body = [];
  const cloth = weave(26, 14), sleeveCloth = weave(9, 6), comb = strands(3, 1);
  const white = vinyl('#FBFCFF', .82, { side: T.DoubleSide, bumpMap: cloth, bumpScale: .55 }), sleeve = vinyl('#FBFCFF', .82, { side: T.DoubleSide, bumpMap: sleeveCloth, bumpScale: .55 });
  const navy = vinyl(woman ? '#F4F1E6' : '#1D3557', .78, { bumpMap: sleeveCloth, bumpScale: .4 }), lime = vinyl(LIME, .22), dark = vinyl('#0D1B33', .38), brass = vinyl('#EBC15A', .22, { metalness: .85 }), steel = vinyl('#DCE8F2', .12, { metalness: .9 }), pearl = vinyl('#FFFDF4', .35);
  const skin = bodyMat(woman ? '#EDBB93' : '#C58D66', vis, .5, {}, 1), skin2 = bodyMat(woman ? '#DFA67C' : '#B47A54', vis, .55, {}, 1), hair = bodyMat('#1A1620', vis, .36, { bumpMap: comb, bumpScale: 1.6 }), ghost = ghostMat(vis);
  const flesh = (geo, mat, x, y, z, parent) => { const m = mesh(geo, mat, x, y, z); parent.add(m); body.push(m); return m; };
  const put = (geo, mat, x, y, z, parent = root, r = [0, 0, 0], s = 1) => { const m = mesh(geo, mat, x, y, z); m.rotation.set(...r); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); parent.add(m); return m; };

  // Legs and shoes: Kolhapuri-gold juttis for her, laced shoes for him
  for (const x of [-.2, .2]) {
    put(new T.CapsuleGeometry(.15, .5, 6, 18), navy, x, .5, 0); if (woman) for (let i = 0; i < 4; i++) put(new T.TorusGeometry(.148 - i * .003, .016, 6, 22), navy, x, .2 + i * .045, 0, root, [Math.PI / 2, 0, 0]);
    put(new T.SphereGeometry(.2, 28, 18), woman ? vinyl('#B3123F', .4) : dark, x, .12, .1, root, [0, 0, 0], [.9, .56, 1.5]); put(new T.CylinderGeometry(.2, .2, .045, 28), woman ? brass : lime, x, .03, .1, root, [0, 0, 0], [.95, 1, 1.52]);
    if (woman) { put(new T.TorusGeometry(.1, .014, 6, 20, Math.PI), brass, x, .16, .27, root, [-.6, 0, 0]); put(new T.SphereGeometry(.028, 10, 8), brass, x, .2, .37); } else for (let i = 0; i < 3; i++) put(new T.CapsuleGeometry(.01, .1, 3, 6), pearl, x, .2 - i * .012, .16 + i * .055, root, [0, 0, Math.PI / 2]);
  }
  // Kurta with a zari border, or shirt and tie
  const shirtPts = woman ? [V2(.6, .4), V2(.585, .44), V2(.55, .8), V2(.49, 1.15), V2(.45, 1.6), V2(.41, 1.85), V2(.31, 2), V2(.19, 2.09)] : [V2(.5, .82), V2(.5, 1.1), V2(.45, 1.6), V2(.41, 1.85), V2(.31, 2), V2(.19, 2.09)];
  const sg = new T.LatheGeometry(shirtPts, 72); if (woman) { const p = sg.attributes.position, u = sg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i), (p.getY(i) - .4) / 1.7); drape(sg, .028, 11, .4, 1.3); }
  const shirt = put(sg, woman ? vinyl(WHITE, .5, { map: kurtaTex(), side: T.DoubleSide }) : vinyl(SKY, .7, { side: T.DoubleSide, bumpMap: cloth, bumpScale: .3 }), 0, 0, 0); shirt.scale.z = .8;
  const coatGeo = drape(new T.LatheGeometry([V2(.68, .66), V2(.7, .69), V2(.69, .73), V2(.655, .9), V2(.61, 1.15), V2(.56, 1.4), V2(.535, 1.6), V2(.5, 1.78), V2(.475, 1.88), V2(.36, 2.03), V2(.23, 2.1)], 110, .36, Math.PI * 2 - .72), .022, 9, .66, 1.5);
  const coat = put(coatGeo, white, 0, 0, 0); coat.scale.z = .82;
  put(new T.CircleGeometry(.2, 24), dark, 0, 2.06, 0, root, [-Math.PI / 2, 0, 0]); put(new T.TorusGeometry(.205, .045, 12, 32), white, 0, 2.11, 0, root, [Math.PI / 2 - .12, 0, 0]);
  if (woman) { // embroidered neckline
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .17; put(new T.SphereGeometry(.02, 10, 8), i % 2 ? brass : lime, Math.sin(a) * .2, 1.99 - Math.cos(a) * .12 + .03, .325 + Math.cos(a) * .02); } for (let i = 0; i < 6; i++) put(new T.SphereGeometry(.017, 10, 8), brass, 0, 1.82 - i * .075, .372 + i * .012);
  } else { const tie = put(slab(new T.Shape([V2(-.05, .1), V2(.05, .1), V2(.035, .02), V2(.085, -.52), V2(0, -.64), V2(-.085, -.52), V2(-.035, .02)]), .03, .008), lime, 0, 1.97, .27, root, [-.21, 0, 0]); for (let i = 0; i < 4; i++) put(new T.CapsuleGeometry(.007, .11, 3, 6), vinyl(BLUE, .4), 0, -.1 - i * .12, .042, tie, [0, 0, 1.1]); }
  for (const k of [-1, 1]) {
    put(slab(new T.Shape([V2(0, .3), V2(.17 * k, .2), V2(.21 * k, .03), V2(.13 * k, .02), V2(.02 * k, -.38)]), .02, .012), white, .13 * k, 1.79, .375, root, [-.2, .3 * k, 0]);
    const pk = put(slab(rr(.24, .22, .035), .02), white, .44 * k, 1.1, .375, root, [-.1, .72 * k, 0]); put(slab(rr(.25, .045, .012), .012, .006), white, 0, .1, .022, pk);
    // stitched seams
    for (let i = 0; i < 7; i++) for (const e of [-1, 1]) put(new T.CapsuleGeometry(.003, .014, 2, 5), vinyl('#B9C6D8', .8), e * .1, -.085 + i * .024, .034, pk);
  }
  for (let i = 0; i < 3; i++) { const y = 1.36 - i * .2, r = .59 + i * .025; put(new T.CylinderGeometry(.026, .026, .014, 18), vinyl('#E7EDF5', .3), Math.sin(.43) * r, y, Math.cos(.43) * r * .82, root, [Math.PI / 2 - .1, 0, -.43]); }
  const chestPocket = put(slab(rr(.21, .2, .03), .014, .008), white, .335, 1.6, .395, root, [-.13, .62, 0]); put(new T.CapsuleGeometry(.012, .16, 4, 8), vinyl(BLUE, .25), -.05, .09, .02, chestPocket); put(new T.CapsuleGeometry(.012, .15, 4, 8), brass, -.015, .085, .02, chestPocket);
  if (badge) { const g = new T.PlaneGeometry(.15, .15), b = new T.Mesh(g, new T.MeshBasicMaterial({ map: badge })); b.position.set(.02, -.015, .03); chestPocket.add(b); }

  // Stethoscope
  const tube = pts => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, .026, 10);
  put(tube([[0, 2.17, -.24], [-.22, 2.15, -.1], [-.27, 2.04, .16], [-.24, 1.8, .43], [-.13, 1.56, .52], [0, 1.47, .545]]), dark, 0, 0, 0); put(tube([[0, 2.17, -.24], [.22, 2.15, -.1], [.27, 2.04, .16], [.24, 1.8, .43], [.12, 1.56, .52], [0, 1.47, .545], [-.03, 1.36, .57]]), dark, 0, 0, 0);
  put(new T.CylinderGeometry(.034, .034, .07, 14), steel, 0, 1.48, .55); put(new T.CylinderGeometry(.088, .1, .045, 32), steel, -.03, 1.28, .585, root, [Math.PI / 2 - .1, 0, 0]); put(new T.TorusGeometry(.09, .012, 8, 32), dark, -.03, 1.28, .608, root, [-.1, 0, 0]); put(new T.CylinderGeometry(.03, .03, .06, 12), steel, -.03, 1.36, .57);

  // Arms, with real fingers
  const arms = [1, -1].map(k => {
    const sh = new T.Group(); sh.position.set(.45 * k, 1.87, 0); root.add(sh); put(new T.CapsuleGeometry(.152, .38, 8, 24), sleeve, 0, -.22, 0, sh);
    const el = new T.Group(); el.position.y = -.5; sh.add(el); put(drape(new T.CylinderGeometry(.15, .158, .42, 30, 8, true), .05, 5, -.3, .2), sleeve, 0, -.12, 0, el); put(new T.SphereGeometry(.152, 22, 14), sleeve, 0, .04, 0, el);
    for (const y of [-.06, .02]) put(new T.TorusGeometry(.149, .012, 6, 26), sleeve, 0, y, 0, el, [Math.PI / 2 + .16 * k, 0, 0]);
    put(new T.CylinderGeometry(.163, .17, .09, 28, 1, true), sleeve, 0, -.32, 0, el); put(new T.CircleGeometry(.15, 22), dark, 0, -.355, 0, el, [Math.PI / 2, 0, 0]);
    const palm = flesh(new T.SphereGeometry(.115, 24, 18), skin, 0, -.47, 0, el); palm.scale.set(.95, 1.05, .52); flesh(new T.CylinderGeometry(.068, .075, .14, 16), skin, 0, -.38, 0, el);
    [-1.5, -.5, .5, 1.5].forEach((f, i) => { const len = [.1, .13, .125, .085][i]; const m = flesh(new T.CapsuleGeometry(.027, len, 5, 12), skin, f * .049 * k, -.585 - len * .32, .008, el); m.rotation.set(-.12, 0, f * .1 * k); });
    const th = flesh(new T.CapsuleGeometry(.03, .085, 5, 12), skin, -.115 * k, -.49, .02, el); th.rotation.z = -.75 * k;
    // bangles and a watch stay visible, floating
    if (woman && k < 0) for (let i = 0; i < 3; i++) put(new T.TorusGeometry(.084, .009, 8, 30), i === 1 ? lime : brass, 0, -.385 - i * .022, 0, el, [Math.PI / 2, 0, 0]); else { put(new T.TorusGeometry(.082, .014, 8, 26), dark, 0, -.395, 0, el, [Math.PI / 2, 0, 0]); put(new T.CylinderGeometry(.045, .045, .024, 24), steel, 0, -.395, .086, el, [Math.PI / 2, 0, 0]); }
    const gh = new T.Mesh(new T.SphereGeometry(.14, 24, 18), ghost); gh.position.y = -.52; gh.scale.set(.85, 1.25, .6); el.add(gh); return { sh, el, k };
  });

  // Head
  const head = new T.Group(); head.position.y = 2.68; root.add(head); flesh(new T.CylinderGeometry(.13, .15, .26, 24), skin2, 0, 2.17, 0, root);
  const sk = new T.SphereGeometry(.53, 64, 48); { const p = sk.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const jaw = Math.max(0, -y - .1), cheek = Math.exp(-((Math.abs(x) - .27) ** 2 + (y + .14) ** 2) / .02) * Math.max(0, z) * .05; p.setXYZ(i, x * (1 - jaw * .24), y * (y < 0 ? .985 : 1), z * (1 - jaw * .08) + cheek); } sk.computeVertexNormals(); }
  const skull = flesh(sk, skin, 0, 0, 0, head); skull.scale.set(1, .97, .95); const gs = new T.Mesh(sk, ghost); gs.scale.copy(skull.scale); head.add(gs);
  const cap = flesh(new T.SphereGeometry(.565, 64, 28, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .03, -.03, head); cap.rotation.x = -.42;
  if (woman) {
    const back = flesh(new T.SphereGeometry(.56, 48, 28), hair, 0, -.1, -.24, head); back.scale.set(1.03, 1.02, .66); const bun = flesh(new T.SphereGeometry(.24, 32, 24), hair, 0, .46, -.42, head); bun.rotation.x = 1; for (let i = 0; i < 3; i++) flesh(new T.TorusGeometry(.2 - i * .05, .045, 10, 30), hair, 0, .5 + i * .07, -.44 - i * .02, head).rotation.x = 1.25;
    for (const k of [-1, 1]) { const f = flesh(new T.SphereGeometry(.3, 32, 22), hair, .27 * k, .36, .22, head); f.scale.set(1.05, .55, .75); f.rotation.set(.45, 0, -.5 * k); const lock = flesh(new T.TorusGeometry(.12, .012, 6, 20, 2.4), hair, .47 * k, -.02, .2, head); lock.rotation.set(0, 1.1 * k, k > 0 ? 1 : 2.2 - 1); }
    // jasmine gajra: always visible
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = put(new T.SphereGeometry(.043, 10, 8), i % 6 ? pearl : vinyl('#F79A1C', .6), Math.cos(a) * .255, .46 + Math.sin(a) * .1, -.39 - Math.sin(a) * .225, head); q.scale.set(1, 1.25, 1); }
    flesh(new T.SphereGeometry(.026, 14, 12), bodyMat('#B3123F', vis, .4), 0, .2, .497, head).scale.z = .4;
    for (const k of [-1, 1]) { // jhumkas
      put(new T.SphereGeometry(.036, 14, 12), brass, .515 * k, -.15, .08, head); put(new T.LatheGeometry([V2(.012, .1), V2(.03, .09), V2(.07, .03), V2(.078, 0), V2(.066, 0)], 20), brass, .515 * k, -.29, .08, head); for (let i = 0; i < 8; i++) put(new T.SphereGeometry(.012, 8, 6), i % 2 ? lime : pearl, .515 * k + Math.sin(i * .785) * .072, -.302, .08 + Math.cos(i * .785) * .072, head);
    }
    put(new T.TorusGeometry(.028, .006, 6, 20), brass, -.052, -.1, .535, head, [0, .5, 0]);
  } else {
    for (const [x, y, z, r] of [[-.2, .45, .24, .2], [.04, .5, .27, .23], [.26, .43, .22, .19]]) flesh(new T.SphereGeometry(r, 26, 20), hair, x, y, z, head);
    for (const k of [-1, 1]) { const m = flesh(new T.CapsuleGeometry(.036, .1, 6, 12), hair, .07 * k, -.155, .492, head); m.rotation.z = Math.PI / 2 + .22 * k; m.scale.z = .7; }
  }
  const eyeWhite = bodyMat('#FFFDF8', vis, .2), iris = bodyMat('#3A2114', vis, .12), black = bodyMat('#100B12', vis, .1), blush = bodyMat('#DE8472', vis, .7);
  for (const k of [-1, 1]) {
    const ear = flesh(new T.SphereGeometry(.09, 20, 16), skin2, .52 * k, -.03, 0, head); ear.scale.x = .5; const ei = flesh(new T.TorusGeometry(.045, .014, 8, 18, 4.4), skin, .553 * k, -.02, .015, head); ei.rotation.y = Math.PI / 2 * k;
    const ch = flesh(new T.SphereGeometry(.082, 20, 14), blush, .3 * k, -.17, .4, head); ch.scale.set(1.1, .66, .22); ch.rotation.y = .6 * k;
    const br = flesh(new T.CapsuleGeometry(.018, .13, 5, 12), hair, .19 * k, .205, .472, head); br.rotation.set(0, .36 * k, Math.PI / 2 - .17 * k);
  }
  const eyes = [-1, 1].map(k => {
    const g = new T.Group(); g.position.set(.185 * k, .015, .462); g.rotation.y = .34 * k; head.add(g);
    flesh(new T.SphereGeometry(.074, 26, 20), eyeWhite, 0, 0, 0, g).scale.set(1.12, .98, .42); flesh(new T.SphereGeometry(.047, 22, 16), iris, -.006 * k, 0, .02, g).scale.set(1, 1.08, .42); flesh(new T.SphereGeometry(.027, 16, 12), black, -.006 * k, 0, .034, g).scale.set(1, 1.08, .42); flesh(new T.SphereGeometry(.012, 10, 8), eyeWhite, .012, .02, .048, g);
    const lash = flesh(new T.TorusGeometry(.078, .0105, 8, 26, Math.PI * .92), black, 0, -.006, .014, g); lash.scale.set(1.12, 1, 1); lash.rotation.z = .12; if (woman) { const w = flesh(new T.CapsuleGeometry(.008, .035, 3, 8), black, .098 * k, .026, .008, g); w.rotation.z = -.9 * k; } return g;
  });
  const nose = flesh(new T.SphereGeometry(.05, 22, 18), skin2, 0, -.09, .508, head); nose.scale.set(1.05, .85, .9); const lip = bodyMat(woman ? '#B23A4C' : '#8A4438', vis, .35);
  const s1 = flesh(new T.TorusGeometry(.125, .021, 12, 30, Math.PI * .76), lip, 0, -.155, .462, head); s1.rotation.set(.24, 0, Math.PI * 1.12); for (const k of [-1, 1]) flesh(new T.SphereGeometry(.017, 10, 8), lip, .118 * k, -.196, .462, head);
  // Always visible: glasses and head mirror
  for (const k of [-1, 1]) {
    put(new T.TorusGeometry(.155, .022, 14, 48), lime, .19 * k, .02, .545, head); put(new T.CylinderGeometry(.015, .015, .5, 10), lime, .42 * k, .05, .29, head, [Math.PI / 2, 0, -.33 * k]); put(new T.SphereGeometry(.02, 10, 8), brass, .345 * k, .06, .53, head);
    const lens = new T.Mesh(new T.CircleGeometry(.145, 32), new T.MeshStandardMaterial({ color: WHITE, transparent: true, opacity: .13, roughness: .05, metalness: .2, depthWrite: false })); lens.position.set(.19 * k, .02, .545); head.add(lens);
  }
  put(new T.TorusGeometry(.045, .018, 10, 18, Math.PI), lime, 0, .03, .555, head);
  put(new T.TorusGeometry(.568, .03, 10, 72), vinyl('#F2F6FB', .7, { bumpMap: sleeveCloth, bumpScale: .5 }), 0, .24, -.02, head, [Math.PI / 2 - .25, 0, 0], [.98, .98, 1]);
  put(new T.LatheGeometry([V2(0, 0), V2(.06, .004), V2(.13, .022), V2(.165, .05), V2(.17, .05), V2(.165, .035)], 40), steel, 0, .43, .55, head, [Math.PI / 2 - .35, 0, 0]); put(new T.TorusGeometry(.168, .018, 10, 48), lime, 0, .445, .592, head, [-.35, 0, 0]); put(new T.SphereGeometry(.026, 14, 10), brass, 0, .433, .565, head);
  return { root, head, arms, eyes, body };
}
