'use strict';
/* Blubb – Mathe-Helfer. Vektoren sind [x,y,z], Drehungen drei Spaltenachsen [X,Y,Z],
   Matrizen 4x4 in Spaltenreihenfolge (so wie WebGL sie will). */
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => lerp(b, a, Math.exp(-k * dt));

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* 3x3 */
const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
const app3 = (R, v) => [
  R[0][0] * v[0] + R[1][0] * v[1] + R[2][0] * v[2],
  R[0][1] * v[0] + R[1][1] * v[1] + R[2][1] * v[2],
  R[0][2] * v[0] + R[1][2] * v[1] + R[2][2] * v[2]];
const tap3 = (R, v) => [dot(R[0], v), dot(R[1], v), dot(R[2], v)];
const mul3 = (A, B) => [app3(A, B[0]), app3(A, B[1]), app3(A, B[2])];
const ID3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function axisRot(w, angle) {
  const [x, y, z] = w, c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return [[t * x * x + c, t * x * y + s * z, t * x * z - s * y],
          [t * x * y - s * z, t * y * y + c, t * y * z + s * x],
          [t * x * z + s * y, t * y * z - s * x, t * z * z + c]];
}
function ortho3(R) {
  const X = norm(R[0]), Z = norm(cross(X, R[1])), Y = cross(Z, X);
  return [X, Y, Z];
}

/* 4x4 */
function m4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function trs(p, R = ID3, s = 1) {
  const S = typeof s === 'number' ? [s, s, s] : s;
  return new Float32Array([
    R[0][0] * S[0], R[0][1] * S[0], R[0][2] * S[0], 0,
    R[1][0] * S[1], R[1][1] * S[1], R[1][2] * S[1], 0,
    R[2][0] * S[2], R[2][1] * S[2], R[2][2] * S[2], 0,
    p[0], p[1], p[2], 1]);
}
const M4I = trs([0, 0, 0]);
function persp(fov, asp, n, f) {
  const t = 1 / Math.tan(fov / 2);
  return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
}
function orthoM(w, h, n, f) {
  return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
}
function lookAt(e, t, up = [0, 1, 0]) {
  const z = norm(sub(e, t)), x = norm(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
}
function m4vec(m, v, w = 1) {
  return [0, 1, 2, 3].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * w);
}

/* Farben: Hex -> linear */
const hex = h => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2));
};
if (typeof module !== 'undefined') Object.assign(globalThis, { TAU, RAD, clamp, lerp, smooth, damp, add, sub, mul, mad, dot, cross, len, norm, mix3, angDiff, rng, rotX, rotY, rotZ, app3, tap3, mul3, ID3, axisRot, ortho3, m4mul, trs, M4I, persp, orthoM, lookAt, m4vec, hex });
