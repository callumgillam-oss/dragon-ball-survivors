/* =====================================================================
   DRAGON BALL SURVIVORS — PLAYTEST PASS 5 (2026-11-28)
   Levels 2 and 3 fell on the first or second try and their bosses were "kite simulators".
   · Level 2 mobs: fewer early on, tougher late.
   · Level 2-4 bosses (and Endless, which reuses them): lunge at you when you kite, lead their volleys,
     hit harder, and get enraged if a fight drags on.
   · Dragon Balls: the spawn timer runs 15% slower on every level.
   Level 1 is untouched (its bosses are keyed out below).
   ===================================================================== */
'use strict';

/* ---------- Level 2 mobs ---------- */
// Regular spawns are thinned 40% at the start, easing to none by 5:00 (walls, rings and boss summons are untouched);
// mob health grows an extra 50% between 2:00 and 8:00.
{ const _p = pickE; pickE = function () { if (S.stage == 2 && !S.endless) S._pk2 = 1; return _p(); }; }
{ const _s = spawnE; spawnE = function (k) {
    if (S._pk2) { S._pk2 = 0; if (S.stage == 2 && Math.random() < .4 * Math.max(0, 1 - S.t / 300)) return; }
    return _s(k); }; }
{ const _h = DIFF.hp; DIFF.hp = t => _h(t) * (S.stage == 2 && !S.endless ? 1 + .5 * Math.max(0, Math.min(1, (t - 120) / 360)) : 1); }

/* ---------- Dragon Balls ---------- */
{ const _b = spawnBall; spawnBall = function () { _b(); S.dbT *= 1.15; }; }

/* ---------- bosses that hunt you ---------- */
const B12 = Object.assign({ rec: 1, bur: 1, jei: 1, gul: 1, gin: 1, fr1: 1, fr2: 1, fr3: 1 }, L3BOSS, L4BOSS);
delete B12.pui;   // Pui Pui's gravity already makes him a real fight (playtest 2026-11-28): he stays as he was
// bosses with no dash, teleport or grip of their own also lunge on a timer, not only when you run
const B12LUNGE = { jei: 1, gul: 1, fr1: 1, fr2: 1, fr3: 1, a19: 1, a18: 1, a16: 1, ce1: 1, ce3: 1, bu1: 1, dab: 1 };
// (B12E is set while b12 runs too, so its own ring and lunge hit get the same scaling)
const B12SPD = 1.1, B12RAGE = 70;
// boss damage +15% (Level 4 +10%: its bosses already got +80% health in bal5.js)
const b12m = () => !B12E ? 1 : L4BOSS[B12E.k] ? 1.1 : 1.15;
let B12E = null;   // the boss whose AI is running (its shots, zones and hits are scaled)
const b12busy = e => e.cw > 0 || e.dash > 0 || e.boomT > 0 || e.fx > 0 || e.exh > 0 || e.abs > 0 || e.gw > 0 || e.bs > 0 || e.inv > 0 || S.pb;
const pSpd = () => 135 * (1 + .104 * S.pe.spd + UPL('spd') * META.spd) * (S.ssj ? 1.3 : 1);
{ const _h = hurtP; hurtP = function (d) { _h(d * b12m()); }; }
{ const _z = zone; zone = function (x, y, r, t, d, sl) { _z(x, y, r, t, d * b12m(), sl); }; }
{ const _l = lane; lane = function (x, y, a, len, w, t, d, pal) { _l(x, y, a, len, w, t, d * b12m(), pal); }; }
{ const _r = ring; ring = function (e, n, sp, g, dmg) { _r(e, n, sp, g, dmg * b12m()); }; }
// volleys aim 30% of the way to where you are heading, so running in a straight line stops working
{ const _f = fan; fan = function (e, n, sp, g, dmg, sp2) {
    if (!B12E) return _f(e, n, sp, g, dmg, sp2);
    const P0 = S.p, lt = Math.hypot(P0.x - e.x, P0.y - e.y) / sp * .3 * pSpd() * (P0.mag || 0);
    S.p = { x: P0.x + (S.mvx || 0) * lt, y: P0.y + (S.mvy || 0) * lt };
    try { _f(e, n, sp, g, dmg * b12m(), sp2); } finally { S.p = P0; }
  }; }
