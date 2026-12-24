// Page behaviour: scroll drives the 3D story, plus rails, reels and the menu.
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = k => k * k * (3 - 2 * k);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bar = $('#top'), canvas = $('#stage'), dial = $('#vis'), veil = $('#veil'), beats = $$('.beat'), final = $('[data-final]'), story = $('#story');
const VIS = [0, 0, .66, .76, .94, .97, 1, 1];

/* scroll position -> scene position */
let tops = [], storyEnd = 0, finalTop = 0, rooms = [], live = false;
const phone = () => innerWidth < 860 && innerHeight > innerWidth;
function measure() {
  tops = beats.map(b => b.getBoundingClientRect().top + scrollY); storyEnd = story.getBoundingClientRect().bottom + scrollY; finalTop = final.getBoundingClientRect().top + scrollY;
  // On a phone each scene's picture ends where that scene's words begin
  if (live) rooms = [...beats.map(b => $('.say', b).offsetTop - 14), $('.say', final).offsetTop - 14];
}
function sceneAt(y) {
  if (y > storyEnd) return 7;
  let i = 0; while (i < tops.length - 1 && y >= tops[i + 1]) i++;
  if (i === tops.length - 1) return i;
  // The set changes while one text panel leaves and the next arrives
  const h = innerHeight, start = tops[i + 1] - h * (live ? .66 : 1.05), end = tops[i + 1] - h * (live ? .04 : .08);
  return i + ease(clamp((y - start) / (end - start)));
}

/* phones: words change in place, below the picture. y is the smoothed scroll position. */
const swaps = beats.map(b => [$('.say', b), ...$$('.swap>div', b)]);
let swipe = 0, pull = 0;
function phoneRoom(y, s) {
  const h = innerHeight, i = Math.min(7, Math.floor(s)), f = s - i, mid = ease(clamp((f - .3) / .4)), past = scrollY >= storyEnd;
  beats.forEach((b, n) => {
    const o = past ? 0 : n === i ? 1 - clamp(f / .3) : n === i + 1 ? clamp((f - .7) / .3) : 0, [say, one, two] = swaps[n];
    say.style.opacity = o; say.style.transform = o < 1 ? `translateY(${((n === i ? -1 : 1) * (1 - o) * 26).toFixed(1)}px)` : ''; say.style.visibility = o ? '' : 'hidden';
    if (two) { const q = clamp((y - tops[n] - h * .42) / (h * .22)), a = 1 - clamp(q * 2), c = clamp(q * 2 - 1); one.style.opacity = a; two.style.opacity = c; one.style.transform = `translateY(${-14 * (1 - a)}px)`; two.style.transform = `translateY(${14 * (1 - c)}px)`; two.style.pointerEvents = c > .5 ? '' : 'none'; }
  });
  const j = Math.min(7, i + 1), bottom = rooms[i] + (rooms[j] - rooms[i]) * mid + Math.sin(mid * Math.PI) * h * .2;
  // The picture grows only while no words are on screen. A slow walk round the set while you read, the other way while the set changes; a sideways swipe adds to it
  const held = n => n > 6 ? .5 : clamp((y - tops[n]) / Math.max(1, (n < 6 ? tops[n + 1] - h * .66 : storyEnd) - tops[n])), walk = held(i) + (held(j) - held(i)) * f;
  veil.style.setProperty('--edge', (past ? 4000 : bottom).toFixed(1) + 'px');
  // The last picture travels with its own section
  if (past) { const d = finalTop - scrollY; return { top: 58 + d, bottom: rooms[7] + d, clip: rooms[7] + d + 70, turn: pull, push: .5 }; }
  return { top: 58, bottom, clip: bottom + 70, turn: (walk - .5) * .28 + pull, push: walk };
}

/* wide screens: words dissolve as they pass under the header, so they never run into the logo or the menu */
const says = $$('.beat .say'); let cuts = [];
function tuck() {
  says.forEach((x, i) => { const c = live ? -99 : Math.round(104 - x.getBoundingClientRect().top); if (c !== cuts[i]) { cuts[i] = c; x.style.setProperty('--cut', c + 'px'); } });
}

/* header eye and slider */
let shownPct = -1, user = 0, intro = reduced ? 0 : 1, touched = false;
function meter(v) {
  const p = Math.round(v * 100); if (p === shownPct) return; shownPct = p;
  $('#pct').textContent = p + '%'; const o = 1 + v * 16;
  $('#lid').setAttribute('d', `M3 16Q24 ${16 - o} 45 16Q24 ${16 + o} 3 16Z`); $('#iris').setAttribute('r', (v * 5.6).toFixed(1));
}
function setDial(v) { dial.style.setProperty('--v', v + '%'); $('#visOut').textContent = v + '% visible'; }
dial.addEventListener('input', () => { touched = true; user = dial.value / 100; setDial(dial.value); });
setDial(0);

