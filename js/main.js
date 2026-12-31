'use strict';
/* Blubb – das Automatenspiel: Ablauf, Eingabe, Kamera, Effekte. */
const KEY = 'blubb1';
class Game {
  /* läuft als Automat in der Spielhalle: Grafik, Klang, Eingabe und Schleife gehören der App */
  constructor(app) {
    this.app = app; this.save = { best: {}, skin: 0 }; try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o.best) this.save.best = o.best; if (o.skin) this.save.skin = o.skin; } catch (e) { }
    this.au = app.au; this.g = app.g; this.time = 0; this.parts = []; this.acc = 0; this.keys = {}; this.inp = { x: 0, z: 0, jump: false }; this.stick = null; this.fade = 0; this.calm = app.calm; this.cam = { yaw: 0, pitch: .33, d: 6.4, t: [0, 1, 0], p: [0, 3, 8], fov: 1.02, roll: 0, man: 9 };
    this.fish = { yaw: 0, pitch: 0, roll: 0, ph: 0, p: [0, 0, 0], s: .92 }; this.sl = { x: 0, z: 0, vx: 0, vz: 0, pv: [0, 0, 0], a: [0, 0, 0] }; this.mode = 'off'; UI.init(this);
  }
  get touch() { return this.app.touch; }
  enter() { this.g.world = -1; this.toMenu(true); this.au.play(0); UI.track(); }
  store() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch (e) { } }
  requality() { this.g.world = -1; if (this.L) this.g.load(this.L); }
  nextLevel() { for (let i = 0; i < 9; i++) if (!this.save.best[i]) return i; return 0; }
  toMenu(first) {
    const w = this.L && !first ? this.L.w : 0, b = new Builder({ i: 40 + w, w, name: '', menu: 1 }); this.L = b.mat('grass').begin().done(); this.g.load(this.L); this.sim = null; this.mode = 'menu'; this.parts.length = 0; this.ballP = [0, .5, 0]; this.ballR = rotZ(.35); this.fish.yaw = 1.0; this.water = .84; this.sl.pv = [0, 0, 0]; this.fade = 1; this.au.loops({ speed: 0 }); UI.screen('menu'); UI.refresh();
  }
  startLevel(i) {
    this.L = buildLevel(i); this.g.load(this.L); this.sim = new Sim(this.L); this.sim.step(STEP, { x: 0, z: 0 }); this.sim.time = 0; this.mode = 'play'; this.parts.length = 0; this.acc = 0; this.keys = {}; this.stick = null; this.inp.jump = false; this.intro = 0; this.cam.yaw = this.L.start.yaw; this.cam.pitch = .33; this.cam.man = 9; this.cam.t = add(this.sim.p, [0, 1.15, 0]); this.fish.yaw = this.L.start.yaw; this.sl.pv = [0, 0, 0]; this.fade = 1; this.warn = 0; this.hint = 0; this.endT = 0; if (this.au.tr !== this.L.w) { this.au.play(this.L.w); UI.track(); }
    UI.wv = 1; UI.screen('play'); UI.title(this.L); if (i === 0) setTimeout(() => this.mode === 'play' && this.L.i === 0 && UI.toast(this.touch ? 'Linker Daumen rollt, rechts ziehen dreht die Kamera' : 'WASD oder Pfeiltasten rollen, Maus ziehen dreht die Kamera', 5200), 1500);
  }
  pause(p) { if (p && this.mode === 'play') { this.mode = 'pause'; this.keys = {}; this.au.loops({ speed: 0 }); UI.screen('pause'); } else if (!p && this.mode === 'pause') { this.mode = 'play'; UI.screen('play'); } }
  burst() { const p = this.ballP; for (let i = 0; i < 26; i++) this.part({ p: add(p, [Math.random() - .5, Math.random() - .3, Math.random() - .5]), v: [Math.random() * 3 - 1.5, 1 + Math.random() * 2.4, Math.random() * 3 - 1.5], L: 1 + Math.random(), s: .04 + Math.random() * .10, c: [.8, 1.1, 1.3], a: 1, k: 1, dr: 1.4, gr: -.8 }); }

  /* ---- Eingabe ---- */
  key(e, dn) {
    if (!dn) { this.keys[e.code] = 0; return; } if (e.code === 'Escape' || e.code === 'KeyP') { if (this.mode === 'menu') { if (UI.open_) UI.close(UI.open_); else this.app.toIsle(); } else this.pause(this.mode === 'play'); return; }
    if (this.mode !== 'play') return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; this.keys[e.code] = 1; if (e.code === 'Space') this.inp.jump = true; if (e.code === 'KeyR' && this.sim.state === 'play') { this.sim.spawn(); this.sim.falls++; this.au.fx('respawn'); this.fade = .8; }
  }
  canDrag() { return this.mode === 'play'; }
  tap() { }
  read(dt) {
    const k = this.keys, c = this.cam; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); const r = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0); if (r) { c.yaw -= r * 2.2 * dt; c.man = 0; }
    if (this.stick) { x = this.stick[0]; y = -this.stick[1]; }
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (gp) { const d = v => Math.abs(v) > .18 ? v : 0; x += d(gp.axes[0] || 0); y -= d(gp.axes[1] || 0); const cx = d(gp.axes[2] || 0), cy = d(gp.axes[3] || 0); if (cx || cy) { c.yaw -= cx * 2.8 * dt; c.pitch = clamp(c.pitch + cy * 1.6 * dt, -.12, 1.25); c.man = 0; } const a = gp.buttons[0] && gp.buttons[0].pressed; if (a && !this.gpA) this.inp.jump = true; this.gpA = a; const s = gp.buttons[9] && gp.buttons[9].pressed; if (s && !this.gpS) this.pause(true); this.gpS = s; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const f = [-Math.sin(c.yaw), -Math.cos(c.yaw)], R = [Math.cos(c.yaw), -Math.sin(c.yaw)]; this.inp.x = f[0] * y + R[0] * x; this.inp.z = f[1] * y + R[1] * x; this.lean = [x, y];
  }
  /* ---- Partikel ---- */
  part(o) { if (this.parts.length > 700) return; o.l = 0; this.parts.push(o); }
  splash(p, v, n = 34) { const s = Math.min(1.8, v / 8); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = Math.random(); this.part({ p: add(p, [Math.cos(a) * .3, .1, Math.sin(a) * .3]), v: [Math.cos(a) * (1 + q * 3.4) * s, (2.5 + Math.random() * 5.5) * s, Math.sin(a) * (1 + q * 3.4) * s], L: .7 + Math.random() * .6, s: .05 + Math.random() * .11, c: [.55, .95, 1.2], a: .95, k: 3, gr: 12 }); } for (let i = 0; i < 3; i++) this.part({ p: add(p, [0, .15 + i * .1, 0]), v: [0, .3, 0], L: .7 + i * .2, s: .6 + i * .3, g: 3, c: [.9, 1, 1.1], a: .5, k: 4, dr: 0, gr: 0 }); }
  events() {
    const s = this.sim, A = this.au;
    for (const e of s.events) switch (e.k) {
      case 'drop': A.fx('drop', e); for (let i = 0; i < 9; i++) this.part({ p: e.p, v: [Math.random() * 5 - 2.5, Math.random() * 4, Math.random() * 5 - 2.5], L: .5 + Math.random() * .4, s: .05 + Math.random() * .07, c: [.4, .95, 1.3], a: 1, k: i % 3 ? 3 : 2, dr: 1.5, gr: 7 }); this.part({ p: e.p, v: [0, 0, 0], L: .4, s: .35, g: 2.2, c: [.6, .95, 1.2], a: .38, k: 4 }); this.part({ p: e.p, v: [0, 0, 0], L: .35, s: .75, c: [.6, .9, 1.1], a: .6, k: 2 }); break;
      case 'jump': A.fx('jump'); for (let i = 0; i < 7; i++) this.part({ p: add(e.p, [Math.random() * .6 - .3, -.4, Math.random() * .6 - .3]), v: [Math.random() * 2 - 1, Math.random() * 1.5, Math.random() * 2 - 1], L: .8, s: .05 + Math.random() * .06, c: [.9, 1.1, 1.2], a: .9, k: 1, dr: 2, gr: -1 }); break;
      case 'hit': A.fx('hit', e); this.shake = Math.min(.12, e.v * .008); break;
      case 'bump': A.fx('bump'); for (let i = 0; i < 10; i++) this.part({ p: e.p, v: [Math.random() * 8 - 4, Math.random() * 5, Math.random() * 8 - 4], L: .4, s: .14, c: [1.4, .85, .3], a: 1, k: 2, dr: 2, gr: 4 }); break;
      case 'spring': A.fx('spring'); for (let i = 0; i < 3; i++) this.part({ p: add(e.p, [0, .3, 0]), v: [0, 2 + i * 2.5, 0], L: .55, s: .7, g: 1, c: [1.2, .6, 1], a: .7, k: 4 }); break;
      case 'boost': A.fx('boost'); break;
      case 'check': A.fx('check'); UI.toast('Zwischenziel! Wasser aufgefüllt'); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = add(e.p, [0, 1.5, 0]); this.part({ p: q, v: [Math.cos(a) * 4, Math.sin(a) * 4 + 1, Math.sin(a * 3) * 2], L: .9 + Math.random() * .5, s: .06 + Math.random() * .12, c: [.7, 1.2, .8], a: 1, k: i % 2 ? 1 : 2, dr: 1.6, gr: -.5 }); } break;
      case 'fall': A.fx('fall'); break; case 'dry': A.fx('dry'); UI.toast('Kein Wasser mehr! Zurück zum letzten Zwischenziel', 2600); break;
      case 'splash': A.fx('splash'); this.splash(e.p, e.v); this.rip = [e.p[0], e.p[2], this.time, 0]; break; case 'respawn': A.fx('respawn'); this.fade = 1; this.cam.yaw = s.yaw; this.cam.t = add(s.p, [0, 1.15, 0]); this.cam.pitch = .33; this.sl.pv = [0, 0, 0]; break;
      case 'win': this.win(e); break;
    } s.events.length = 0;
  }
  win(e) { const s = this.sim, i = this.L.i, old = this.save.best[i], m = [true, s.got === this.L.drops.length, s.time <= this.L.par]; this.starsBefore = UI.stars(); this.au.fx('win'); this.au.fx('splash'); this.au.loops({ speed: 0 }); this.splash(e.p, 9, 46); const rec = !old || s.time < old.t; this.save.best[i] = { t: rec ? s.time : old.t, m: m.map((x, k) => x || !!(old && old.m[k])) }; this.store(); this.res = [m, this.save.best[i], rec]; this.endT = 0; }

  update(dt) {
    this.time += dt; const s = this.sim, c = this.cam, F = this.fish; this.fade = Math.max(0, this.fade - dt * 2.2);
    if (this.mode === 'pause') return; let v = [0, 0, 0], acc = [0, 0, 0];
    if (s) {
      if (this.mode === 'play') this.read(dt); else { this.inp.x = this.inp.z = 0; this.inp.jump = false; }
      this.acc += dt; let n = 0; while (this.acc >= STEP && n++ < 9) { s.step(STEP, this.inp); this.acc -= STEP; } this.events(); this.ballP = s.p; this.ballR = s.R; v = s.v; this.water = s.water; const sp = len(v);
      if (s.state === 'play') { this.au.loops({ speed: Math.hypot(v[0], v[2]), ground: !!s.ground, slide: !!(s.ground && s.ground.slide), fan: s.inFan }); if (s.water < .25 && (this.warn -= dt) <= 0) { this.warn = 2.4; this.au.fx('low'); if (!this.hintW) { this.hintW = 1; UI.toast('Wasser fast leer: Tropfen sammeln!'); } } } else this.au.loops({ speed: 0 });
      if (s.ground && s.ground.slide && sp > 4) for (let i = 0; i < 2; i++) this.part({ p: add(s.ground.q, [Math.random() * .5 - .25, .05, Math.random() * .5 - .25]), v: add(mul(v, .35), [Math.random() * 3 - 1.5, 1.5 + Math.random() * 2.5, Math.random() * 3 - 1.5]), L: .5, s: .04 + Math.random() * .07, c: [.7, 1, 1.2], a: .9, k: 3, gr: 11 });
      if (s.boosting || sp > 12.5 && !s.onSlide) this.part({ p: add(s.p, [Math.random() * .6 - .3, Math.random() * .6 - .3, Math.random() * .6 - .3]), v: mul(v, .15), L: .5, s: .16, c: [1.2, 1.1, .7], a: .8, k: 2 });
      if (s.inFan && Math.random() < .6) { const f = L_near(this.L.fans, s.p); const a = Math.random() * TAU, q = Math.random() * 1.4; this.part({ p: add(f.p, [Math.cos(a) * q, .3, Math.sin(a) * q]), v: [0, 5 + Math.random() * 3, 0], L: f.h / 5.5, s: .05 + Math.random() * .1, c: [1, 1.1, 1.2], a: .9, k: 1 }); }
      for (const f of this.L.fans) if (Math.random() < dt * 5) { const a = Math.random() * TAU, q = Math.random() * 1.4; this.part({ p: add(f.p, [Math.cos(a) * q, .3, Math.sin(a) * q]), v: [0, 3.4, 0], L: f.h / 3.4, s: .05 + Math.random() * .1, c: [1, 1.1, 1.2], a: .8, k: 1 }); }
      if (this.L.i === 0 && !this.hint) { const j = this.L.wp.find(w => w.jump); if (len(sub(j.p, s.p)) < 7) { this.hint = 1; UI.toast(this.touch ? 'Lücke voraus: rechts auf Hüpfen tippen' : 'Lücke voraus: mit der Leertaste hüpfen'); } }
      if (s.state === 'won') { this.endT += dt; if (Math.random() < .5) { const a = Math.random() * TAU, q = Math.random() * 1.9; this.part({ p: add(this.L.goal.p, [Math.cos(a) * q, .1, Math.sin(a) * q]), v: [0, 1.6 + Math.random() * 2, 0], L: 2, s: .06 + Math.random() * .16, c: [.9, 1.15, 1.2], a: 1, k: Math.random() < .25 ? 2 : 1, gr: -.4 }); } if (this.endT > 1.9 && this.mode === 'play') { this.mode = 'result'; UI.screen('result'); UI.result(this, ...this.res); } }
      acc = mul(sub(v, this.sl.pv), 1 / dt); this.sl.pv = v;
    } else { this.ballP = [0, .5, 0]; acc = [Math.sin(this.time * 1.1) * 2.2, 0, Math.cos(this.time * .8) * 1.6]; }
    /* Wasser schwappt */
    const q = this.sl; for (const k of [0, 2]) q.a[k] = damp(q.a[k], clamp(acc[k], -26, 26), 14, dt); const tx = q.a[0] / 30, tz = q.a[2] / 30; for (const [p, w, t] of [['x', 'vx', tx], ['z', 'vz', tz]]) { q[w] += ((t - q[p]) * 95 - q[w] * 3.6) * dt; q[p] = clamp(q[p] + q[w] * dt, -.75, .75); }
    /* Fisch schwimmt */
    const hs = Math.hypot(v[0], v[2]), wh = lerp(-.80, .58, clamp(this.water, 0, 1)); let yaw = F.yaw; this.idle = s && hs > .7 ? 0 : (this.idle || 0) + dt; if (s && hs > .7) yaw = Math.atan2(-v[0], -v[2]); else if (s) { if (this.idle > 1.1) yaw = c.yaw + Math.PI + Math.sin(this.time * .9) * .45; } else yaw = 1.95 + Math.sin(this.time * .45) * .55; const dy = angDiff(F.yaw, yaw); F.yaw += dy * (1 - Math.exp(-6 * dt)); F.roll = damp(F.roll, clamp(dy * .6, -.5, .5), 6, dt); F.pitch = damp(F.pitch, clamp(v[1] * .05, -.6, .6), 6, dt); F.ph += dt * (6 + Math.min(16, hs * 1.5) + (this.water < .2 ? 9 : 0));
    const fw = app3(rotY(F.yaw), [0, 0, .012]); F.p = [fw[0] - q.x * .10, clamp(wh * .5 - .20, -.30, .01) + Math.sin(this.time * 2.1) * .018, fw[2] - q.z * .10]; F.s = .86;
    /* Kamera */
    if (!s) { const w = this.g.cv.clientWidth, h = this.g.cv.clientHeight, wide = w > 760, a = .10 + (this.calm ? 0 : Math.sin(this.time * .16) * .13), D = wide ? 3.5 : 4.9; c.p = [Math.sin(a) * D, wide ? 1.16 : 1.35, Math.cos(a) * D]; c.t = wide ? [-.72 * Math.cos(a), .78, .72 * Math.sin(a)] : [0, .62, 0]; c.fov = .84; c.roll = 0; }
    else {
      c.man += dt; this.intro = Math.min(1, this.intro + dt / 1.7); const it = 1 - smooth(0, 1, this.intro), g = s.ground, sld = s.onSlide;
      if (s.state === 'play' && c.man > (sld ? .5 : 1.3) && hs > 1.6) { const d = angDiff(c.yaw, Math.atan2(-v[0], -v[2])); if (Math.abs(d) < 2.5) c.yaw += d * (1 - Math.exp(-(sld ? 3.6 : 1.5) * Math.min(1, hs / 7) * dt)); if (c.man > 2.5) c.pitch = damp(c.pitch, sld && this.L.slides.some(z => z.closed) ? .40 : .33, .8, dt); }
      if (s.state === 'won') c.yaw += dt * .45; const won = s.state === 'won' ? smooth(0, 1.2, this.endT) : 0;
      const T = s.state === 'won' ? add(this.L.goal.p, add([0, 1.0, 0], mul([Math.cos(c.yaw), 0, -Math.sin(c.yaw)], innerWidth > 760 ? 2.6 * won : 0))) : add(s.p, [0, 1.15, 0]); if (s.state !== 'fall') { const k = s.state === 'won' ? 3 : 16; c.t = [damp(c.t[0], T[0], k, dt), damp(c.t[1], T[1], s.air > .15 ? 7 : 11, dt), damp(c.t[2], T[2], k, dt)]; } else c.t = [damp(c.t[0], T[0], 5, dt), damp(c.t[1], T[1], 2.5, dt), damp(c.t[2], T[2], 5, dt)];
      const pt = c.pitch + it * .55 + won * .06, D = ((innerWidth < innerHeight ? 7.4 : 6.0) + Math.min(1.6, hs * .10) + won * 2) * (this.zoom || 1) + it * 9, y2 = c.yaw + it * .9; this.shake = (this.shake || 0) * Math.exp(-9 * dt); const sh = this.calm ? 0 : this.shake; const P = add(c.t, [Math.sin(y2) * Math.cos(pt) * D, Math.sin(pt) * D, Math.cos(y2) * Math.cos(pt) * D]); if (s.state !== 'fall') c.p = add(P, [(Math.random() - .5) * sh, (Math.random() - .5) * sh, 0]); c.fov = damp(c.fov, 1.0 + clamp((hs - 8) * .014, 0, .13), 4, dt); c.roll = damp(c.roll, this.mode === 'play' && this.lean && !this.calm ? this.lean[0] * .022 : 0, 5, dt);
    }
    /* Partikel */
    for (const p of this.parts) { p.l += dt; if (p.gr) p.v = [p.v[0], p.v[1] - p.gr * dt, p.v[2]]; if (p.dr) p.v = mul(p.v, Math.exp(-p.dr * dt)); p.p = mad(p.p, p.v, dt); } let n = 0; for (const p of this.parts) if (p.l < p.L) this.parts[n++] = p; this.parts.length = n;
    if (!s && Math.random() < dt * 5) { const a = Math.random() * TAU, d = 1 + Math.random() * 2.6; this.part({ p: [Math.cos(a) * d, .1, Math.sin(a) * d], v: [0, .5 + Math.random() * .5, 0], L: 4 + Math.random() * 2, s: .03 + Math.random() * .09, c: [1, 1.1, 1.2], a: .9, k: 1 }); }
    UI.frame(this, dt);
  }
  render() {
    const q = this.sl, s = this.sim, c = this.cam, n = norm([q.x, 1, q.z]), wh = lerp(-.80, .58, clamp(this.water, 0, 1)), won = s && s.state === 'won', st = won ? s.st : 0, G = won && this.L.goal.p; let ball = { p: this.ballP, R: this.ballR, water: [...n, wh], fish: this.fish, s: 1 };
    if (won) {        // Kugel taucht ein, der Fisch springt frei im Teich herum
      const F = Object.assign({}, this.fish), T = st * 1.05, u = T % 1.5 / 1.5, a = Math.floor(T / 1.5) * 2.4 + u * 1.9, r = 1.05, y = Math.sin(u * Math.PI) * 2.3 - .35; F.yaw = -a + Math.PI; F.pitch = Math.cos(u * Math.PI) * 1.05; F.roll = 0; F.s = 1.55; F.p = [0, 0, 0]; F.ph = this.time * 20; if (st < .28) { const k = st / .28; ball.p = add(mix3(s.winP, G, k), [0, .2 - k * .9, 0]); ball.s = 1 - k * .3; } else { ball = { p: add(G, [Math.cos(a) * r, y, Math.sin(a) * r]), R: ID3, water: [0, 1, 0, 0], fish: F, hide: 1 }; if (this.lu > .8 && u < .2 && this.au) { this.splash(add(G, [Math.cos(a) * r, 0, Math.sin(a) * r]), 5, 12); } if (this.lu < .93 && u >= .93) { this.splash(add(G, [Math.cos(a) * r, 0, Math.sin(a) * r]), 6, 14); this.au.fx('drop', { n: 1 + Math.floor(Math.random() * 6) }); } this.lu = u; }
    } else if (s && s.state === 'fall' && s.wet) ball = Object.assign(ball, { hide: 1, nofish: 1 });
    const ex = []; if (s) for (const d of this.L.drops) if (!d.got && len(sub(d.p, c.p)) < 45) { ex.push({ p: d.p, s: .85, c: [.10, .55, .85], a: .30 + .10 * Math.sin(this.time * 3 + d.p[0]), k: 0, l: .5, L: 1 }); const tw = Math.sin(this.time * 2.3 + d.p[0] * 3 + d.p[2]); if (tw > .8) ex.push({ p: add(d.p, [.10, .16, 0]), s: .34 * (tw - .8) * 5, c: [1, 1.1, 1.2], a: 1, k: 2, l: .5, L: 1, r: tw }); }
    if (!this.calm) for (let i = 0; i < 9; i++) { const f = i * 2.399, y = ((i * .37 + this.time * .018 * (1 + i % 3 * .4)) % 1) * 2 - 1, z = 3.2 + i % 4 * .9, F = norm(sub(c.t, c.p)), R = norm(cross(F, [0, 1, 0])), U = cross(R, F); ex.push({ p: add(add(mad(c.p, F, z), mul(R, Math.sin(f + this.time * .05) * z * .95)), mul(U, y * z * .72)), s: .06 + i % 3 * .055, c: i % 3 ? [.55, .95, 1.1] : [.7, 1.1, .6], a: .055 * (1 - y * y), k: 5, l: .5, L: 1 }); }
    this.g.draw({ cam: c, time: this.time, ball, skin: this.save.skin, sim: s, parts: ex.concat(this.parts), rip: this.rip, fade: this.fade * this.fade, fadeC: [.90, .98, 1] });
  }
}
const L_near = (a, p) => a.reduce((b, f) => !b || Math.hypot(f.p[0] - p[0], f.p[2] - p[2]) < Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) ? f : b, null);