/* ---------- signature mechanics (one per boss that had none; Pui Pui's gravity is the model) ---------- */
const inLane = (l, x, y, pad) => { const c = Math.cos(l.a), s = Math.sin(l.a), dx = x - l.x, dy = y - l.y, al = dx * c + dy * s; return al > -10 && al < l.len && Math.abs(-dx * s + dy * c) < l.w / 2 + pad; };
const cageR = (c, t) => t < .6 ? c.R : c.R * Math.max(.08, 1 - (t - .6) / 2.4);   // 0.6 s warning, then it closes over 2.4 s
const angD = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const inGap = (c, x, y) => angD(Math.atan2(y - c.y, x - c.x), c.g) < c.gw;
const B12X = {
  // Burter: PURPLE COMET. A ring of comet trail closes in on you; only the gap between the green markers is safe.
  // (radius fits the screen: a portrait phone sees about 450 world units across)
  bur(e, dt) { e.pcT = (e.pcT ?? 8) - dt;
    if (e.pcT <= 0 && !S.comet) { e.pcT = e.rage ? 9 : 12; S.comet = { x: S.p.x, y: S.p.y, R: Math.min(300, Math.min(W, H) / 2 - 20), t: 0, g: Math.random() * 6.283, gw: .36 }; ban('PURPLE COMET! ESCAPE THROUGH THE GAP!'); sfxPlay('bosscharge'); } },
  // Captain Ginyu: BODY CHANGE. A slow beam; if it catches you, your controls are reversed for 4 s.
  gin(e, dt) { e.bcT = (e.bcT ?? 5) - dt;
    if (e.bcT <= 0 && !(S.swap > 0) && !S.bcl) { e.bcT = e.rage ? 7 : 9.5; lane(e.x, e.y, Math.atan2(S.p.y - e.y, S.p.x - e.x), 1000, 46, 1, 0, 'pu'); S.bcl = S.lns[S.lns.length - 1]; ban('BODY CHANGE!'); sfxPlay('charge'); } },
  // Dr. Gero: ENERGY ABSORPTION. Locks on, then drags you toward him and drains you into his own health. Run against it.
  a20(e, dt) { e.grT = (e.grT ?? 6) - dt;
    if (e.grT <= 0 && !S.grip && Math.hypot(S.p.x - e.x, S.p.y - e.y) < 520) { e.grT = e.rage ? 8 : 10.5; S.grip = { e, w: .8, t: 2.6 }; ban('DR. GERO IS ABSORBING YOUR ENERGY! PULL AWAY!'); sfxPlay('absorb'); } }
};
// Frieza's final form tears Namek apart: the middle Death Beam of each volley leaves a burning fissure that slows you
{ const _l = lane; lane = function (x, y, a, len, w, t, d, pal) { _l(x, y, a, len, w, t, d, pal);
    if (!(B12E && B12E.k == 'fr3' && d > 0)) return; if (S.fisV !== S.t) { S.fisV = S.t; S.fisN = 0; }
    if (S.fisN++ == 1) S.lns[S.lns.length - 1].fis = 1; }; }
{ const _u = update; update = function (dt) {
    if (S.mode != 'play') return _u(dt);
    const p = S.p, x0 = p.x, y0 = p.y, r = _u(dt);
    if (S.mode != 'play') return r;
    if (S.swap > 0) { S.swap -= dt; p.x = 2 * x0 - p.x; p.y = 2 * y0 - p.y; }   // body change: you move the opposite way
    if (S.bcl) { const l = S.bcl;
      if (l.on > 0) { S.bcl = null; if (!(S.inv > 0) && inLane(l, p.x, p.y, 8)) { S.swap = 4; ban('BODY CHANGE! YOUR CONTROLS ARE REVERSED!'); sfxPlay('tele'); kick(8); } }
      else if (!S.lns.includes(l)) S.bcl = null; }
    const c = S.comet;
    if (c) { const d = Math.hypot(p.x - c.x, p.y - c.y), r0 = cageR(c, c.t); c.t += dt; const r1 = cageR(c, c.t);
      if (!c.hit && r1 < r0 && d <= r0 + 10 && d >= r1 - 10 && !inGap(c, p.x, p.y) && !(S.inv > 0)) {
        c.hit = 1; B12E = { k: 'bur' }; try { bossHurt(20); } finally { B12E = null; } S.slow = Math.max(S.slow || 0, .6); kick(10); }
      if (c.t > 3) S.comet = null; }
    const g = S.grip;
    if (g) { const e = g.e;
      if (e.dead || !S.en.includes(e)) S.grip = null;
      else if (g.w > 0) g.w -= dt;
      else { g.t -= dt; const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d > e.r + 20) { p.x += dx / d * 90 * dt; p.y += dy / d * 90 * dt; }
        g.dr = (g.dr || 0) + dt; if (g.dr >= .5) { g.dr = 0; p.hp = Math.max(1, p.hp - 2.5); e.hp = Math.min(e.max, e.hp + e.max * .0075); }   // a steady drain (ignores hit i-frames, never kills) that heals him
        if (g.t <= 0) S.grip = null; } }
    for (const l of S.lns || []) if (l.fis && l.on > 0 && !l.fd) { l.fd = 1; (S.fis || (S.fis = [])).push({ x: l.x, y: l.y, a: l.a, len: 560, w: 30, t: 5.5, T: 5.5 }); }
    if (S.fis) { let on = 0; for (const f of S.fis) { f.t -= dt; if (inLane(f, p.x, p.y, 4)) on = 1; }
      if (on) { S.slow = Math.max(S.slow || 0, .12); S.fsT = (S.fsT || 0) - dt; if (S.fsT <= 0) { S.fsT = .4; hurtP(6); } }
      S.fis = S.fis.filter(f => f.t > 0); }
    return r;
  }; }
