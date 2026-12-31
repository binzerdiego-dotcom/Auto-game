'use strict';
/* Blubb – Welten und Level. Ein kleiner "Schildkröten"-Baukasten: der Cursor läuft
   vorwärts und legt Plattformen, Rutschen, Aufwinde usw. ab. Maße in Metern. */
const THICK = .4;            // halbe Plattformdicke

const WORLDS = [
  { id: 'tau', name: 'Morgentau', line: 'Wiesen, Windräder, frische Luft', zen: '#0b62cc', mid: '#3fa9f2', hor: '#d3f1ff',
    sun: [.42, .66, -.62], sunCol: [1.42, 1.32, 1.12], ambS: [.36, .50, .68], ambG: [.24, .33, .26],
    watD: '#0573b4', watS: '#3fe0dc', gA: '#86d420', gB: '#54b814', body: '#ffffff', body2: '#8fd62e', accent: '#a8f03c',
    cloud: 1, night: 0, rainbow: 0 },
  { id: 'glas', name: 'Glasstadt', line: 'Glasstege, Aufwinde, Rohrpost', zen: '#0a78c8', mid: '#45c3ea', hor: '#e4fbff',
    sun: [-.5, .72, -.5], sunCol: [1.36, 1.30, 1.18], ambS: [.38, .53, .66], ambG: [.27, .38, .42],
    watD: '#0a8fc2', watS: '#6ff0e2', gA: '#b4ea3a', gB: '#86d41c', body: '#ffffff', body2: '#36c6ea', accent: '#5fe6ff',
    cloud: .8, night: 0, rainbow: 1 },
  { id: 'polar', name: 'Polarlicht', line: 'Nachthimmel, Leuchtkanten, lange Rutschen', zen: '#01071e', mid: '#04264e', hor: '#0a6a86',
    sun: [.35, .7, -.55], sunCol: [.62, .82, 1.15], ambS: [.16, .34, .52], ambG: [.05, .20, .24],
    watD: '#021a44', watS: '#0b78a8', gA: '#0c9488', gB: '#065a70', body: '#0a1626', body2: '#0aa6c0', accent: '#38f6e0',
    cloud: 0, night: 1, rainbow: 0 }
];

class Builder {
  constructor(meta) {
    this.pos = [0, 0, 0]; this.yaw = 0; this.style = 'grass';
    this.L = Object.assign({ cols: [], slides: [], drops: [], fans: [], boosts: [], springs: [], bumpers: [], checks: [], wp: [] }, meta);
  }
  get f() { return [-Math.sin(this.yaw), 0, -Math.cos(this.yaw)]; }
  get r() { return [Math.cos(this.yaw), 0, -Math.sin(this.yaw)]; }
  at(f, s = 0, u = 0) { return add(this.pos, add(add(mul(this.f, f), mul(this.r, s)), [0, u, 0])); }
  adv(f, s = 0, u = 0) { this.pos = this.at(f, s, u); return this; }
  turn(d) { this.yaw -= d * RAD; return this; }
  mat(s) { this.style = s; return this; }
  col(o) { const c = Object.assign({ style: this.style }, o); c.c0 = c.c; c.R0 = c.R; this.L.cols.push(c); return c; }
  wp(p, o) { const w = Object.assign({ p }, o); this.L.wp.push(w); return w; }