function paintBar(y, s) {
  const solid = y > storyEnd - 60 && (y < finalTop - 60 || y > finalTop + (live ? 24 : 160));
  bar.classList.toggle('solid', solid); bar.classList.toggle('ink', !solid && s > 2.5 && s < 6.6);
}

/* bands of words slide sideways as the page moves */
const bands = $$('.tape').map(t => ({ t, row: t.firstElementChild, dir: t.classList.contains('back') ? 1 : -1, top: 0, loop: 0 }));
function tapes(y) {
  if (reduced) return;
  for (const b of bands) {
    if (!b.loop) { b.loop = b.row.scrollWidth / 6; b.top = b.t.getBoundingClientRect().top + scrollY; }
    if (y + innerHeight < b.top - 200 || y > b.top + 400) continue;
    const x = ((y - b.top) * .45 * b.dir % b.loop - b.loop) % b.loop; b.row.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
  }
}
addEventListener('resize', () => bands.forEach(b => { b.loop = 0; }));

/* the numbers count up once, when the city scene arrives */
let counted = reduced;
function count() {
  if (counted) return; counted = true;
  $$('#famous dd').forEach(dd => {
    const m = dd.textContent.trim().match(/^([\d.,]+)(.*)$/); if (!m) return;
    const end = parseFloat(m[1].replace(/,/g, '')), dec = (m[1].split('.')[1] || '').length, comma = m[1].includes(','), t0 = performance.now();
    dd.style.fontVariantNumeric = 'tabular-nums';
    const tick = now => { const k = clamp((now - t0) / 1500), v = end * (1 - Math.pow(1 - k, 3)); dd.textContent = (comma ? Math.round(v).toLocaleString('en-IN') : v.toFixed(dec)) + m[2]; if (k < 1) requestAnimationFrame(tick); else dd.textContent = m[1] + m[2]; };
    requestAnimationFrame(tick);
  });
}

/* 3D stage. Text is readable before it loads and stays readable without it. */
const plain = () => $$('.say,.swap>div').forEach(x => x.removeAttribute('style'));
const setLive = on => { live = on; document.documentElement.classList.toggle('live', on); if (!on) plain(); measure(); };
const flat = () => { document.documentElement.classList.add('flat'); setLive(false); };

