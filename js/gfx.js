'use strict';
/* Blubb – Netze, Landschaft und Renderer (reines WebGL2, keine Bibliothek). */

/* ================= Netze ================= */
const mesh = () => ({ p: [], n: [], u: [], c: [], i: [] });
function vert(m, p, n, u = 0, v = 0, c = [1, 1, 1, 1]) { m.p.push(...p); m.n.push(...n); m.u.push(u, v); m.c.push(...c); return m.p.length / 3 - 1; }
function gridIdx(m, base, a, b, flip) { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = base + i * (b + 1) + j, r = q + b + 1; flip ? m.i.push(q, r, q + 1, q + 1, r, r + 1) : m.i.push(q, q + 1, r, q + 1, r + 1, r); } }
function roundBox(hx, hy, hz, r = .12, s = 3) {
  const m = mesh(), H = [hx, hy, hz]; r = Math.min(r, hx, hy, hz);
  const ax = h => { const a = []; for (let i = 0; i <= s; i++) a.push(-h + r * i / s); for (let i = 0; i <= s; i++) a.push(h - r + r * i / s); return a; };
  for (let f = 0; f < 3; f++) for (const sg of [-1, 1]) {
    const u = (f + 1) % 3, v = (f + 2) % 3, A = ax(H[u]), B = ax(H[v]), base = m.p.length / 3;
    for (const a of A) for (const b of B) {
      const p = []; p[f] = sg * H[f]; p[u] = a; p[v] = b;
      const q = p.map((x, k) => clamp(x, -(H[k] - r), H[k] - r)), n = norm(sub(p, q)); vert(m, mad(q, n, r), n, a, b);
    }
    gridIdx(m, base, A.length - 1, B.length - 1, sg > 0);
  }
  return m;
}
function sphere(a = 32, b = 20) {
  const m = mesh();
  for (let i = 0; i <= b; i++) for (let j = 0; j <= a; j++) { const t = i / b * Math.PI, f = j / a * TAU, p = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; vert(m, p, p, j / a, i / b); }
  gridIdx(m, 0, b, a, false); return m;
}
/* Drehkörper; Profil [[r,y,farbe?]...] von oben nach unten */
function lathe(pr, seg = 32, col) {
  const m = mesh();
  for (let i = 0; i < pr.length; i++) {
    const a = pr[Math.max(i - 1, 0)], b = pr[Math.min(i + 1, pr.length - 1)]; let nr = a[1] - b[1], ny = b[0] - a[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
    for (let j = 0; j <= seg; j++) { const f = j / seg * TAU, c = Math.cos(f), s = Math.sin(f); vert(m, [pr[i][0] * c, pr[i][1], pr[i][0] * s], [nr * c, ny, nr * s], j / seg, i / (pr.length - 1), col ? col(i, j, seg) : pr[i][2] || [1, 1, 1, 1]); }
  }
  gridIdx(m, 0, pr.length - 1, seg, false); return m;
}
function roundDisc(R, h, r = .12, seg = 56) {
  const pr = [[0, h], [R * .5, h], [R - r - .001, h]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pr.push([R - r + Math.sin(a) * r, h - r + Math.cos(a) * r]); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pr.push([R - r + Math.cos(a) * r, -h + r - Math.sin(a) * r]); } pr.push([R - r - .001, -h], [0, -h]); return lathe(pr, seg);
}
function torus(R, r, a = 56, b = 12) {
  const m = mesh();
  for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const f = i / a * TAU, t = j / b * TAU, n = [Math.cos(f) * Math.cos(t), Math.sin(t), Math.sin(f) * Math.cos(t)]; vert(m, [Math.cos(f) * (R + r * Math.cos(t)), r * Math.sin(t), Math.sin(f) * (R + r * Math.cos(t))], n, i / a, j / b); }
  gridIdx(m, 0, a, b, true); return m;
}
function sweep(fr, R, a0, a1, seg, off) {
  const m = mesh();
  for (const f of fr) for (let j = 0; j <= seg; j++) {
    const v = j / seg, a = lerp(a0, a1, v), n = add(mul(f.S, Math.sin(a)), mul(f.N, -Math.cos(a))); const c = off ? add(f.p, add(mul(f.S, off[0]), mul(f.N, off[1]))) : f.p;
    vert(m, mad(c, n, R), n, f.s, v);
  }
  gridIdx(m, 0, fr.length - 1, seg, true); return m;
}
function blade(L, w) { const m = sphere(14, 16); for (let i = 0; i < m.p.length; i += 3) { const y = m.p[i + 1] * .5 + .5, k = (1 - y * .72) * w; m.p[i] *= k; m.p[i + 2] *= .28 * w; m.p[i + 1] = y * L; m.n[i + 2] *= 3; const n = norm(m.n.slice(i, i + 3)); m.n[i] = n[0]; m.n[i + 1] = n[1]; m.n[i + 2] = n[2]; } return m; }
/* Netze zusammenführen */
class Geo {
  constructor() { this.m = mesh(); }
  add(s, p = [0, 0, 0], R = ID3, sc = 1, col) {
    const S = typeof sc === 'number' ? [sc, sc, sc] : sc, m = this.m, b = m.p.length / 3, N = s.p.length / 3;
    for (let i = 0; i < N; i++) {
      const v = app3(R, [s.p[i * 3] * S[0], s.p[i * 3 + 1] * S[1], s.p[i * 3 + 2] * S[2]]), n = norm(app3(R, [s.n[i * 3] / S[0], s.n[i * 3 + 1] / S[1], s.n[i * 3 + 2] / S[2]]));
      m.p.push(v[0] + p[0], v[1] + p[1], v[2] + p[2]); m.n.push(n[0], n[1], n[2]); m.u.push(s.u[i * 2], s.u[i * 2 + 1]);
      if (col) m.c.push(col[0] * s.c[i * 4], col[1] * s.c[i * 4 + 1], col[2] * s.c[i * 4 + 2], col[3] ?? s.c[i * 4 + 3]); else m.c.push(s.c[i * 4], s.c[i * 4 + 1], s.c[i * 4 + 2], s.c[i * 4 + 3]);
    }
    for (const k of s.i) m.i.push(k + b); return this;
  }
}
/* ---- Fisch: schaut nach -Z, ca. 0,75 lang ---- */
function fishMesh() {
  const m = mesh(), A = 26, B = 20, h = t => .152 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, .62))), .72) * (1 - .1 * t) + .03 * smooth(.62, 1, t);
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const t = i / A, a = j / B * TAU, H = h(t), d = (h(Math.min(1, t + .02)) - h(Math.max(0, t - .02))) / (.04 * .5) * .8, W = .72;
    vert(m, [Math.sin(a) * H * W, Math.cos(a) * H, -.34 + .5 * t], norm([Math.sin(a) / W, Math.cos(a), -clamp(d, -3, 3)]), t, j / B, [1, 1, 1, .9]);
  }
  gridIdx(m, 0, A, B, false);
  const fin = (fn, a = 10, b = 12) => {
    const base = m.p.length / 3, e = .01;
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { const u = i / a, v = j / b, p = fn(u, v), n = norm(cross(sub(fn(u + e, v), p), sub(fn(u, v + e), p))); vert(m, p, n.some(isNaN) ? [1, 0, 0] : n, u, v, [1, 1, 1, .3]); }
    gridIdx(m, base, a, b);
  };
  for (const s of [-1, 1]) fin((u, v) => { const w = v * 2 - 1, an = w * 1.12, L = (.25 + .10 * w * w) * u; return [s * (.012 + .075 * u) + .012 * Math.sin(w * 9) * u, Math.sin(an) * L + w * .028, .13 + Math.cos(an) * L]; });
  fin((u, v) => { const t = lerp(.26, .86, v), H = .15 * Math.pow(Math.sin(Math.PI * Math.min(1, v * .86 + .12)), .7) * (1 - .35 * v); return [0, h(t) * .93 + H * u, -.34 + .5 * t + u * .075]; });
  fin((u, v) => { const t = lerp(.60, .90, v), H = .10 * Math.sin(Math.PI * (v * .8 + .15)); return [0, -h(t) * .9 - H * u, -.34 + .5 * t + u * .07]; });
  for (const s of [-1, 1]) {
    fin((u, v) => { const an = lerp(-.95, .25, v), L = .135 * u; return [s * (.088 + Math.cos(.7) * L * .75), -.035 + Math.sin(an) * L, -.13 + L * .8 + v * .02]; }, 6, 8);
    fin((u, v) => { const an = lerp(-1.5, -.7, v), L = .10 * u; return [s * (.045 + L * .35), -.125 + Math.sin(an) * L * .8, -.06 + L * .6 + v * .03]; }, 5, 6);
  }
  return m;
}
function fishEyes() {
  const g = new Geo(), s = sphere(18, 12);
  for (const x of [-1, 1]) {
    g.add(s, [x * .078, .036, -.232], ID3, [.036, .046, .046], [1, 1, 1, .95]);
    g.add(s, [x * .098, .038, -.243], ID3, [.024, .033, .033], [.008, .010, .02, 1]);
    g.add(s, [x * .116, .052, -.256], ID3, .0095, [3, 3, 3, .2]);
  }
  g.add(torus(.018, .008, 16, 8), [0, -.030, -.338], rotX(Math.PI / 2), 1, [.55, .06, .03, .8]); return g.m;
}
/* ---- Landschaftsteile ---- */
const SPH = sphere(18, 12), SPHL = sphere(12, 8);
function tree(g, p, s, r, night) {
  g.add(lathe([[.10, 1.2], [.13, .5], [.22, 0]], 10), p, ID3, s, [...hex(night ? '#1d4a5c' : '#a5764a'), .5]);
  const n = 4 + Math.floor(r() * 3), A = night ? ['#0aa58a', '#0b7f86', '#18cfa6'] : ['#5cc416', '#7edb22', '#42a812'];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + r(), d = i ? .52 + r() * .15 : 0; g.add(SPH, add(p, mul([Math.cos(a) * d, 1.55 + (i ? r() * .35 : .55), Math.sin(a) * d], s)), ID3, s * (.52 + r() * .24), [...hex(A[i % 3]), .82]); }
}
function islet(g, p, R, r, w) {
  const night = w === 2, top = roundDisc(R, .32, .3, 32); g.add(top, p, ID3, 1, [...hex(night ? '#0c9a84' : r() > .5 ? '#7fd620' : '#6ccb18'), .55]);
  const pr = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pr.push([R * .9 * Math.pow(1 - t, .62) * (1 + .09 * Math.sin(t * 17 + p[0])), -.2 - t * R * 1.25]); }
  g.add(lathe(pr, 26), p, ID3, 1, w === 1 ? [...hex('#dff7ff'), .95] : [...hex(night ? '#0b3550' : '#c99a62'), .55]);
  const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = r() * TAU, d = R * .55 * Math.sqrt(r()); tree(g, add(p, [Math.cos(a) * d, .25, Math.sin(a) * d]), .75 + r() * .65, r, night); }
  if (R > 2.8 && r() > .45) { const a = r() * TAU, q = add(p, [Math.cos(a) * R * .5, .3, Math.sin(a) * R * .5]); g.add(SPH, q, ID3, [.85, .8, .85], [...hex(night ? '#0d5f7a' : '#bff0ff'), 1]); g.add(torus(.86, .07, 28, 8), q, ID3, 1, [1, 1, 1, .95]); }
}
function hill(g, x, z, R, H, seed, w) {
  const m = mesh(), A = 26, B = 44, night = w === 2, q = [0, 1, 2, 3].map(i => Math.sin(seed * 9.1 + i * 2.3) * 3);
  const f = (px, pz) => { const d = Math.hypot(px, pz) / R; if (d >= 1.15) return -4; const n = .55 + .22 * Math.sin(px / R * 5 + q[0]) * Math.cos(pz / R * 4 + q[1]) + .28 * Math.cos(px / R * 3.1 + q[2]) * Math.sin(pz / R * 2.6 + q[3]); return Math.max(0, 1 - d * d) ** 1.35 * H * n * 1.5 + (1 - d) * 3.2; };
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const r = R * 1.12 * Math.pow(i / A, .8), a = j / B * TAU, px = Math.cos(a) * r, pz = Math.sin(a) * r, y = f(px, pz), e = R * .02, n = norm([f(px - e, pz) - f(px + e, pz), 2 * e, f(px, pz - e) - f(px, pz + e)]);
    const t = .5 + .5 * Math.sin(px * .16 + q[1]) * Math.sin(pz * .13 + q[2]), gr = mix3(hex(night ? '#086a66' : '#55b81a'), hex(night ? '#0d9a80' : '#8fe02c'), t), sa = hex(night ? '#1d5668' : '#fbeec2');
    vert(m, [px, y, pz], n, 0, 0, [...mix3(sa, gr, smooth(.9, 2.0, y)), .22]);
  }
  gridIdx(m, 0, A, B, false); for (let k = 0; k < m.i.length; k += 3) { const t = m.i[k + 1]; m.i[k + 1] = m.i[k + 2]; m.i[k + 2] = t; }
  g.add(m, [x, g.sea, z]); return (px, pz) => g.sea + f(px - x, pz - z);
}
function tower(g, p, h, r, k, w) {
  const night = w === 2, pr = [], fl = Math.round(h / 3.4), gl = night ? [.02, .10, .16, 2] : [...hex(k % 2 ? '#3fb8ea' : '#57d2e6'), 2], wh = night ? [.10, .22, .30, .9] : [.96, .99, 1, .95];
  const sh = t => k % 3 === 0 ? r * (1 - .55 * t * t) : k % 3 === 1 ? r * (.78 + .30 * Math.sin(t * Math.PI)) : r * (1 - .25 * t);
  pr.push([0, h + 1.2, wh], [sh(1) * .55, h + .9, wh], [sh(1), h, wh]);
  for (let i = fl - 1; i >= 0; i--) { const a = (i + 1) / fl, b = (i + .26) / fl, c = i / fl; pr.push([sh(a), a * h, gl], [sh(b), b * h, gl], [sh(b) * 1.03, b * h, wh], [sh(c) * 1.03, c * h, wh]); }
  const tw = lathe(pr, 26); for (let i = 0; i < pr.length; i++) for (let j = 0; j <= 26; j++) { const q = i * 27 + j; tw.u[q * 2 + 1] = Math.floor((i - 3) / 4) + .5; if (tw.c[q * 4 + 3] > 1.5) tw.c[q * 4 + 3] = 2 + Math.floor(h * 7 % 40) / 50; }
  g.add(tw, p, ID3, k % 2 ? [1, 1, .72] : 1);
  if (k % 3 === 2) g.add(lathe([[.02, 9], [.12, 4], [.3, 0]], 8), add(p, [0, h + .8, 0]), ID3, 1, [1, 1, 1, .9]);
}