  items(l, w, dy, o) {
    const P = (t, s = 0, u = .62) => { const q = this.at(t * l, s); q[1] += dy * t + u; return q; };
    const L = this.L;
    if (o.row) for (let i = 0; i < o.row; i++) L.drops.push(P((i + .5) / o.row));
    if (o.zig) for (let i = 0; i < o.zig; i++) L.drops.push(P((i + .5) / o.zig, (i % 2 ? 1 : -1) * w * .27));
    if (o.d) for (const [t, s, u] of o.d) L.drops.push(P(t, s, u || .62));
    const dir = norm(add(mul(this.f, l), [0, dy, 0]));
    if (o.boost != null) L.boosts.push({ p: P(o.boost, 0, .03), yaw: this.yaw, R: mul3(rotY(this.yaw), rotX(Math.atan2(dy, l))), dir, h: Math.min(w * .42, 1.3) });
    if (o.spring != null) { L.springs.push({ p: P(o.spring, 0, 0), v: o.v || 12, r: 1.05, q: 0 }); this.spr = { v: o.v || 12, x: (1 - o.spring) * l }; }
    if (o.bump) for (const [t, s] of o.bump) L.bumpers.push({ p: P(t, s, .5), r: .68, q: 0 });
    if (o.rail) for (const s of [-1, 1]) {
      const R = mul3(rotY(this.yaw), rotX(Math.atan2(dy, l)));
      this.col({ type: 'box', c: P(.5, s * (w / 2 - .09), .2), h: [.09, .24, Math.hypot(l, dy) / 2 - .05], R, style: 'rail' });
    }
  }
  /* gerade Plattform */
  p(w, l, o = {}) {
    const m = o.sway ? { k: 'sway', a: o.sway * RAD, T: o.T || 5 } : null;
    this.col({ type: 'box', c: this.at(l / 2, 0, -THICK), h: [w / 2, THICK, l / 2], R: rotY(this.yaw), m });
    this.items(l, w, 0, o);
    if (l > 4) this.wp(this.at(1.2)); this.wp(this.at(o.spring != null ? o.spring * l : l - 1));
    return this.adv(l);
  }
  ramp(w, l, dy, o = {}) {
    const R = mul3(rotY(this.yaw), rotX(Math.atan2(dy, l)));
    this.col({ type: 'box', c: mad(this.at(l / 2, 0, dy / 2), R[1], -THICK), h: [w / 2, THICK, Math.hypot(l, dy) / 2], R });
    this.items(l, w, dy, o);
    this.wp(this.at(.8, 0, dy * .1)); this.wp(this.at(l - .4, 0, dy));
    return this.adv(l, 0, dy);
  }
  /* runde Scheibe; dreht den Kurs in der Mitte */
  disc(R, turn = 0, o = {}) {
    const c = this.at(R * .86);
    this.col({ type: 'cyl', c: add(c, [0, -THICK, 0]), r: R, hh: THICK, R: rotY(this.yaw), m: o.spin ? { k: 'spin', w: o.spin } : null });
    if (o.sweep) {
      const off = [R * .46, .42, 0];
      this.col({ type: 'box', c: add(c, off), h: [R * .42, .2, .15], R: ID3, style: 'sweep', m: { k: 'spin', w: o.sweep, pivot: c, off } });
    }
    this.wp(c, { mid: 1 });
    if (o.ring) for (let i = 0; i < o.ring; i++) { const a = i / o.ring * TAU; this.L.drops.push(add(c, [Math.cos(a) * R * .62, .62, Math.sin(a) * R * .62])); }
    const e = this.yaw; this.pos = c; this.turn(turn);
    this.last = { c, inYaw: e, outYaw: this.yaw };
    return this.adv(R * .86);
  }
  begin() {
    const c = this.pos.slice();
    this.col({ type: 'cyl', c: add(c, [0, -THICK, 0]), r: 4, hh: THICK, R: rotY(this.yaw) });
    this.L.start = { p: add(c, [0, .55, 0]), yaw: this.yaw };
    return this.adv(4 * .86);
  }
  check(turn = 0) {
    this.disc(3.4, turn);
    this.L.checks.push({ p: this.last.c, yaw: this.last.outYaw, inYaw: this.last.inYaw });
    return this;
  }
  goal() {
    const c = this.at(4.6 * .86);
    this.col({ type: 'cyl', c: add(c, [0, -THICK, 0]), r: 4.6, hh: THICK, R: rotY(this.yaw), goal: 1 });
    this.L.goal = { p: c, yaw: this.yaw }; this.wp(c, { goal: 1 });
    return this.done();
  }
  gap(d, dy = 0, o = {}) {
    if (o.arc && (o.free || o.fast)) {        // Tropfen genau auf der Flugbahn
      const v = o.free ? this.spr.v : 7.5, x0 = o.free ? -this.spr.x : -.4, T = (v + Math.sqrt(v * v - 36 * dy)) / 18, sp = o.free ? (d + 1.8 - x0) / T : 13;
      for (let i = 1; i <= o.arc; i++) { const t = T * (i / (o.arc + 1)) * .94; this.L.drops.push(this.at(x0 + sp * t, 0, .5 + v * t - 9 * t * t)); }
    } else if (o.arc) for (let i = 1; i <= o.arc; i++) { const t = i / (o.arc + 1), q = this.at(d * t, 0, dy * t + .7 + Math.sin(t * Math.PI) * 1.15); this.L.drops.push(q); }
    const w = this.L.wp[this.L.wp.length - 1];
    if (!o.free) { w.p = this.at(-.35); w.jump = 1; w.v = clamp(d / .62, 5.5, 9); }
    return this.adv(d, 0, dy);
  }
  ferry(w, l, d, T = 9) {
    const g = .3, D = add(add(mul(this.f, d[0]), mul(this.r, d[1])), [0, d[2], 0]);
    const last = this.L.wp[this.L.wp.length - 1];
    const c = this.col({ type: 'box', c: this.at(g + l / 2, 0, -THICK), h: [w / 2, THICK, l / 2], R: rotY(this.yaw), m: { k: 'lin', d: D, T } });
    last.wait = c;
    this.wp(null, { ride: c });
    return this.adv(g + l + d[0] + g, d[1], d[2]);
  }
  slide(pts, o = {}) {
    const R = o.R || 1.6, P = pts.map(q => this.at(q[0], q[1], q[2] + R - .04));
    const pts2 = [], n = P.length;
    const g = i => i < 0 ? sub(mul(P[0], 2), P[1]) : i >= n ? sub(mul(P[n - 1], 2), P[n - 2]) : P[i];
    for (let i = 0; i < n - 1; i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), k = Math.max(3, Math.round(len(sub(c, b)) / .55));
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t;
        pts2.push([0, 1, 2].map(x => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t2 + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t3)));
      }
    }
    pts2.push(P[n - 1]);
    const fr = pts2.map((p, i) => {
      const T = norm(sub(pts2[Math.min(i + 1, pts2.length - 1)], pts2[Math.max(i - 1, 0)]));
      const S = norm(cross(T, [0, 1, 0]));
      return { p, T, S, N: cross(S, T) };
    });
    let len_ = 0; fr[0].s = 0; for (let i = 1; i < fr.length; i++) fr[i].s = len_ += len(sub(fr[i].p, fr[i - 1].p));
    const s = { fr, R, open: o.closed ? Math.PI : 1.75, closed: !!o.closed, flow: o.flow || 13, len: len_ };
    this.L.slides.push(s);
    const nD = o.drops || 0;
    for (let i = 0; i < nD; i++) { const q = fr[Math.floor((i + 1) / (nD + 1) * (fr.length - 1))]; this.L.drops.push(add(mad(q.p, q.N, -R + .7), mul(q.S, Math.sin(i * 1.3) * .45))); }
    for (let i = 6; i < fr.length; i += 6) this.wp(mad(fr[i].p, fr[i].N, -R), { slide: 1 });
    const e = fr[fr.length - 1];
    this.pos = add(e.p, [0, -R - .05, 0]); this.yaw = Math.atan2(-e.T[0], -e.T[2]);
    return this;
  }
  fan(h, o = {}) {
    const s = 3.6, c = this.at(s / 2), st = this.style;
    this.style = 'fan'; this.col({ type: 'box', c: this.at(s / 2, 0, -THICK), h: [s / 2, THICK, s / 2], R: rotY(this.yaw) }); this.style = st;
    this.L.fans.push({ p: c, r: 1.55, h });
    for (let i = 0; i < (o.drops || 0); i++) this.L.drops.push(add(c, [0, 1.4 + (h - .6) * i / Math.max(1, o.drops - 1), 0]));
    this.wp(c, { fan: c[1] + h });
    return this.adv(s + .25, 0, h);
  }
  done() {
    const L = this.L; let y = 1e9, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    const eat = p => { y = Math.min(y, p[1]); for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); } };
    L.cols.forEach(c => { eat(c.c); if (c.m && c.m.d) eat(add(c.c, c.m.d)); });
    L.slides.forEach(s => s.fr.forEach(f => eat(f.p)));
    L.sea = y - 13; L.min = a; L.max = b; L.mid = mix3(a, b, .5);
    L.cols.forEach((c, i) => { c.id = i; c.pc = c.c; c.pR = c.R; });
    return L;
  }
}