/* Phones: no 3D. One still picture for each scene, cross-faded as the words change, so the page opens fast and never stalls. */
const shots = $$('#shots img'), COL = ['#0251B0', '#012A5E', '#2F7FD6', '#B0E0E6', '#F3F6FA', '#ECFFB4', '#D1FF42', '#0251B0'].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const light = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700 && !/[?&]3d\b/.test(location.search);
let waiting = false;
const need = n => { const x = shots[n]; if (x && x.dataset.src) { x.src = x.dataset.src; x.removeAttribute('data-src'); } };
function still() {
  waiting = false; if (!live) return tapes(scrollY);
  const y = scrollY, s = sceneAt(y), i = Math.min(6, Math.floor(s)), f = Math.min(1, s - i), past = y >= storyEnd, r = phoneRoom(y, s), k = innerWidth / 393;
  paintBar(y, s); tapes(y); if (s > 5.55) count();
  const a = COL[Math.min(7, i)], b = COL[Math.min(7, i + 1)]; veil.style.setProperty('--c', `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * f))})`);
  const at = n => n === 0 ? user : VIS[n]; meter(past ? 1 : at(i) + (at(i + 1) - at(i)) * f);
  // shots: 0 the doctor unseen, 1 the doctor seen (the slider fades it in), then one for each scene
  need(i + 1); need(i + 2); if (f > .2) need(i + 3);
  shots.forEach((x, n) => {
    const sc = Math.max(0, n - 1), o = past ? 0 : n === 0 ? (i === 0 ? 1 : 0) : n === 1 ? (i === 0 ? user * (1 - clamp((f - .7) / .3)) : 0) : sc === i ? 1 : sc === i + 1 ? clamp((f - .3) / .4) : 0;
    if (x.__o !== o) { x.__o = o; x.style.opacity = o; x.style.visibility = o ? 'visible' : 'hidden'; }
    if (o) { const want = (sc === i + 1 ? rooms[sc] : r.bottom) / (x.dataset.b * k), z = clamp(want, 1, 1.4), up = want < 1 ? (want - 1) * x.dataset.b * k * .7 : 0; x.style.transform = `translate3d(0,${up.toFixed(1)}px,0) scale(${z.toFixed(3)})`; }
  });
}
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(still); } };
function lightMode() {
  const p = phone(), root = document.documentElement; root.classList.toggle('flat', !p); root.classList.toggle('lite', p); setLive(p);
  if (p) { if (intro) { user = 1; still(); setTimeout(() => { intro = 0; if (!touched) user = 0; shots[1].style.transition = 'opacity 1.2s'; still(); setTimeout(() => { shots[1].style.transition = ''; }, 1300); }, 900); } else still(); }
}
async function start() {
  if (light()) {
    lightMode(); addEventListener('scroll', ask, { passive: true }); dial.addEventListener('input', ask);
    let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; lightMode(); } else { measure(); ask(); } });
    new ResizeObserver(ask).observe($('#main')); window.__stage = { lite: true }; return;
  }
  let world;
  try {
    const { createWorld } = await import('./world.js');
    world = await createWorld(canvas, { mobile: innerWidth < 860, reduced });
  } catch (err) { console.warn('3D stage unavailable', err); return flat(); }
  setLive(phone());
  let glide = scrollY, s = sceneAt(scrollY), v = intro, clock = 0, prev = performance.now(), born = prev, slow = 0, n = 0, idle = false, raf = 0;
  const draw = now => {
    raf = requestAnimationFrame(draw);
    const gap = now - prev; prev = now; const dt = Math.min(.05, gap / 1000), y = scrollY, h = innerHeight;
    if (Math.abs(y - glide) > h * 1.6 || reduced) glide = y; else glide += (y - glide) * (1 - Math.exp(-dt * 11));
    const goal = sceneAt(live ? glide : y), onStage = y < storyEnd || y > finalTop - h;
    paintBar(y, goal); tuck(); tapes(y); if (goal > 5.55) count();
    if (!onStage) { if (!idle) { world.pause(); idle = true; } meter(1); return; }
    if (idle || Math.abs(goal - s) > 1.6) s = goal; idle = false;
    clock += dt; s += (goal - s) * (reduced || live ? 1 : 1 - Math.exp(-dt * 7)); pull += (swipe - pull) * (1 - Math.exp(-dt * 6)); if (Math.abs(goal - s) < .0005) s = goal;
    // Opening: she is there, then she fades from view
    if (intro > 0 && !touched) intro = clamp(1.7 - (now - born) / 1400); else intro = 0;
    const a = Math.floor(s), f = s - a, at = i => i === 0 ? Math.max(user, intro) : VIS[Math.min(7, i)];
    const goalV = at(a) + (at(a + 1) - at(a)) * f; v += (goalV - v) * (reduced ? 1 : 1 - Math.exp(-dt * 6)); if (Math.abs(goalV - v) < .004) v = goalV;
    meter(v); world.frame(s, v, clock, live ? phoneRoom(glide, s) : null); veil.style.setProperty('--c', world.color);
    if (gap < 400) { slow += gap; if (++n === 50) { if (slow / n > (live ? 37 : 30)) world.cheaper(); slow = n = 0; } }
  };
  window.__stage = { world, stop: () => cancelAnimationFrame(raf), show: (y, vis, t) => { const g = sceneAt(y); paintBar(y, g); const a = Math.floor(g), at = i => i === 0 ? vis : VIS[Math.min(7, i)], q = at(a) + (at(Math.min(7, a + 1)) - at(a)) * (g - a); meter(q); world.frame(g, q, t, live ? phoneRoom(y, g) : null); veil.style.setProperty('--c', world.color); } };
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w || innerWidth > 860) { w = innerWidth; world.resize(); setLive(phone()); } else measure(); });
  // Sideways swipe: look round the set
  let from = null; addEventListener('touchstart', e => { from = live && !e.target.closest('input,.rail,dialog') ? e.touches[0].clientX : null; }, { passive: true });
  addEventListener('touchmove', e => { if (from !== null) swipe = Math.max(-.5, Math.min(.5, (from - e.touches[0].clientX) / innerWidth * .9)); }, { passive: true });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { from = null; swipe = 0; }, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { world.pointer.x = e.clientX / innerWidth * 2 - 1; world.pointer.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); canvas.classList.remove('on'); flat(); });
  raf = requestAnimationFrame(draw); canvas.classList.add('on');
}
new ResizeObserver(measure).observe($('#main')); measure(); start();
if (!window.__stage) addEventListener('scroll', () => { const g = sceneAt(scrollY); paintBar(scrollY, g); tuck(); tapes(scrollY); if (g > 5.55) count(); }, { passive: true });

/* photos and the eye chart come into focus once they are properly on screen */
const focus = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('seen'); focus.unobserve(x.target); } }), { threshold: .55, rootMargin: '0px 0px -8% 0px' });
$$('.doc,.chart li').forEach(x => focus.observe(x));

