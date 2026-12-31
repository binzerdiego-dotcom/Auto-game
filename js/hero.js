'use strict';
/* Glanzinsel – Bewegung der Blasenfigur. Feste Schritte, kein DOM, kein WebGL.
   p ist der Mittelpunkt der Blase, Radius BR = 0,5. */
const HG = 21, WALK = 7.6, ROLL = 15, FLY = 9.4;
class Hero {
  constructor(W, p) { this.W = W; this.events = []; this.t = 0; this.jumpsMax = 1; this.place(p); }
  place(p, yaw = 0) { this.p = p.slice(); this.v = [0, 0, 0]; this.yaw = yaw; this.R = ID3; this.w = [0, 0, 0]; this.ground = null; this.n = [0, 1, 0]; this.air = 0; this.jb = 0; this.jumps = 0; this.jumped = false; this.glide = false; this.roll = false; this.swim = false; this.dive = false; this.inFan = false; this.ride = null; this.rv = [0, 0, 0]; this.safe = p.slice(); this.stun = 0; this.push = [0, 0, 0]; }
  ev(k, o) { this.events.push(Object.assign({ k }, o)); }
  vel(c, q, dt) { if (!c.m || !c.pc) return [0, 0, 0]; const l = tap3(c.R, sub(q, c.c)); return mul(sub(q, add(c.pc, app3(c.pR, l))), 1 / dt); }
  step(dt, inp) {
    const W = this.W; this.t += dt; let v = this.v, p = this.p; if (this.stun > 0) { this.stun -= dt; inp = { x: 0, z: 0 }; }
    const wl = Math.min(1, Math.hypot(inp.x, inp.z)), wy = W.waterY(p[0], p[2]), gh = W.ground(p[0], p[2]), dep = wy - p[1], wasSwim = this.swim; if (inp.jump) this.jb = .14; inp.jump = false; this.jb -= dt;
    this.swim = dep > -.42 && gh < wy - .35 && !(this.ground && this.ground.col && dep < 0);
    if (this.swim && !wasSwim) { if (v[1] < -4) this.ev('splash', { p: [p[0], wy, p[2]], v: -v[1] }); this.jumps = 0; this.jumped = false; }
    if (!this.swim) this.dive = false;
    /* mitfahren */
    const g = this.ground; if (g && g.col && g.col.m) { const cv = this.vel(g.col, mad(p, g.n, -BR), dt); if (this.ride === g.col) v = add(v, sub(cv, this.rv)); this.ride = g.col; this.rv = cv; } else { this.ride = null; this.rv = [0, 0, 0]; } const ref = this.rv;
    if (this.swim) {
      /* schwimmen und tauchen */
      const down = !!inp.roll, up = !!inp.hold, deep = dep > 1.1; this.roll = false; this.glide = false; const sp = (dep > .6 ? 7.4 : 6) * wl, k = 1 - Math.exp(-4.2 * dt), wx = wl ? inp.x / wl * sp : 0, wz = wl ? inp.z / wl * sp : 0; v = [v[0] + (wx - v[0]) * k, v[1], v[2] + (wz - v[2]) * k];
      let vy; if (down) { vy = -5.4; this.dive = true; } else if (up && dep > .25) vy = 6; else if (deep && this.dive) vy = -.05 + .22 * Math.sin(this.t * 1.7); else { vy = clamp((dep + .06) * 4.2, -3, 4); this.dive = false; }
      v[1] += (vy - v[1]) * (1 - Math.exp(-(deep || down ? 5 : 7) * dt)); if (this.jb > 0 && dep < .45) { v[1] = 9.3; this.jb = 0; this.swim = false; this.jumped = true; this.air = .2; this.jumps = 0; this.ev('jump', { p: p.slice(), n: 0, wet: 1 }); }
      this.air = 0;
    } else {
      const on = !!g; this.roll = !!inp.roll && !this.glideLock; const lim = this.roll ? ROLL : this.glide ? FLY : WALK, n = on ? g.n : [0, 1, 0];
      /* steuern */
      if (wl > .04) {
        let w = [inp.x / wl, 0, inp.z / wl]; if (on) w = norm(mad(w, n, -dot(w, n))); const rel = sub(v, ref), par = dot(rel, w), L = lim * wl, a = (this.roll ? (on ? (par < 0 ? 30 : 13) : 9) : on ? 46 : 24);
        if (par < L) v = mad(v, w, Math.min(a * dt, L - par)); else if (on && !this.roll) v = mad(v, w, Math.max(-30 * dt, L - par)); const r2 = sub(v, ref), tg = mad(r2, n, -dot(r2, n)), side = mad(tg, w, -dot(tg, w)); v = mad(v, [side[0], on ? side[1] : 0, side[2]], -(1 - Math.exp(-(this.roll ? 2.4 : on ? 13 : 3.2) * dt)));
      } else { const r2 = sub(v, ref), k = 1 - Math.exp(-(this.roll ? .7 : on ? 13 : .9) * dt); if (on) { const tg = mad(r2, n, -dot(r2, n)); v = mad(v, tg, -k); } else v = [v[0] - r2[0] * k, v[1], v[2] - r2[2] * k]; }
      if (this.roll) { const hs = Math.hypot(v[0], v[2]); if (hs > 23) { const k = Math.exp(-1.2 * dt); v = [v[0] * k, v[1], v[2] * k]; } }
      /* Schwerkraft; im Stand auf begehbarem Boden kein Abrutschen */
      if (!(on && !this.roll && n[1] > .62 && !this.jumped)) v = [v[0], v[1] - HG * dt, v[2]]; else v = mad(v, n, -HG * dt * n[1]);
      /* Sprung, Luftsprung */
      if (this.jb > 0) { if ((on || this.air < .13) && !this.jumped) { v = [v[0], Math.max(ref[1], v[1] > 0 && this.roll ? v[1] * .4 : 0) + 8.9, v[2]]; this.jumped = true; this.air = .14; this.jb = 0; this.ground = null; this.ev('jump', { p: p.slice(), n: 0 }); } else if (!on && this.air > .16 && this.jumps < this.jumpsMax) { this.jumps++; v = [v[0], 8.3, v[2]]; if (wl > .04) { const hs = Math.max(4.5, Math.hypot(v[0], v[2])); v[0] = lerp(v[0], inp.x / wl * hs, .65); v[2] = lerp(v[2], inp.z / wl * hs, .65); } this.jb = 0; this.ev('jump', { p: p.slice(), n: this.jumps }); } }
      if (!inp.hold && v[1] > 3.2 && this.jumped && !this.bounced && this.air < .6) v[1] -= 16 * dt;
      /* gleiten: aufblasen und schweben */
      const gl = !!inp.hold && !on && this.air > .22 && v[1] < 1.2 && !this.roll; if (gl && !this.glide) this.ev('glide'); this.glide = gl; if (gl && v[1] < -1.55) { v[1] += HG * dt; v[1] += (-1.55 - v[1]) * (1 - Math.exp(-7 * dt)); } if (v[1] < -30) v[1] = -30;
    }
    /* Aufwind */
    this.inFan = false; for (const f of W.fans) { const dx = p[0] - f.p[0], dz = p[2] - f.p[2], dy = p[1] - f.p[1]; if (dx * dx + dz * dz < (f.r + .3) ** 2 && dy > 0 && dy < f.h + 3) { const want = clamp((f.h + 1.2 - dy) * 3, -1.2, f.h > 25 ? 13 : 8.5); v = [v[0], v[1] + (want - v[1]) * Math.min(1, 6 * dt) + HG * dt * .9, v[2]]; this.inFan = true; this.jumps = 0; this.bounced = true; } }
    if (this.push[0] || this.push[2]) { v = add(v, mul(this.push, dt)); this.push = [0, 0, 0]; }
    /* Rand der Welt: sanfte Gegenströmung */
    const rr = Math.hypot(p[0], p[2]); if (rr > 296) { const k = (rr - 296) * 3.2; v = [v[0] - p[0] / rr * k * dt * 9, v[1], v[2] - p[2] / rr * k * dt * 9]; if (rr > 299) this.edge = 1; }

    const vy0 = v[1]; p = mad(p, v, dt); let best = null, ground = null;
    /* Gelände */
    const land = () => { const h = W.ground(p[0], p[2]); if (p[1] - h > 3) return null; const nn = W.normal(p[0], p[2]), d = (p[1] - h) * nn[1]; if (d >= BR) return null; return { n: nn, depth: Math.min(BR - d, 2), q: [p[0], h, p[2]], terr: 1 }; };
    for (let it = 0; it < 6; it++) {
      best = land(); for (const c of W.near(p[0], p[2])) { if (c.off) continue; const h = hit(p, BR, c); if (h && (!best || h.depth > best.depth)) best = h; } for (const c of W.mov) { if (c.off || Math.abs(c.c[0] - p[0]) > 5 || Math.abs(c.c[2] - p[2]) > 5) continue; const h = hit(p, BR, c); if (h && (!best || h.depth > best.depth)) best = h; }
      if (!best || best.depth < 1e-5) break; p = mad(p, best.n, best.depth); const cv = best.col ? this.vel(best.col, best.q, dt) : ZERO, vn = dot(sub(v, cv), best.n);
      if (best.col && best.col.bounce && best.n[1] > .5 && vn < .5) { v = [v[0], best.col.bounce, v[2]]; best.col.q = 1; this.jumped = true; this.jumps = 0; this.air = .17; this.bounced = true; this.ev('spring', { p: best.q }); ground = null; break; }
      if (vn < 0) { const e = this.roll && vn < -5 ? .32 : 0; v = mad(v, best.n, -(1 + e) * vn); if (vn < -3) this.ev('land', { v: -vn, p: best.q, terr: best.terr }); }
      if (best.n[1] > .60) { if (!ground || best.n[1] > ground.n[1]) ground = best; } else if (best.terr && best.n[1] > .2 && !this.swim) { /* zu steil: abrutschen */ v = [v[0] + best.n[0] * 6 * dt, v[1], v[2] + best.n[2] * 6 * dt]; }
    }
    /* beim Bergablaufen am Boden bleiben */
    if (!ground && this.ground && !this.jumped && !this.inFan && !this.swim && v[1] < 2.5) { const h = W.ground(p[0], p[2]), nn = W.normal(p[0], p[2]), gap = (p[1] - h) * nn[1] - BR, sp = Math.hypot(v[0], v[2]); if (gap < (this.roll ? .10 : .32) && gap > 0 && nn[1] > .62 && (this.ground.terr || gap < .16)) { p = mad(p, nn, -gap); const vn = dot(v, nn); if (vn > 0) v = mad(v, nn, -vn); ground = { n: nn, terr: 1, q: [p[0], h, p[2]] }; } }
    if (ground && v[1] - (ground.col ? this.vel(ground.col, ground.q, dt)[1] : 0) > 5.5 && this.jumped) ground = null;
    if (ground) { if (this.air > .3) this.ev('touch', { p: ground.q, v: Math.max(0, -vy0) }); this.air = 0; this.jumps = 0; this.jumped = false; this.bounced = false; this.n = ground.n; if (ground.terr && !this.swim && W.ground(p[0], p[2]) > W.waterY(p[0], p[2]) + .5) this.safe = p.slice(); } else this.air += dt; this.ground = ground;
    /* Notbremse: nie unter dem Gelände bleiben */
    const hh = W.ground(p[0], p[2]); if (!(p[1] > hh - .6) || !isFinite(v[0] + v[1] + v[2])) { p = [isFinite(p[0]) ? p[0] : 0, hh + 1, isFinite(p[2]) ? p[2] : 200]; v = [0, 0, 0]; }
    /* Drehung */
    const hs = Math.hypot(v[0] - ref[0], v[2] - ref[2]); if (this.ground) this.w = mul(cross(this.n, sub(v, ref)), 1 / BR); else this.w = mul(this.w, Math.exp(-.3 * dt)); const wL = len(this.w); if (this.roll && wL > .01) this.R = ortho3(mul3(axisRot(mul(this.w, 1 / wL), wL * dt), this.R)); else if (!this.roll) this.R = rotY(this.yaw);
    if (hs > .6 && wl > .04) this.yaw += angDiff(this.yaw, Math.atan2(-inp.x, -inp.z)) * (1 - Math.exp(-13 * dt)); else if (this.roll && hs > 1) this.yaw += angDiff(this.yaw, Math.atan2(-v[0], -v[2])) * (1 - Math.exp(-8 * dt));
    this.p = p; this.v = v; this.hs = hs;
  }
  speed() { return Math.hypot(this.v[0], this.v[2]); }
}
const ZERO = [0, 0, 0];
/* bewegte Bauteile einmal pro Schritt weiterstellen */
World.prototype.tick = function (t, dt) { for (const c of this.mov) { c.pc = c.c; c.pR = c.R; poseW(c, t); } for (const c of this.caps) c.col.q *= Math.exp(-6 * dt); };
/* freie Sicht von a nach b: liefert den Anteil 0..1 bis zum ersten Hindernis */
World.prototype.sight = function (a, b, r = .3) { const d = sub(b, a), L = len(d), n = Math.max(2, Math.ceil(L / .45)); for (let i = 1; i <= n; i++) { const k = i / n, p = mad(a, d, k); if (this.ground(p[0], p[2]) > p[1] - r) return Math.max(0, (i - 1) / n); for (const c of this.near(p[0], p[2])) if (c.cam && !c.off && hit(p, r, c)) return Math.max(0, (i - 1) / n); } return 1; };