/* ================= Renderer ================= */
class Prog {
  /* Erst alles übersetzen lassen, später prüfen: so arbeitet der Treiber parallel */
  constructor(gl, vs, fs, name) {
    this.gl = gl; this.name = name; const p = this.p = gl.createProgram(); this.sh = [];
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); this.sh.push(h); gl.attachShader(p, h); }
    gl.linkProgram(p); this.fr = -1;
  }
  fin() {
    if (this.u) return this; const gl = this.gl, p = this.p;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(this.name + ': ' + (this.sh.map(h => gl.getShaderInfoLog(h)).join(' ') || gl.getProgramInfoLog(p)));
    this.u = {}; gl.useProgram(p); const unit = { uSky: 0, uNoise: 1, uShadow: 2, uScene: 3, uTex: 4, uBloom: 5, uShadow2: 7, uHt: 8, uHtF: 9, uMap: 10, uAtlas: 11, uKA: 12, uKB: 13, uKC: 14 };
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); this.u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type }; if (k in unit) gl.uniform1i(this.u[k].l, unit[k]); }
    return this;
  }
  set(o) {
    const g = this.gl;
    for (const k in o) {
      const u = this.u[k]; if (!u) continue; const v = o[k];
      switch (u.t) {
        case g.FLOAT: g.uniform1f(u.l, v); break; case g.INT: g.uniform1i(u.l, v); break; case g.FLOAT_VEC2: g.uniform2fv(u.l, v); break;
        case g.FLOAT_VEC3: g.uniform3f(u.l, v[0], v[1], v[2]); break; case g.FLOAT_VEC4: g.uniform4fv(u.l, v); break;
        case g.FLOAT_MAT3: g.uniformMatrix3fv(u.l, false, v); break; case g.FLOAT_MAT4: g.uniformMatrix4fv(u.l, false, v); break;
      }
    } return this;
  }
}