/* headings after the story rise word by word, once */
if (!reduced) {
  const rise = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); rise.unobserve(x.target); } }), { threshold: .3, rootMargin: '0px 0px -6% 0px' });
  $$('main>section:not(.beat) h2').forEach(h => {
    if (h.children.length) return; const words = h.textContent.trim().split(/\s+/); h.setAttribute('aria-label', h.textContent.trim()); h.textContent = '';
    words.forEach((w, i) => { const o = document.createElement('span'), n = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true'); n.textContent = w; n.style.setProperty('--i', i); o.append(n); h.append(o, ' '); });
    h.classList.add('split'); rise.observe(h);
  });
}

/* wide screens with a mouse: a ring follows the pointer and names what a press will do */
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !reduced) {
  const ring = document.createElement('div'); ring.className = 'ring'; ring.setAttribute('aria-hidden', 'true'); document.body.append(ring);
  let x = -99, y = -99, rx = x, ry = y, on = false;
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; if (!on) { on = true; rx = x; ry = y; ring.classList.add('on'); requestAnimationFrame(follow); }
    const t = e.target.closest('[data-video],.rail,a,button,summary,input,[role=tab]'), kind = !t ? '' : t.matches('[data-video]') ? 'play' : t.matches('.rail') ? 'drag' : 'big';
    if (ring.dataset.k !== kind) { ring.dataset.k = kind; ring.textContent = kind === 'play' ? 'Play' : kind === 'drag' ? 'Scroll' : ''; } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { on = false; ring.classList.remove('on'); });
  const follow = () => { if (!on) return; rx += (x - rx) * .22; ry += (y - ry) * .22; ring.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`; requestAnimationFrame(follow); };
}

const box = $('#player'), video = $('video', box);

/* rails: they drift by themselves, and stop for a hand, a cursor, the keyboard or the Pause button */
$$('.railnav').forEach(nav => {
  const rail = nav.previousElementSibling, hold = $('[data-hold]', nav); let loop = 0, pos = 0, busy = 0, seen = false, over = false, held = reduced, last = 0;
  // The second copy of the row, which lets it loop, is made only when the row comes near: copied pictures load at once
  const twin = () => { if (!reduced && !$('[data-copy]', rail)) for (const li of [...rail.children]) { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.classList.add('seen'); c.dataset.copy = ''; $$('a,button', c).forEach(x => x.tabIndex = -1); rail.append(c); } };
  const size = () => { const c = $('[data-copy]', rail); loop = c ? c.offsetLeft - rail.firstElementChild.offsetLeft : 0; };
  const go = d => { busy = performance.now() + 1600; if (loop && d < 0 && rail.scrollLeft < rail.clientWidth * .7) rail.scrollLeft += loop; rail.scrollBy({ left: d * rail.clientWidth * .7, behavior: reduced ? 'auto' : 'smooth' }); };
  nav.addEventListener('click', e => { const b = e.target.closest('[data-rail]'); if (b) go(+b.dataset.rail); });
  rail.addEventListener('keydown', e => { if (e.target === rail && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); } });
  if (reduced) { hold.remove(); return; }
  hold.addEventListener('click', () => { held = !held; hold.setAttribute('aria-pressed', held); hold.textContent = held ? 'Play' : 'Pause'; });
  rail.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') over = true; }); rail.addEventListener('pointerleave', () => { over = false; });
  rail.addEventListener('wheel', () => { busy = performance.now() + 900; }, { passive: true });
  for (const n of ['touchstart', 'touchmove', 'touchend']) rail.addEventListener(n, () => { busy = performance.now() + 2200; }, { passive: true });
  const step = now => {
    if (!seen) return; requestAnimationFrame(step); const dt = Math.min(60, now - last); last = now;
    if (loop && rail.scrollLeft >= loop) { rail.scrollLeft -= loop; pos = rail.scrollLeft; }
    if (held || over || now < busy || rail.contains(document.activeElement) && document.activeElement.matches(':focus-visible') || box.open) { pos = rail.scrollLeft; return; }
    if (Math.abs(pos - rail.scrollLeft) > 3) pos = rail.scrollLeft; pos += dt * .042; rail.scrollLeft = pos;
  };
  new IntersectionObserver(([x]) => { const was = seen; seen = x.isIntersecting; if (seen && !was) { twin(); size(); last = performance.now(); requestAnimationFrame(step); } }).observe(rail);
  addEventListener('resize', size);
});

/* cities */
const tabs = $$('.ctabs [role=tab]'), pick = (t, focusIt) => { for (const x of tabs) { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; } if (focusIt) t.focus(); };
tabs.forEach((t, i) => { t.addEventListener('click', () => pick(t)); t.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } }); });

/* reel player */
document.addEventListener('click', e => { const b = e.target.closest('[data-video]'); if (b) { video.src = b.dataset.video; box.showModal(); video.play().catch(() => {}); } });
$('#close').addEventListener('click', () => box.close()); box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); });

/* menu */
const mb = $('#menuBtn'), menu = $('#menu'), setMenu = o => { menu.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Close' : 'Menu'; };
mb.addEventListener('click', () => setMenu(!menu.classList.contains('open'))); menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
