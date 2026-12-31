'use strict';
/* Blubb – Spielphysik. Feste Schritte von 1/120 s, kein DOM, kein WebGL. */
const BR = .5, GRAV = 18, MAXV = 9.6, STEP = 1 / 120;

function poseAt(c, t) {
  const m = c.m; if (!m) return;
  if (m.k === 'lin') {
    const u = (t / m.T) % 1;            // Halt – hin – Halt – zurück
    const s = u < .14 ? 0 : u < .5 ? smooth(.14, .5, u) : u < .64 ? 1 : 1 - smooth(.64, 1, u);
    c.u = s; c.c = mad(c.c0, m.d, s);
  } else if (m.k === 'spin') {
    const Q = rotY(m.w * t); c.R = mul3(Q, c.R0);
    if (m.pivot) c.c = add(m.pivot, app3(Q, m.off));
  } else if (m.k === 'sway') {
    c.R = mul3(c.R0, rotZ(Math.sin(t / m.T * TAU) * m.a));
    const up = c.R[1]; c.c = [c.c0[0] - up[0] * THICK, c.c0[1] + THICK - up[1] * THICK, c.c0[2] - up[2] * THICK];
  }
}

function hit(p, r, c) {
  const d = sub(p, c.c), l = tap3(c.R, d);
  let q, inside;
  if (c.type === 'box') {
    const h = c.h;
    if (Math.abs(l[0]) > h[0] + r || Math.abs(l[1]) > h[1] + r || Math.abs(l[2]) > h[2] + r) return null;
    q = [clamp(l[0], -h[0], h[0]), clamp(l[1], -h[1], h[1]), clamp(l[2], -h[2], h[2])];
  } else {
    const rho = Math.hypot(l[0], l[2]);
    if (rho > c.r + r || Math.abs(l[1]) > c.hh + r) return null;
    const k = rho > c.r ? c.r / rho : 1;
    q = [l[0] * k, clamp(l[1], -c.hh, c.hh), l[2] * k];
  }
  let n = sub(l, q), dist = len(n), depth;
  if (dist > 1e-6) { if (dist >= r) return null; n = mul(n, 1 / dist); depth = r - dist; }
  else { const h = c.type === 'box' ? c.h[1] : c.hh; n = [0, 1, 0]; depth = h - l[1] + r; }
  return { n: app3(c.R, n), depth, q: add(c.c, app3(c.R, q)), col: c };
}

function slideHit(p, r, s) {
  let bi = -1, bd = 1e9, bt = 0; const F = s.fr;
  for (let i = 0; i < F.length - 1; i++) {
    const a = F[i].p, e = sub(F[i + 1].p, a), w = sub(p, a), t = dot(w, e) / dot(e, e);
    if (t < -.0001 && i > 0 || t > 1.0001 && i < F.length - 2) { const tt = clamp(t, 0, 1), d = len(sub(w, mul(e, tt))); if (d < bd) { bd = d; bi = i; bt = tt; } continue; }
    if (t < 0 || t > 1) continue;
    const d = len(sub(w, mul(e, t))); if (d < bd) { bd = d; bi = i; bt = t; }
  }
  if (bi < 0 || bd > s.R + .6) return null;
  const A = F[bi], B = F[bi + 1], c = mix3(A.p, B.p, bt), T = norm(mix3(A.T, B.T, bt)), S = norm(cross(T, [0, 1, 0])), N = cross(S, T);
  let d = sub(p, c); d = mad(d, T, -dot(d, T));
  const x = dot(d, S), y = dot(d, N), dist = Math.hypot(x, y);
  const near = { s: lerp(A.s, B.s, bt), T, N, S, inside: dist < s.R + .1 };
  if (dist <= s.R - r || dist > s.R + .35) return { near };
  if (Math.abs(Math.atan2(x, -y)) > s.open) return { near };
  const n = mul(add(mul(S, x), mul(N, y)), -1 / dist);
  return { near, n, depth: dist - (s.R - r), q: mad(c, n, -s.R), slide: s, T };
}