const LEVELS = [
  { w: 0, name: 'Erster Tropfen', par: 25, dry: 55, make: b => b.begin()
      .p(4.6, 10, { row: 4, rail: 1 }).disc(3.4, 45).p(4.6, 9, { row: 3, rail: 1 }).disc(3.4, -75)
      .ramp(4.2, 6, 1.4, { row: 2 }).p(4.2, 5, { row: 1 }).gap(2.4, 0, { arc: 3 }).p(4.4, 6, { row: 1 }).check(60)
      .p(4.2, 12, { zig: 6 }).ramp(4.2, 6, -1.6).gap(2.8, -.4, { arc: 3 }).p(4.4, 7, { row: 2 }).goal() },
  { w: 0, name: 'Windradwiese', par: 42, dry: 55, make: b => b.begin()
      .p(4.4, 8, { row: 3 }).disc(3.4, -50).p(5.4, 13, { bump: [[.28, -1.3], [.55, 1.3], [.82, -1.2]], zig: 5 })
      .ferry(4.2, 4.2, [8, 0, 0], 8).p(4.2, 4, { row: 1 }).check(40)
      .ramp(3.6, 8, 2.4, { row: 3 }).disc(4.6, 70, { sweep: 1.1, ring: 6 }).p(3.4, 8, { row: 3 })
      .ferry(4.2, 4.2, [4, 5, 1.5], 7).p(4.2, 5, { row: 1 }).check(-60)
      .p(3.8, 4).gap(3, 0, { arc: 3 }).p(3.6, 4).gap(3.2, .5, { arc: 3 }).p(3.8, 6, { row: 2 }).goal() },
  { w: 0, name: 'Rutschpartie', par: 30, dry: 50, make: b => { b.pos = [0, 14, 0]; return b.begin()
      .p(4.2, 7, { row: 2 }).slide([[0, 0, 0], [6, 0, -.5], [14, 2, -2.6], [21, 9, -4.8], [21, 19, -6.8], [13, 26, -8.6], [3, 27, -10], [-6, 27, -10.6]], { drops: 9 })
      .p(4.6, 6, { row: 1 }).check(-50).ramp(3.8, 8, 3, { row: 3 }).p(5.2, 8, { bump: [[.35, -1.4], [.7, 1.4]], d: [[.35, 1.1], [.7, -1.1]] }).disc(3.4, 50)
      .slide([[0, 0, 0], [5, 0, -.4], [12, -4, -2], [19, 0, -3.6], [26, 5, -5.2], [34, 3, -6.4], [42, 0, -6.9]], { drops: 9 })
      .p(4.4, 7, { row: 2 }).gap(3, 0, { arc: 3 }).p(4.4, 6, { row: 1 }).goal(); } },

  { w: 1, name: 'Gläserner Steg', par: 42, dry: 48, make: b => b.mat('tile').begin().mat('glass')
      .p(3.2, 9, { row: 3 }).mat('tile').disc(3.3, 60).mat('glass').p(2.4, 11, { row: 5 }).mat('tile').p(4, 7, { boost: .35 }).gap(6.4, -1.4, { arc: 4, fast: 1 })
      .p(5, 13, { row: 3 }).check(-70).mat('glass').p(2.2, 9, { row: 3 }).mat('tile').p(3.2, 9, { sway: 11, T: 5, zig: 4 }).mat('glass').p(2.6, 4, { row: 1 })
      .mat('tile').ferry(3.8, 3.8, [7, 0, 0], 7).p(3.8, 4).disc(3.3, -50).mat('glass').p(2.2, 8, { row: 3 }).gap(2.8, 0, { arc: 2 }).p(2.6, 6, { row: 2 }).mat('tile').goal() },
  { w: 1, name: 'Aufwind', par: 38, dry: 48, make: b => b.mat('tile').begin()
      .p(4, 7, { row: 2 }).fan(4.5, { drops: 4 }).p(4, 6, { row: 2 }).disc(3.3, 80).mat('glass').p(3, 8, { row: 3 }).mat('tile').fan(6, { drops: 5 })
      .p(4, 5, { row: 1 }).check(-70).gap(3, 0, { arc: 3 }).p(3.6, 5).ferry(4, 4, [0, 0, 4], 7).p(4, 5, { row: 1 })
      .disc(4.6, -60, { sweep: -1.2, ring: 6 }).mat('glass').p(3, 7, { row: 3 }).mat('tile').p(3.6, 4).gap(3.4, -1.2, { arc: 3 }).p(3.8, 4).fan(5, { drops: 4 }).p(4, 7, { row: 2 }).goal() },
  { w: 1, name: 'Rohrpost', par: 31, dry: 45, make: b => { b.pos = [0, 12, 0]; return b.mat('tile').begin()
      .p(4, 7, { row: 2, boost: .6 }).slide([[0, 0, 0], [7, 0, -.6], [15, 5, -1.4], [18, 14, -2.8], [11, 21, -4.6], [2, 16, -6.4], [4, 6, -8], [13, 3, -9.2], [22, 3, -9.6]], { closed: 1, drops: 12, flow: 14 })
      .p(4.4, 6, { row: 2 }).check(60).disc(4.2, 0, { spin: .9, ring: 5 }).mat('glass').p(2.6, 7, { row: 3 }).mat('tile').disc(4.2, -80, { spin: -1.1, ring: 5 })
      .p(4, 7, { boost: .4 }).slide([[0, 0, 0], [6, 0, .4], [14, 0, 3], [22, -5, 4.4], [30, -12, 3.6], [40, -13, 2.6]], { closed: 1, drops: 9, flow: 15 })
      .p(4.2, 7, { row: 2 }).gap(3.2, 0, { arc: 3 }).p(4.2, 6, { row: 1 }).goal(); } },

  { w: 2, name: 'Nachtschimmer', par: 30, dry: 42, make: b => b.begin()
      .p(3.6, 8, { row: 3 }).p(3.6, 4, { spring: .6, v: 11.5 }).gap(4, 1.6, { arc: 4, free: 1 }).p(4.4, 7, { row: 2 }).disc(3.3, -60)
      .p(3, 9, { sway: 13, T: 4.6, zig: 4 }).p(3.4, 4).check(70).p(2.4, 10, { row: 4 }).p(3.6, 4, { spring: .6, v: 13 }).gap(4.2, 3.2, { arc: 4, free: 1 })
      .p(4.4, 7, { row: 2 }).disc(4.6, 60, { sweep: 1.5, ring: 6 }).p(3.2, 6, { row: 2 }).gap(3.6, 0, { arc: 3 }).p(3, 3.4).gap(3.6, 0, { arc: 3 }).p(3.4, 6, { row: 1 }).goal() },
  { w: 2, name: 'Polarstrom', par: 42, dry: 45, make: b => { b.pos = [0, 22, 0]; return b.begin()
      .p(3.8, 7, { row: 2, boost: .6 }).slide([[0, 0, 0], [7, 0, -.6], [16, -6, -3], [22, -16, -5.4], [18, -27, -7.6], [7, -32, -9.4], [-4, -28, -11], [-10, -18, -12.4], [-8, -8, -13.6], [-8, 1, -14.2]], { drops: 14, flow: 15 })
      .p(4.6, 6, { row: 1 }).check(80).p(4, 8, { boost: .45 }).gap(7.2, -.8, { arc: 4, fast: 1 }).p(4.8, 13, { row: 3 }).ferry(3.8, 3.8, [5, -5, 0], 6.5).p(3.8, 5, { row: 1 })
      .disc(4.2, 40, { spin: 1.3, ring: 5 }).slide([[0, 0, 0], [6, 0, -.6], [14, 5, -2], [22, 0, -3.4], [30, -5, -4.8], [40, -3, -5.6]], { closed: 1, drops: 9, flow: 16 })
      .p(4.2, 7, { row: 2 }).goal(); } },
  { w: 2, name: 'Himmelsteich', par: 56, dry: 45, make: b => { b.pos = [0, 6, 0]; return b.begin()
      .p(3.4, 8, { bump: [[.35, -.95], [.72, .95]], row: 3 }).fan(5, { drops: 4 }).p(3.8, 5, { row: 1 }).disc(4.6, 60, { sweep: 1.6, ring: 6 }).mat('glass').p(2.2, 9, { row: 4 }).mat('grass').p(3.6, 4).check(-40)
      .slide([[0, 0, 0], [6, 0, -.5], [14, 6, -2.4], [22, 2, -4], [30, -6, -5.6], [38, -6, -6.2]], { drops: 8, flow: 14 })
      .p(4, 5, { row: 1 }).p(3.8, 4, { spring: .6, v: 13 }).gap(4.3, 3, { arc: 4, free: 1 }).p(4.4, 6, { row: 1 }).check(70)
      .p(2.8, 9, { sway: 14, T: 4.4, zig: 4 }).p(3.4, 3.6).ferry(3.6, 3.6, [6, 0, 2.5], 6.5).p(3.6, 4).disc(4.2, -80, { spin: -1.4, ring: 5 })
      .p(3.8, 7, { boost: .4 }).gap(7, .2, { arc: 4, fast: 1 }).p(4.8, 13, { row: 3 }).fan(6, { drops: 5 }).p(3.8, 6, { row: 2 }).goal(); } }
];
function buildLevel(i) {
  const d = LEVELS[i];
  return d.make(new Builder({ i, w: d.w, name: d.name, par: d.par, dry: d.dry }));
}