function drawB12(cx, cy, t) {
  for (const f of S.fis || []) { const a = Math.min(1, f.t / .6, (f.T - f.t) / .2);
    ctx.save(); ctx.translate(f.x - cx, f.y - cy); ctx.rotate(f.a); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(40,10,0,.7)'; ctx.fillRect(0, -f.w / 2, f.len, f.w);
    ctx.strokeStyle = 'rgba(255,' + (140 + 60 * Math.sin(t * 9) | 0) + ',40,.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0);
    for (let x = 28; x <= f.len; x += 28) ctx.lineTo(x, Math.sin(x * .13 + f.a * 9) * f.w * .3);
    ctx.stroke(); ctx.restore(); }
  const c = S.comet;
  if (c) { const R = cageR(c, c.t), x = c.x - cx, y = c.y - cy, warn = c.t < .6, a0 = c.g + c.gw, a1 = c.g - c.gw + 6.283;
    ctx.save(); ctx.lineCap = 'round';
    if (!warn) { ctx.strokeStyle = 'rgba(15,20,60,.65)'; ctx.lineWidth = 15; ctx.beginPath(); ctx.arc(x, y, R, a0, a1); ctx.stroke(); }
    ctx.lineWidth = warn ? 4 : 9; ctx.strokeStyle = warn ? 'rgba(120,170,255,' + (.5 + .4 * Math.sin(t * 30)) + ')' : 'rgba(90,140,255,1)';
    ctx.setLineDash(warn ? [12, 8] : []); ctx.beginPath(); ctx.arc(x, y, R, a0, a1); ctx.stroke(); ctx.setLineDash([]);
    if (!warn) { ctx.strokeStyle = '#eef4ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R, a0, a1); ctx.stroke(); }
    ctx.fillStyle = '#5dff86'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;   // the gap's two edges
    for (const q of [a0, a1]) { ctx.beginPath(); ctx.arc(x + Math.cos(q) * R, y + Math.sin(q) * R, 10, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore(); }
  const g = S.grip;
  if (g && !g.e.dead) { const ex = g.e.x - cx, ey = g.e.y - cy, px = S.p.x - cx, py = S.p.y - cy, on = !(g.w > 0);
    ctx.save(); ctx.strokeStyle = on ? 'rgba(120,255,120,.85)' : 'rgba(140,255,140,' + (.3 + .3 * Math.sin(t * 30)) + ')'; ctx.lineWidth = on ? 5 : 2; ctx.setLineDash(on ? [] : [10, 8]);
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(px, py); ctx.stroke(); ctx.setLineDash([]);
    if (on) { ctx.fillStyle = 'rgba(210,255,210,.9)'; for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i / 5) % 1; ctx.beginPath(); ctx.arc(px + (ex - px) * u, py + (ey - py) * u, 4, 0, 7); ctx.fill(); } }
    ctx.restore(); }
  if (S.swap > 0) { const x = S.p.x - cx, y = S.p.y - cy;
    ctx.save(); ctx.strokeStyle = 'rgba(200,120,255,.9)'; ctx.lineWidth = 2.5; for (const s of [0, 3.14]) { ctx.beginPath(); ctx.arc(x, y, 30, t * 4 + s, t * 4 + s + 2.2); ctx.stroke(); }
    ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e6c8ff'; ctx.fillText('REVERSED ' + Math.ceil(S.swap), x, y - 36); ctx.restore(); }
}
// drawNewB runs in additive ('lighter') mode, which washes hazards out: draw these in normal mode
{ const _d = drawNewB; drawNewB = function (cx, cy, t) { ctx.save(); NM(); try { drawB12(cx, cy, t); } finally { ctx.restore(); } _d(cx, cy, t); }; }

function b12(e, dt) {
  const p = S.p, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
  if (!e.b12) { e.b12 = 1; e.spd *= B12SPD; e.age = 0; e.far = 0; e.gcT = 3 + Math.random() * 2; }
  e.age += dt;
  if (!e.rage && e.age > B12RAGE) { e.rage = 1; e.spd *= 1.15; ban((TYPES[e.k].n + ' is enraged!').toUpperCase()); sfxPlay('roar'); kick(10); ring(e, 16, 190, 'or', 12); }
  if (e.rage) for (const f of ['tm', 't3', 't4', 't5', 't6', 'db', 'dbb']) if (typeof e[f] == 'number' && e[f] > 0) e[f] -= dt * .35;   // attacks come 35% faster
  // lunge: a red lane warns for 0.6 s, then the boss crosses it fast and hits whatever is in the way
  if (e.gcW > 0) { e.gcW -= dt; if (e.gcW <= 0) { e.gcD = .45; sfxPlay('dash'); } return; }
  if (e.gcD > 0) { e.gcD -= dt; e.x += e.gcx * 600 * dt; e.y += e.gcy * 600 * dt;
    if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + 14 && !(e.gcH > S.t)) { e.gcH = S.t + .6; bossHurt(24); kick(12); } return; }
  e.far = d > 300 ? e.far + dt : 0; e.gcT -= dt;
  if (e.gcT <= 0 && !b12busy(e) && (e.far > 1.2 || B12LUNGE[e.k] && d > 170)) {
    e.gcT = e.rage ? 4.5 : 6.5; e.gcW = .6; e.gcx = dx / d; e.gcy = dy / d; S.b12n = (S.b12n || 0) + 1;
    lane(e.x, e.y, Math.atan2(dy, dx), Math.min(600 * .45 + 60, d + 120), e.r * 2 + 18, .6, 0, 'or'); sfxPlay('charge');
  }
}
for (const k in B12) { const _a = AI[k]; if (!_a) continue;
  AI[k] = function (e, dt) {
    if (e.gcW > 0 || e.gcD > 0) { B12E = e; try { b12(e, dt); } finally { B12E = null; } return; }   // mid-lunge: nothing else
    B12E = e; try { _a(e, dt); if (B12X[k]) B12X[k](e, dt); b12(e, dt); } finally { B12E = null; }
  }; }
// an enraged boss burns red
{ const _ba = bossAura; bossAura = function (e, x, y) {
    if (!e.rage || !BAURA[e.k]) return _ba(e, x, y);
    const c = BAURA[e.k]; BAURA[e.k] = '255,60,40'; try { _ba(e, x, y); } finally { BAURA[e.k] = c; } }; }