class Sim {
  constructor(L) { this.L = L; this.events = []; this.t = 0; this.time = 0; this.cp = -1; this.water = 1; this.got = 0;
    L.drops.forEach((p, i) => { if (Array.isArray(p)) L.drops[i] = { p, got: false }; else p.got = false; });
    L.checks.forEach(c => c.on = false); this.spawn(); this.state = 'play'; this.falls = 0; }
  ev(k, o) { this.events.push(Object.assign({ k }, o)); }
  spawn() {
    const c = this.cp >= 0 ? { p: add(this.L.checks[this.cp].p, [0, .55, 0]), yaw: this.L.checks[this.cp].yaw } : this.L.start;
    this.p = c.p.slice(); this.v = [0, 0, 0]; this.yaw = c.yaw; this.R = ID3; this.w = [0, 0, 0];
    this.ground = null; this.air = 0; this.jb = 0; this.low = this.p[1]; this.rideCol = null; this.rideV = [0, 0, 0]; this.inFan = false; this.onSlide = null;
    this.state = 'play'; this.st = 0; this.jumped = false;
  }
  vel(c, q, dt) {           // Geschwindigkeit der Plattform am Punkt q
    if (!c.m) return [0, 0, 0];
    const l = tap3(c.R, sub(q, c.c)); return mul(sub(q, add(c.pc, app3(c.pR, l))), 1 / dt);
  }
  step(dt, inp) {
    const L = this.L; this.t += dt;
    for (const c of L.cols) if (c.m) { c.pc = c.c; c.pR = c.R; poseAt(c, this.t); }
    for (const b of L.bumpers) b.q *= Math.exp(-7 * dt);
    for (const b of L.springs) b.q *= Math.exp(-5 * dt);
    if (this.state === 'won') { this.st += dt; return; }
    if (this.state === 'dry') { this.st += dt; if (this.st > 1.7) { this.water = .6; this.spawn(); this.ev('respawn'); } return; }
    if (!this.go && (Math.hypot(inp.x, inp.z) > .05 || inp.jump)) this.go = true;
    if (this.go) this.time += dt;
    if (this.state === 'fall') {
      this.st += dt; this.v[1] -= GRAV * dt; this.p = mad(this.p, this.v, dt);
      if (!this.wet && this.p[1] < L.sea) { this.wet = true; this.ev('splash', { p: [this.p[0], L.sea, this.p[2]], v: 14 }); }
      if (this.st > 1.05 || this.wet && this.st > .5) { this.spawn(); this.water = Math.max(this.water, .35); this.ev('respawn'); }
      return;
    }
    if (this.go) this.water -= dt / L.dry;
    if (this.water <= 0) { this.water = 0; this.state = 'dry'; this.st = 0; this.ev('dry'); return; }

    let v = this.v; const g = this.ground;
    /* mitfahren */
    if (g && g.col && g.col.m) {
      const cv = this.vel(g.col, mad(this.p, g.n, -BR), dt);
      if (this.rideCol === g.col) v = add(v, sub(cv, this.rideV));
      this.rideCol = g.col; this.rideV = cv;
    } else { this.rideCol = null; this.rideV = [0, 0, 0]; }
    const ref = this.rideV, n = g ? g.n : [0, 1, 0];

    /* lenken */
    const wl = Math.min(1, Math.hypot(inp.x, inp.z));
    if (wl > .05) {
      let w = [inp.x, 0, inp.z]; w = norm(mad(w, n, -dot(w, n)));
      const rel = sub(v, ref), par = dot(rel, w), a = (g ? (par < 0 ? 26 : 15) : 9) * wl, lim = MAXV * wl;
      if (par < lim) v = mad(v, w, Math.min(a * dt, lim - par));
      if (g) { const t2 = mad(rel, n, -dot(rel, n)), side = mad(t2, w, -dot(t2, w)); v = mad(v, side, -(1 - Math.exp(-(g.slide ? .3 : 1.7) * dt))); }
    } else if (g && !g.slide) { const rel = sub(v, ref), t2 = mad(rel, n, -dot(rel, n)); v = mad(v, t2, -(1 - Math.exp(-1.7 * dt))); }
    const hs = Math.hypot(v[0], v[2]);
    if (hs > MAXV + 1 && !(g && g.slide)) { const k = Math.exp(-.55 * dt); v = [v[0] * k, v[1], v[2] * k]; }
    v = [v[0], v[1] - GRAV * dt, v[2]];

    /* Wasserströmung in der Rutsche */
    if (g && g.slide) { const along = dot(v, g.T), f = g.slide.flow; v = mad(v, g.T, (along < f ? 13 : -4) * dt); }

    /* Aufwind */
    this.inFan = false;
    for (const f of L.fans) {
      const dx = this.p[0] - f.p[0], dz = this.p[2] - f.p[2], dy = this.p[1] - f.p[1];
      if (dx * dx + dz * dz < (f.r + .25) ** 2 && dy > 0 && dy < f.h + 2.4) {
        const want = clamp((f.h + 1.35 - dy) * 3, -1.5, 6.8);
        v[1] += (want - v[1]) * Math.min(1, 7 * dt) + GRAV * dt * .85; this.inFan = true; this.low = this.p[1];
      }
    }
    /* Sprung */
    this.jb = inp.jump ? .13 : this.jb - dt; inp.jump = false;
    if (this.jb > 0 && this.air < .1 && !this.jumped) {
      const slope = g && g.slide ? 5.4 : 7.5; v = [v[0], Math.max(v[1], ref[1]) + slope, v[2]];
      this.jb = 0; this.jumped = true; this.air = .2; this.ev('jump', { p: this.p.slice() });
    }

    let p = mad(this.p, v, dt), ground = null; this.onSlide = null;
    /* Kontakte: immer den tiefsten zuerst lösen, dann rollt die Kugel sauber über Fugen */
    for (let it = 0; it < 6; it++) {
      let best = null;
      for (const c of L.cols) { const h = hit(p, BR, c); if (h && (!best || h.depth > best.depth)) best = h; }
      for (const s of L.slides) { const h = slideHit(p, BR, s); if (h) { if (h.near.inside) this.onSlide = h.near; if (h.n && (!best || h.depth > best.depth)) best = h; } }
      if (!best || best.depth < 1e-5) break;
      p = mad(p, best.n, best.depth);
      const cv = best.col ? this.vel(best.col, best.q, dt) : [0, 0, 0], vn = dot(sub(v, cv), best.n);
      if (vn < 0) {
        const e = vn < -2.4 && !best.slide ? .3 : 0; v = mad(v, best.n, -(1 + e) * vn);
        if (vn < -1.6) this.ev('hit', { v: -vn, p: best.q, soft: best.col && best.col.style === 'grass' });
      }
      if (best.n[1] > .45 || best.slide) ground = best;
    }
    for (const b of L.bumpers) {
      const d = sub(p, b.p), l = len(d);
      if (l < BR + b.r) {
        const nn = norm([d[0], d[1] * .3, d[2]]); p = mad(b.p, mul(d, 1 / l), BR + b.r + .001);
        const vn = dot(v, nn); if (vn < 8.5) v = mad(v, nn, 8.5 - vn); b.q = 1; this.ev('bump', { p: mad(b.p, nn, b.r) });
      }
    }
    if (ground) { if (this.air > .25) this.ev('land', { p: ground.q }); this.air = 0; this.low = p[1]; if (v[1] < 2) this.jumped = false; }
    else this.air += dt;
    this.ground = ground;

    if (ground) for (const s of L.springs) {
      if (Math.hypot(p[0] - s.p[0], p[2] - s.p[2]) < s.r && Math.abs(p[1] - BR - s.p[1]) < .3 && v[1] < 3) { v[1] = s.v; s.q = 1; this.jumped = true; this.air = .2; this.ground = null; this.ev('spring', { p: s.p }); }
    }
    this.boosting = false;
    for (const b of L.boosts) {
      const l = tap3(b.R, sub(p, b.p));
      if (Math.abs(l[0]) < b.h && Math.abs(l[2]) < 1.3 && l[1] < .8 && l[1] > 0) { const s = dot(v, b.dir); if (s < 15) v = mad(v, b.dir, Math.min(85 * dt, 15 - s)); this.boosting = true; if (!b.on) this.ev('boost', { p }); b.on = true; } else b.on = false;
    }
    /* Rollen sichtbar machen */
    if (this.ground) this.w = mul(cross(n, sub(v, ref)), 1 / BR); else this.w = mul(this.w, Math.exp(-.3 * dt));
    const wl2 = len(this.w); if (wl2 > .01) this.R = ortho3(mul3(axisRot(mul(this.w, 1 / wl2), wl2 * dt), this.R));
    this.p = p; this.v = v;

    for (const d of L.drops) if (!d.got && len(sub(p, d.p)) < .98) { d.got = true; this.got++; this.water = Math.min(1, this.water + .045); this.ev('drop', { p: d.p, n: this.got }); }
    L.checks.forEach((c, i) => { if (!c.on && i > this.cp && Math.hypot(p[0] - c.p[0], p[2] - c.p[2]) < 2 && Math.abs(p[1] - c.p[1]) < 3) { c.on = true; this.cp = i; this.water = Math.min(1, this.water + .3); this.ev('check', { p: c.p }); } });
    if (!L.goal) return; const G = L.goal.p;
    if (Math.hypot(p[0] - G[0], p[2] - G[2]) < 1.55 && Math.abs(p[1] - G[1]) < 1.3) { this.state = 'won'; this.st = 0; this.winP = p.slice(); this.ev('win', { p: G }); return; }
    if (p[1] < this.low - 8 || p[1] < L.sea + .3) { this.state = 'fall'; this.st = 0; this.wet = false; this.falls++; this.ev('fall'); }
  }
}