class Gfx {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!gl) throw Error('WebGL2 fehlt');
    this.cv = cv; const full = gl.getExtension('EXT_color_buffer_float'); this.hdr = !!(full || gl.getExtension('EXT_color_buffer_half_float')); this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.ms = 0;
    this.fmt = full ? gl.R11F_G11F_B10F : this.hdr ? gl.RGBA16F : gl.SRGB8_ALPHA8; this.scale = 1; this.det = 1; this.quality = 2; this.frame = 0; this.w = this.h = 0; this.world = -1;
    this.pr = {}; const P = (n, v, f, now) => { const make = () => this.pr[n] || (this.pr[n] = new Prog(gl, v, f, n)); Object.defineProperty(this, n, { configurable: true, get() { const p = make().fin(); this.cur = null; Object.defineProperty(this, n, { value: p }); return p; } }); if (now) make(); }; this.P = P;
    P('pGen', S.quadV, S.skyGenF); P('pSky', S.quadV, S.skyF); P('pSea', S.seaV, S.seaF); P('pMesh', S.meshV, S.meshF); P('pDepth', S.depthV, S.depthF, 1); P('pGrass', S.grassV, S.grassF); P('pBall', S.meshV, S.ballF);
    P('pGlass', S.meshV, S.glassF); P('pWind', S.meshV, S.windF); P('pPart', S.partV, S.partF); P('pBright', S.quadV, S.brightF, 1); P('pDown', S.quadV, S.downF, 1); P('pUp', S.quadV, S.upF, 1); P('pPost', S.postV, S.postF);
    gl.vertexAttrib4f(3, 1, 1, 1, 1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    /* Vollbild + Meer */
    this.quad = this.raw([-1, -1, 3, -1, -1, 3], 2); this.seaMesh = this.grid(40);
    this.noise = this.makeNoise(); this.shadow(); this.sky = null; this.box = {};
    /* feste Netze */
    const M = this.M = {}; const up = (k, m) => M[k] = this.up(m);
    up('sph', sphere(48, 32)); up('sphS', sphere(20, 14)); up('fish', fishMesh()); up('eyes', fishEyes()); up('ring', torus(1.55, .10)); up('ringS', torus(1.02, .10, 40, 10)); up('pondRim', torus(2.05, .14)); up('disc', roundDisc(1, .02, .02, 48));
    up('lily', (() => { const m = lathe([[0, .02], [.35, .035], [.42, .03], [.44, 0], [.42, -.01], [0, -.01]], 30); m.i.length = Math.floor(m.i.length * .985 / 3) * 3; return m; })());
    up('drop', lathe((() => { const a = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * Math.PI; a.push([Math.sin(t) * Math.pow(Math.sin(t / 2), 1.25) * .30, Math.cos(t) * .30 + .02]); } return a; })(), 28));
    up('cyl', (() => { const pr = []; for (let i = 0; i <= 10; i++) pr.push([1, 1 - i / 10]); return lathe(pr, 40); })());
    const rot = new Geo(); for (let i = 0; i < 3; i++) rot.add(blade(7, .55), [0, 0, 0], rotZ(i * TAU / 3), 1, [1, 1, 1, .95]); rot.add(SPH, [0, 0, .1], ID3, [.55, .55, .8], [1, 1, 1, .95]); up('rotor', rot.m);
    const fb = new Geo(); for (let i = 0; i < 5; i++) fb.add(blade(1.25, .34), [0, 0, 0], mul3(rotY(i * TAU / 5), mul3(rotX(Math.PI / 2), rotY(.55))), 1, [1, 1, 1, .95]); fb.add(SPH, [0, .03, 0], ID3, [.28, .16, .28], [...hex('#36c6ea'), 1]); up('fanB', fb.m);
    const st = ['#ff8a1f', '#ffffff', '#1fb4ff', '#ffffff', '#8fdc1e', '#ffffff'].map(c => [...hex(c), .9]);
    const bl = new Geo(); { const pr = []; for (let i = 0; i <= 22; i++) { const t = i / 22; pr.push([Math.sin(Math.min(1, t * 1.03) * Math.PI) ** .72 * 3.6 * (1 - .22 * t) + .55 * t, 5.2 - t * 9]); } bl.add(lathe(pr, 48, (i, j) => st[Math.floor(j / 4) % 6])); bl.add(roundBox(.62, .45, .62, .14), [0, -5.3, 0], ID3, 1, [...hex('#c98d4d'), .6]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bl.add(lathe([[.03, 1.6], [.03, 0]], 6), [x * .5, -5.1, z * .5], ID3, 1, [1, 1, 1, .5]); } up('balloon', bl.m);
    /* Grashalm + Blüte */
    const gb = mesh(); [[-.021, 0], [.021, 0], [-.018, .09], [.018, .09], [-.011, .17], [.011, .17], [0, .24]].forEach(([x, y]) => vert(gb, [x, y, y * y * .9], norm([x * 14, .25, 1]))); gb.i = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]; this.gBlade = gb;
    const fl = new Geo(); const pet = mesh(); [[0, 0], [-.035, .05], [.035, .05], [-.030, .105], [.030, .105], [0, .125]].forEach(([x, z]) => vert(pet, [x, z * .22, z], norm([x * 3, 1, -.2]), 0, 0, [.96, .96, .96, 1])); pet.i = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]; for (let i = 0; i < 9; i++) fl.add(pet, [0, .25, 0], rotY(i * TAU / 9)); fl.add(SPHL, [0, .262, 0], ID3, [.04, .022, .04], [1, .6, .05]); this.gFlower = fl.m;
    this.pN = 1800; this.pData = new Float32Array(this.pN * 12); this.pVao = gl.createVertexArray(); gl.bindVertexArray(this.pVao); const q = this.buf([-1, -1, 1, -1, -1, 1, 1, 1]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.pBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf); gl.bufferData(gl.ARRAY_BUFFER, this.pData.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(4 + i, 1); } gl.bindVertexArray(null);
  }
  buf(a) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); return b; }
  raw(a, n) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); const b = this.buf(a); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return { v, n: a.length / n }; }
  up(m, inst) {
    const gl = this.gl, v = gl.createVertexArray(), bs = []; gl.bindVertexArray(v);
    [[m.p, 3], [m.n, 3], [m.u, 2], [m.c, 4]].forEach(([a, n], i) => { bs.push(this.buf(a)); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    if (inst) { bs.push(this.buf(inst)); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(4, 1); }
    const e = gl.createBuffer(); bs.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { v, n: m.i.length, bs, k: inst ? inst.length / 4 : 0 };
  }
  free(m) { this.gl.deleteVertexArray(m.v); m.bs.forEach(b => this.gl.deleteBuffer(b)); }
  grid(n) { const gl = this.gl, a = [], i = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) a.push(x / n * 2 - 1, y / n * 2 - 1); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = y * (n + 1) + x; i.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } const m = this.raw(a, 2); gl.bindVertexArray(m.v); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(i), gl.STATIC_DRAW); gl.bindVertexArray(null); m.n = i.length; return m; }
  makeNoise() {      // kachelbar: rg = Wellenneigung, b = Höhe
    const gl = this.gl, N = 256, r = rng(7), W = [], h = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
    for (let i = 0; i < 46; i++) { const k = 1 + Math.floor(r() * 9), a = r() * TAU, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k); if (x || y) W.push([x, y, r() * TAU, 1 / Math.pow(Math.hypot(x, y), .8)]); }
    let lo = 1e9, hi = -1e9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const w of W) s += Math.sin((x * w[0] + y * w[1]) / N * TAU + w[2]) * w[3]; h[y * N + x] = s; lo = Math.min(lo, s); hi = Math.max(hi, s); }
    const H = (x, y) => (h[(y & 255) * N + (x & 255)] - lo) / (hi - lo);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = clamp(128 + (H(x + 1, y) - H(x - 1, y)) * 1700, 0, 255); d[i + 1] = clamp(128 + (H(x, y + 1) - H(x, y - 1)) * 1700, 0, 255); d[i + 2] = H(x, y) * 255; d[i + 3] = 255; }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  }
  shadow() {
    const gl = this.gl, t = gl.createTexture(), N = this.shN = 2048; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, N, N, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bakeSky(w) {
    const gl = this.gl, N = this.quality > 0 ? 1024 : 512, W = WORLDS[w]; gl.activeTexture(gl.TEXTURE0);
    if (this.sky && this.sky !== this.wsky) gl.deleteTexture(this.sky); const t = this.sky = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(N) + 1, this.fmt, N, N);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(this.pGen.p); this.pGen.set(this.worldU(w)); this.pGen.set({ uCloud: W.cloud });
    const F = [[[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]]];
    gl.bindVertexArray(this.quad.v); F.forEach((q, i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); this.pGen.set({ uFz: q[0], uFx: q[1], uFy: q[2] }); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.enable(gl.DEPTH_TEST);
  }
  worldU(w) { const W = WORLDS[w]; return { uNight: W.night, uRain: W.rainbow, uSun: norm(W.sun), uSunCol: W.sunCol, uAmbS: W.ambS, uAmbG: W.ambG, uHor: hex(W.hor), uMid: hex(W.mid), uZen: hex(W.zen), uAccent: hex(W.accent), uWatD: hex(W.watD), uWatS: hex(W.watS), uG1: hex(W.gA), uG2: hex(W.gB) }; }
  resize() {
    const gl = this.gl, d = Math.min(window.devicePixelRatio || 1, [1, 1.35, 1.75][this.quality]) * this.scale, w = Math.max(2, Math.round(this.cv.clientWidth * d)), h = Math.max(2, Math.round(this.cv.clientHeight * d));
    if (w === this.w && h === this.h) return; this.w = this.cv.width = w; this.h = this.cv.height = h;
    if (this.rt) { gl.deleteFramebuffer(this.rt.f); this.rt.rb.forEach(r => gl.deleteRenderbuffer(r)); gl.deleteFramebuffer(this.sc.f); gl.deleteTexture(this.sc.t); this.bl.forEach(b => { gl.deleteFramebuffer(b.f); gl.deleteTexture(b.t); }); }
    const sm = gl.getInternalformatParameter(gl.RENDERBUFFER, this.fmt, gl.SAMPLES), ns = Math.min([2, 4, 4][this.quality], sm && sm.length ? sm[0] : 0);
    const f = gl.createFramebuffer(), c = gl.createRenderbuffer(), z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, this.fmt, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); this.rt = { f, rb: [c, z] };
    this.sc = this.target(w, h); this.bl = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(this.target(a, b)); }
  }
  target(w, h) {
    const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, this.fmt, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
  }

  /* ---- Level in GPU-Netze übersetzen ---- */
  load(L) {
    const w = L.w, W = WORLDS[w], r = rng(91 + L.i * 37); if (this.world !== w) { this.bakeSky(w); this.world = w; }
    if (this.lv) this.lv.free.forEach(m => this.free(m)); const lv = this.lv = { L, w, free: [], plats: [], slides: [], rot: [], balloons: [], school: [] }, up = (m, i) => { const q = this.up(m, i); lv.free.push(q); return q; };
    const near = new Geo(), far = new Geo(); far.sea = L.sea; const A = v => [...v, 1];
    for (const c of L.cols) {
      const o = { c, dr: [] }, cyl = c.type === 'cyl', hx = cyl ? c.r : c.h[0], hz = cyl ? c.r : c.h[2]; const st = c.style, sl = .17;
      if (st === 'rail') { o.dr.push({ m: up(roundBox(c.h[0], c.h[1], c.h[2], .085, 4)), y: 0, u: { uMat: 2, uCol: A(hex(W.night ? '#0d2f48' : '#ffffff')), uColB: A(hex(W.body2)), uHalf: [1, c.h[1], 1] } }); }
      else if (st === 'sweep') { o.dr.push({ m: up(roundBox(c.h[0], c.h[1], c.h[2], .14, 5)), y: 0, u: { uMat: 2, uCol: A(hex('#ffb257')), uColB: A(hex('#ff5a00')), uHalf: [1, c.h[1], 1] } }); near.add(lathe([[0, 1.1], [.16, 1.06], [.26, .9], [.28, .1], [.36, 0]], 24), c.m.pivot, ID3, 1, [1, 1, 1, .95]); near.add(SPH, add(c.m.pivot, [0, 1.12, 0]), ID3, .24, [...hex('#ff7a14'), 1]); }
      else if (st === 'glass') { o.glass = { m: up(cyl ? roundDisc(hx, .2, .1) : roundBox(hx, .2, hz, .1)), y: .2, u: { uMat: 3, uCol: [.74, .95, .97, 1], uColB: A(hex(W.accent)), uHalf: [hx, cyl ? 0 : .2, hz] } }; }
      else {
        const tile = st === 'tile' || st === 'fan'; const yo = cyl ? -.012 : 0;
        o.dr.push({ m: up(cyl ? roundDisc(hx, sl) : roundBox(hx, sl, hz)), y: THICK - sl + yo, u: { uMat: tile ? 5 : 1, uCol: [1, 1, 1, 1], uColB: A(hex(W.body2)), uHalf: [hx, cyl ? 0 : sl, hz] } });
        const bh = .28; o.dr.push({ m: up(cyl ? roundDisc(hx - .2, bh, .2) : roundBox(hx - .2, bh, hz - .2, .2, 4)), y: -.22 + yo, u: { uMat: 2, uCol: A(hex(W.body)), uColB: A(hex(W.body2)), uHalf: [hx, bh, hz] } });
        if (cyl) o.dr.push({ m: up((() => { const pr = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pr.push([Math.cos(a) * hx * .62, -Math.sin(a) * hx * .30]); } return lathe(pr, 40); })()), y: -.46, u: { uMat: 2, uCol: A(hex(W.body)), uColB: A(hex(W.body2)), uHalf: [hx, hx * .3, hx] } });
        if (!tile) {
          const area = cyl ? Math.PI * hx * hx : 4 * hx * hz, den = [26, 48, 74][this.quality], I = [], F = []; const inv = c.R0;
          const ok = (x, z) => { if (cyl) { const d = Math.hypot(x, z); if (d > hx - .24 || c.goal && d < 2.3) return false; } else if (Math.abs(x) > hx - .24 || Math.abs(z) > hz - .24) return false; const g = add(c.c0, app3(inv, [x, THICK, z])); for (const q of L.boosts) { const l = tap3(q.R, sub(g, q.p)); if (Math.abs(l[0]) < q.h + .08 && Math.abs(l[2]) < 1.4 && Math.abs(l[1]) < 1) return false; } for (const q of L.springs) if (Math.hypot(g[0] - q.p[0], g[2] - q.p[2]) < 1.2) return false; return true; };
          for (let i = 0; i < area * den; i++) { const x = (r() * 2 - 1) * hx, z = (r() * 2 - 1) * hz; if (ok(x, z)) I.push(x, z, r(), r() * TAU); }
          for (let i = 0; i < area * .9; i++) { let x = (r() * 2 - 1) * hx, z = (r() * 2 - 1) * hz; const e = cyl ? hx - Math.hypot(x, z) : Math.min(hx - Math.abs(x), hz - Math.abs(z)); if (ok(x, z) && (e < 1.1 || r() < .16)) F.push(x, z, r(), r() * TAU); }
          o.top = THICK + yo - .01; o.rad = Math.max(hx, hz); if (I.length) o.grass = up(this.gBlade, I); if (F.length) o.flow = up(this.gFlower, F);
        }
      }
      lv.plats.push(o);
    }
    for (const s of L.slides) {
      const o = s.open; lv.slides.push({ s, m: up(sweep(s.fr, s.R, -o, o, 34)) });
      if (!s.closed) for (const k of [-1, 1]) near.add(sweep(s.fr, .085, 0, TAU, 10, [Math.sin(o) * s.R * k, -Math.cos(o) * s.R]), [0, 0, 0], ID3, 1, W.night ? [...hex('#0fb6cc'), .95] : [1, 1, 1, .95]);
      for (const f of s.closed ? [s.fr[0], s.fr[s.fr.length - 1]] : []) near.add(torus(s.R, .13, 44, 10), f.p, [f.S, f.T, mul(f.N, -1)], 1, [...hex(W.body2), 1]);
    }
    for (const c of L.checks) for (const k of [-1, 1]) { const R = rotY(c.inYaw); near.add(SPH, add(c.p, app3(R, [k * 1.55, .10, 0])), ID3, .26, [1, 1, 1, .95]); }
    if (L.goal) near.add(torus(2.05, .15), add(L.goal.p, [0, .02, 0]), ID3, 1, [...(W.night ? hex('#0fb6cc') : [1, 1, 1]), .95]);
    /* schwebende Inselchen neben der Strecke */
    const pts = []; L.cols.forEach(c => pts.push([c.c0, c.r || Math.hypot(c.h[0], c.h[2])])); L.cols.forEach(c => c.m && c.m.d && pts.push([mad(c.c0, c.m.d, .5), 6], [add(c.c0, c.m.d), 4])); L.slides.forEach(s => s.fr.forEach((f, i) => i % 4 || pts.push([f.p, 2])));
    const isl = []; for (let i = 0, k = 0; i < 260 && k < (L.menu ? 9 : 16); i++) { const [q, qr] = pts[Math.floor(r() * pts.length)], a = r() * TAU, d = qr + 8 + r() * 20, R = 1.6 + r() * 2.4, p = [q[0] + Math.cos(a) * d, q[1] - 5 + r() * 7, q[2] + Math.sin(a) * d]; if (L.menu && p[2] > -6) continue; if (pts.some(([u, ur]) => Math.hypot(u[0] - p[0], u[2] - p[2]) < ur + R + 4.5) || isl.some(u => len(sub(u, p)) < 9)) continue; isl.push(p); islet(near, p, R, r, w); k++; }
    /* Ferne: Inseln, Windräder, Stadt */
    lv.isl = new Float32Array(32); const N = 8; const M = L.mid;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU + r() * .5 + (L.menu ? -.35 : 0), span = Math.max(L.max[0] - L.min[0], L.max[2] - L.min[2]) * .5, d = span + 95 + r() * 130, R = 34 + r() * 34, x = M[0] + Math.cos(a) * d, z = M[2] + Math.sin(a) * d, H = w ? 7 + r() * 6 : 15 + r() * 17; const f = hill(far, x, z, R, H, i + L.i * 3.7, w); lv.isl.set([x, z, R * .93, 0], i * 4);
      if (w === 0) { for (let k = 0; k < 9; k++) { const b = r() * TAU, e = R * .75 * Math.sqrt(r()), px = x + Math.cos(b) * e, pz = z + Math.sin(b) * e; tree(far, [px, f(px, pz) - .3, pz], 2 + r() * 2.2, r, 0); }
        for (let k = 0; k < 3; k++) { const b = k * 2.1 + r(), e = R * (.18 + .3 * r()), px = x + Math.cos(b) * e, pz = z + Math.sin(b) * e, y = f(px, pz) - .5, h = 20 + r() * 10; far.add(lathe([[.28, h], [.7, 0]], 14), [px, y, pz], ID3, 1, [1, 1, 1, .9]); const yaw = Math.atan2(M[0] - x, M[2] - z) + (r() - .5) * .7; far.add(SPH, [px, y + h, pz], rotY(yaw), [.55, .55, 1.3], [1, 1, 1, .95]); lv.rot.push({ p: add([px, y + h, pz], app3(rotY(yaw), [0, 0, 1.3])), yaw, w: .7 + r() * .5, s: 1.35 + r() * .5, a: r() * 6 }); }
      } else { const n = 7; for (let k = 0; k < n; k++) { const b = k / n * TAU + r() * .5, e = k ? R * (.28 + .3 * r()) : 0, px = x + Math.cos(b) * e, pz = z + Math.sin(b) * e; tower(far, [px, f(px, pz) - 1, pz], (k ? 20 : 48) + r() * 34, 4 + r() * 3.6, Math.floor(r() * 6), w); }
        for (let k = 0; k < 6; k++) { const b = r() * TAU, e = R * .78, px = x + Math.cos(b) * e, pz = z + Math.sin(b) * e; tree(far, [px, f(px, pz) - .3, pz], 2 + r() * 1.6, r, w === 2); }
        const b = r() * TAU, px = x + Math.cos(b) * R * .66, pz = z + Math.sin(b) * R * .66, q = [px, f(px, pz) - .5, pz]; far.add(SPH, q, ID3, 7, w === 2 ? [.02, .20, .30, 1] : [...hex('#9fe9ff'), 1]); for (let j = 0; j < 4; j++) far.add(torus(7.05, .16, 40, 6), q, mul3(rotY(j * Math.PI / 4), rotX(Math.PI / 2)), 1, [1, 1, 1, .9]); }
    }
    for (let i = 0; i < 5; i++) { const a = r() * TAU + i * 1.3, d = 34 + r() * 60; lv.balloons.push({ p: [M[0] + Math.cos(a) * d * 1.3, L.max[1] + 3 + r() * 20, M[2] + Math.sin(a) * d * 1.3], s: 1 + r() * .8, o: r() * 9 }); }
    if (L.menu) lv.balloons = [{ p: [-24, 6.5, -46], s: 1.15, o: 1 }, { p: [23, 11, -66], s: 1.2, o: 4 }, { p: [48, 5, -88], s: 1.3, o: 7 }];
    for (let i = 0; i < 9; i++) lv.school.push({ R: 24 + r() * 46, y: L.mid[1] + 2 + r() * 13, a: r() * TAU, w: (.05 + r() * .06) * (r() > .5 ? 1 : -1), s: 3.4 + r() * 4, k: i % 5, o: r() * 9 });
    if (!near.m.i.length) near.add(SPHL, [0, -99, 0]); lv.near = up(near.m); lv.far = up(far.m); lv.w0 = this.worldU(w);
    lv.bub = []; for (let i = 0; i < 26; i++) lv.bub.push({ x: r(), y: r(), z: r(), s: .12 + r() * r() * .85, v: .25 + r() * .5, o: r() * 9 });
  }
  use(p) { const gl = this.gl; if (this.cur !== p) { gl.useProgram(p.p); this.cur = p; } if (p.fr !== this.frame) { p.fr = this.frame; p.set(this.fu); } return p; }
  dm(p, m, M, u) { const gl = this.gl; this.use(p); p.set({ uM: M }); if (u) p.set(u); gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
  resolve(r) { const gl = this.gl, [a, b, c, d] = r || [0, 0, this.w, this.h]; if (c <= a || d <= b) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.rt.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.sc.f); gl.blitFramebuffer(a, b, c, d, a, b, c, d, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, this.rt.f); }

  /* echte GPU-Zeit messen und die Auflösung so wählen, dass es flüssig bleibt */
  time(on) {
    const gl = this.gl, q = this.tq; if (!q) return;
    if (on) { if (this.qu || this.frame % 5) return; this.qu = gl.createQuery(); gl.beginQuery(q.TIME_ELAPSED_EXT, this.qu); this.qo = 1; return; }
    if (this.qo) { gl.endQuery(q.TIME_ELAPSED_EXT); this.qo = 0; return; }
    if (this.qu && gl.getQueryParameter(this.qu, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(q.GPU_DISJOINT_EXT)) { const m = gl.getQueryParameter(this.qu, gl.QUERY_RESULT) / 1e6; if (m > 0 && m < 400) { this.ms = this.ms ? lerp(this.ms, m, .2) : m; this.mn = (this.mn || 0) + 1; } } gl.deleteQuery(this.qu); this.qu = null; }
    if (this.mn >= 14) { this.mn = 0; const m = this.ms, s = clamp(Math.round(this.scale * Math.sqrt(13.5 / m) * 20) / 20, .5, 1); /* erst etwas weniger Bildpunkte, dann weniger Gras und Einzelheiten, zuletzt noch weniger Bildpunkte */ if (m > 20 && this.det > .65) { this.det = .6; this.scale = Math.min(this.scale, .8); this.ms = 0; } else if (m > 15 && this.scale <= .8 && this.det > .45) { this.det = Math.max(.4, this.det - .2); this.ms = 0; } else if (m < 8.5 && this.scale >= .95 && this.det < 1) { this.det = Math.min(1, this.det + .1); this.ms = 0; } else if (Math.abs(s - this.scale) > .07) { this.scale = this.det > .45 ? Math.max(s, .8) : s; this.ms = 0; } }
  }
  /* st: {cam:{p,t,fov,roll}, time, ball:{p,R,water:[nx,ny,nz,h],fish:{yaw,pitch,roll,p,sp},s}, skin, sim, parts, fade, fadeC} */
  draw(st) {
    const gl = this.gl, lv = this.lv, L = lv.L, W = WORLDS[lv.w], T = st.time; this.resize(); if (this.w < 4) return; this.frame++; this.cur = null; const w = this.w, h = this.h, B = st.ball;
    const cam = st.cam, up = app3(axisRot(norm(sub(cam.t, cam.p)), cam.roll || 0), [0, 1, 0]), V = lookAt(cam.p, cam.t, up), asp = w / h, P = persp(cam.fov * (asp < .8 ? 1.22 : 1), asp, .15, 2400), VP = m4mul(P, V); const sun = lv.w0.uSun;
    const sc = L.menu ? cam.t : B.p, ext = 24, tx = 2 * ext / this.shN; let lv0 = lookAt(add(sc, mul(sun, 60)), sc, [0, 0, 1]); lv0[12] = Math.round(lv0[12] / tx) * tx; lv0[13] = Math.round(lv0[13] / tx) * tx; const SVP = m4mul(orthoM(ext, ext, 1, 130), lv0);
    this.fu = Object.assign({ uTime: T, uCam: cam.p, uVP: VP, uV: V, uSVP: SVP, uShOn: this.quality > 0 ? 1 : 0, uFogK: W.night ? .0021 : .0016, uBall: B.p, uBallOn: B.hide ? 0 : 1, uRes: [w, h], uSkin: st.skin, uSeaY: L.sea, uIsl: lv.isl, uRip: st.rip || [0, 0, -99, 0], uFish: 0, uPh: 9 }, lv.w0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.sky); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.sc.t); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    const PM = (o, y) => trs(add(o.c.c, mul(o.c.R[1], y)), o.c.R);
    /* Schatten */
    if (this.quality > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.shF); gl.viewport(0, 0, this.shN, this.shN); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      for (const o of lv.plats) { const e = o.rad || (o.c.r || Math.hypot(o.c.h[0], o.c.h[2])); if (Math.hypot(o.c.c[0] - sc[0], o.c.c[2] - sc[2]) > ext + e + 8) continue; for (const d of o.dr) this.dm(this.pDepth, d.m, PM(o, d.y)); }
      this.dm(this.pDepth, lv.near, M4I); if (!B.hide) this.dm(this.pDepth, this.M.fish, this.fishM(B)); gl.disable(gl.POLYGON_OFFSET_FILL); }
    /* Szene */
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.rt.f); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); const pm = this.pMesh, X = this.M, A = v => [...v, 1];
    this.dm(pm, lv.near, M4I, { uMat: 0, uCol: [1, 1, 1, 1] }); this.dm(pm, lv.far, M4I);
    for (const o of lv.plats) for (const d of o.dr) this.dm(pm, d.m, PM(o, d.y), d.u);
    for (const q of lv.rot) this.dm(pm, X.rotor, trs(q.p, mul3(rotY(q.yaw), rotZ(T * q.w + q.a)), q.s), { uMat: 0, uCol: [1, 1, 1, 1] });
    if (!W.night || L.menu) for (const q of lv.balloons) this.dm(pm, X.balloon, trs(add(q.p, [Math.sin(T * .11 + q.o) * 3, Math.sin(T * .35 + q.o) * .9, 0]), rotY(q.o + T * .05), q.s), { uMat: 0, uCol: [1, 1, 1, 1] });
    for (const b of L.boosts) { b.g = b.g || (lv.free.push(b.g = this.up(roundBox(b.h, .035, 1.3, .03, 2))), b.g); this.dm(pm, b.g, trs(b.p, b.R), { uMat: 7, uCol: A(hex(W.night ? '#0ae0ff' : '#ff9d1c')), uColB: A(hex(W.night ? '#6a3cff' : '#ff5a00')), uHalf: [b.h, .035, 1.3] }); }
    for (const b of L.bumpers) { const k = 1 + b.q * .22; this.dm(pm, X.sph, trs(b.p, ID3, [b.r * k, b.r * (2 - k), b.r * k]), { uMat: 2, uCol: A(hex('#ffc46b')), uColB: A(hex('#ff4e00')), uHalf: [1, 1, 1] }); this.dm(pm, X.ringS, trs(add(b.p, [0, -.40, 0]), ID3, .62), { uMat: 0, uCol: [1, 1, 1, .95] }); }
    for (const b of L.springs) { const k = 1 - b.q * .8 * Math.cos(b.q * 9); this.dm(pm, X.sph, trs(b.p, ID3, [.98, .30 * k, .98]), { uMat: 2, uCol: A(hex('#ff9fd8')), uColB: A(hex('#ff1f8f')), uHalf: [1, 1, 1] }); this.dm(pm, X.ringS, trs(add(b.p, [0, .03, 0])), { uMat: 0, uCol: [1, 1, 1, .95] }); }
    for (const f of L.fans) { this.dm(pm, X.disc, trs(add(f.p, [0, .005, 0]), ID3, [1.45, .4, 1.45]), { uMat: 0, uCol: [...hex(W.night ? '#06303f' : '#0f7fae'), .9] }); this.dm(pm, X.fanB, trs(add(f.p, [0, .07, 0]), rotY(-T * 7)), { uMat: 0, uCol: [1, 1, 1, 1] }); this.dm(pm, X.ringS, trs(add(f.p, [0, .03, 0]), ID3, 1.45), { uMat: 0, uCol: [1, 1, 1, .95] }); }
    for (const c of L.checks) { const s = c.on ? 1 : 0; this.dm(pm, X.ring, trs(add(c.p, [0, 1.52, 0]), mul3(rotY(c.inYaw), rotX(Math.PI / 2))), s ? { uMat: 6, uCol: [...mul(hex(W.night ? '#38f6e0' : '#8ff52a'), 1), 1.15 + .25 * Math.sin(T * 3)] } : { uMat: 0, uCol: [1, 1, 1, .97] }); }
    if (L.goal) { this.dm(pm, X.disc, trs(add(L.goal.p, [0, .012, 0]), ID3, [2, 1, 2]), { uMat: 8, uCol: A(hex('#35e6e0')), uColB: A(hex('#0a86cc')), uHalf: [1, 0, 0] }); for (let i = 0; i < 3; i++) { const a = i * 2.2 + 1 + Math.sin(T * .2 + i) * .1; this.dm(pm, X.lily, trs(add(L.goal.p, [Math.cos(a) * 1.55, .05, Math.sin(a) * 1.55]), rotY(a * 3), 1), { uMat: 0, uCol: [...hex(W.night ? '#13c79a' : '#5fc813'), .85] }); } }
    /* Fische: Hauptfigur + Schwarm am Himmel */
    if (!B.nofish) { const FM = this.fishM(B); this.dm(pm, X.fish, FM, { uMat: 4, uFish: 1, uPh: B.fish.ph }); this.dm(pm, X.eyes, FM, { uMat: 6, uCol: [1, 1, 1, .98] }); }
    for (const f of lv.school) { const a = f.a + T * f.w, s = Math.sign(f.w), p = [L.mid[0] + Math.cos(a) * f.R, f.y + Math.sin(T * .4 + f.o) * 1.5, L.mid[2] + Math.sin(a) * f.R - (L.menu ? 46 : 0)], yaw = Math.atan2(Math.sin(a) * s, -Math.cos(a) * s), M = trs(p, mul3(rotY(yaw), rotX(Math.cos(T * .4 + f.o) * .12)), f.s); this.dm(pm, X.fish, M, { uMat: 4, uSkin: f.k, uFish: 1, uPh: T * 4.5 + f.o }); this.dm(pm, X.eyes, M, { uMat: 6, uCol: [1, 1, 1, .9] }); }
    pm.set({ uFish: 0, uSkin: st.skin });
    /* Gras */
    const pg = this.use(this.pGrass);
    for (const o of lv.plats) { if (!o.grass && !o.flow) continue; const d = Math.max(0, len(sub(o.c.c, cam.p)) - o.rad), k = clamp(1.25 - d / 62, 0, 1); if (k <= 0) continue; pg.set({ uM: trs(o.c.c, o.c.R), uTop: o.top }); for (const [m, kind, q] of [[o.grass, 0, k], [o.flow, 1, Math.min(1, k * 1.6)]]) if (m) { pg.set({ uKind: kind }); gl.bindVertexArray(m.v); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, Math.floor(m.k * q)); } }
    /* Meer, Himmel */
    this.use(this.pSea); gl.bindVertexArray(this.seaMesh.v); gl.drawElements(gl.TRIANGLES, this.seaMesh.n, gl.UNSIGNED_INT, 0);
    const rot = V.slice(); rot[12] = rot[13] = rot[14] = 0; this.use(this.pSky).set({ uIVP: inv4(m4mul(P, rot)) }); gl.bindVertexArray(this.quad.v); gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* Glas braucht ein Bild der Szene dahinter */
    this.resolve(); let any = false; for (const o of lv.plats) if (o.glass) { any = true; this.dm(pm, o.glass.m, PM(o, o.glass.y), o.glass.u); } const D = L.drops; let nd = 0;
    for (const d of D) { if (d.got) continue; const p = d.p || d, q = len(sub(p, cam.p)); if (q > 95) continue; nd++; this.dm(pm, X.drop, trs(add(p, [0, Math.sin(T * 2.2 + p[0] + p[2]) * .07, 0]), rotY(T + p[0]), 1), { uMat: 9, uCol: A(hex(W.night ? '#25e9ff' : '#12a8ff')) }); }
    if (any) this.resolve();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const pl = this.pGlass, sl = side => { for (const s of lv.slides) this.dm(pl, s.m, M4I, { uMat: 0, uSide: side, uCol: [...hex(W.night ? '#1fd9ff' : '#7fe4ff'), s.s.open / 1.5] }); }; sl(-1);
    if (L.goal) this.dm(this.pWind, X.cyl, trs(L.goal.p, ID3, [1.95, 7, 1.95]), { uCol: A(hex(W.night ? '#38f6e0' : '#bdf7ff')) });
    for (const f of L.fans) this.dm(this.pWind, X.cyl, trs(f.p, ID3, [f.r, f.h + 2.2, f.r]), { uCol: [1, 1, 1, 1] });
    const bq = []; for (const b of lv.bub) { const R = L.menu ? 9 : 20, wrap = (v, c) => { const q = v - c; return c + ((q % (2 * R) + 3 * R) % (2 * R)) - R; }; const c0 = L.menu ? [0, 2, -5] : cam.t, p = [wrap(b.x * 2 * R + Math.sin(T * .5 + b.o) * .6, c0[0]), wrap(b.y * 2 * R + T * b.v, c0[1]), wrap(b.z * 2 * R, c0[2])]; const e = R - Math.max(Math.abs(p[0] - c0[0]), Math.abs(p[1] - c0[1]), Math.abs(p[2] - c0[2])), dc = len(sub(p, cam.p)); if (dc < 2.2) continue; bq.push([dc, p, b.s * smooth(0, 3, e) * (L.menu ? .6 : 1)]); }
    bq.sort((a, b) => b[0] - a[0]); for (const q of bq) if (q[2] > .01) this.dm(pl, X.sphS, trs(q[1], ID3, q[2]), { uMat: 1, uSide: 0, uCol: [1, 1, 1, 1] });
    gl.disable(gl.BLEND); gl.depthMask(true); if (!B.hide) { const R = tr3(B.R); this.dm(this.pBall, X.sph, trs(B.p, ID3, BR * (B.s ?? 1)), { uRoll: R, uWat: B.water, uRad: BR * (B.s ?? 1), uFade: L.menu ? .3 : 1 }); }
    gl.enable(gl.BLEND); gl.depthMask(false); sl(1);
    /* Partikel */
    const n = Math.min(st.parts.length, this.pN), pd = this.pData; for (let i = 0; i < n; i++) { const q = st.parts[i], f = q.l / q.L, a = q.a * Math.min(1, f * 4) * Math.min(1, (1 - f) * (q.fin || 6)); pd.set([q.p[0], q.p[1], q.p[2], q.s * (q.g ? 1 + q.g * (1 - f) : 1), q.c[0], q.c[1], q.c[2], a, q.k, q.r || 0, 1, 0], i * 12); }
    if (n) { this.use(this.pPart); gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pd.subarray(0, n * 12)); gl.bindVertexArray(this.pVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    gl.disable(gl.BLEND); gl.depthMask(true); this.resolve();
    /* Glühen */
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.quad.v); const pass = (p, src, dst, u) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : w, dst ? dst.h : h); this.use(p); p.set({ uPx: [1 / src.w, 1 / src.h] }); if (u) p.set(u); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.drawArrays(gl.TRIANGLES, 0, 3); }; const bl = this.bl;
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null);
    pass(this.pBright, this.sc, bl[0]); for (let i = 1; i < bl.length; i++) pass(this.pDown, bl[i - 1], bl[i]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bl.length - 1; i > 0; i--) pass(this.pUp, bl[i], bl[i - 1]); gl.disable(gl.BLEND);
    const ss = m4vec(VP, add(cam.p, mul(sun, 1000))); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, bl[0].t);
    pass(this.pPost, this.sc, null, { uSunS: ss[3] > 0 ? [ss[0] / ss[3], ss[1] / ss[3], 1] : [0, 0, 0], uAsp: asp, uFade: st.fade || 0, uFadeC: st.fadeC || [1, 1, 1] }); gl.bindVertexArray(null);
  }
  fishM(B) { const f = B.fish; return trs(add(B.p, f.p), mul3(rotY(f.yaw), mul3(rotX(f.pitch), rotZ(f.roll))), f.s); }
}
const tr3 = R => new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]);
function inv4(m) {
  const a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], ...[0, 1, 2, 3].map(c => +(c === r))]);
  for (let i = 0; i < 4; i++) { let p = i; for (let r = i + 1; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++) a[i][c] /= d; for (let r = 0; r < 4; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++) a[r][c] -= f * a[i][c]; } }
  const o = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o;
}