/* Testfahrer: rollt die Wegpunkte ab. Prüft, dass jedes Level schaffbar ist. */
class Bot {
  constructor(sim) { this.s = sim; this.i = 0; this.cp = -1; this.hold = 0; this.wpOfCp = {}; }
  input() {
    const s = this.s, W = s.L.wp, out = { x: 0, z: 0, jump: false };
    if (s.state !== 'play') { this.dead = true; return out; }
    if (this.dead) {     // nach Neustart: nächsten Wegpunkt ab Checkpoint suchen
      this.dead = false; let b = 0, bd = 1e9; W.forEach((w, i) => { if (!w.p) return; const d = len(sub(w.p, s.p)); if (d < bd) { bd = d; b = i; } }); this.i = b;
    }
    const w = W[this.i]; if (!w) return out;
    const tgt = w.ride ? add(w.ride.c, [0, THICK, 0]) : w.p, d = sub(tgt, s.p), hd = Math.hypot(d[0], d[2]);
    const next = () => { this.i++; };
    let sp = Math.min(w.v || 6, 2 + hd * 2.2);
    if (w.slide) { sp = 12; if (hd < 2.6 || dot(s.v, d) < 0) next(); }
    else if (w.wait) { sp = Math.min(5, hd * 2); if (hd < .9 && w.wait.u < .02 && (s.t / w.wait.m.T) % 1 < .07) next(); }
    else if (w.ride) { sp = Math.min(5, hd * 2.4); if (w.ride.u > .985 && hd < 1.4) next(); }
    else if (w.fan) { sp = Math.min(4, hd * 2.4); if (s.p[1] > w.fan + .75) next(); }
    else if (w.jump) { sp = w.v; if (hd < .75) { out.jump = true; next(); } }
    else if (w.goal) sp = 4;
    else if (hd < (w.mid ? 1.1 : .9)) next();
    if (s.air > .15 && !s.inFan && !w.fan) sp = 9;
    const rel = sub(s.v, s.rideV), ux = d[0] / (hd || 1), uz = d[2] / (hd || 1);
    let ax = (ux * sp - rel[0]) * .5, az = (uz * sp - rel[2]) * .5; const l = Math.hypot(ax, az); if (l > 1) { ax /= l; az /= l; }
    out.x = ax; out.z = az; return out;
  }
}
function botRun(i, max = 200) {
  const L = buildLevel(i), s = new Sim(L), b = new Bot(s), log = [];
  while (s.t < max && s.state !== 'won') { const inp = b.input(); s.step(STEP, inp); for (const e of s.events) if (e.k === 'fall' || e.k === 'dry') log.push(e.k + '@wp' + b.i + '/' + L.wp.length + ' ' + s.p.map(x => x.toFixed(1))); s.events.length = 0; }
  return { level: LEVELS[i].name, won: s.state === 'won', time: +s.time.toFixed(1), falls: s.falls, drops: s.got + '/' + L.drops.length, wp: b.i + '/' + L.wp.length, water: +s.water.toFixed(2), log: log.slice(0, 6) };
}
