'use strict';
/* Klang für Insel und Blubb. Alles wird live erzeugt: Glasmarimba, weiche Flächen, Blubbern. */
const TRACKS = [
  { name: 'Morgentau', bpm: 104, pad: 1100, swing: .10,
    ch: [[53, 60, 64, 67, 69], [52, 59, 62, 67, 71], [57, 60, 64, 67, 71], [55, 58, 62, 65, 69], [53, 60, 64, 67, 69], [50, 57, 60, 65, 72], [58, 57, 62, 65, 69], [48, 58, 62, 65, 69]],
    me: [0, 0, 81, 0, 79, 76, 0, 72, 74, 0, 0, 71, 0, 74, 0, 0, 0, 0, 76, 0, 79, 0, 83, 81, 0, 0, 77, 0, 74, 0, 70, 0, 0, 0, 81, 0, 84, 81, 0, 79, 0, 77, 0, 76, 0, 72, 0, 0, 0, 74, 0, 77, 0, 81, 0, 79, 77, 0, 74, 0, 72, 0, 0, 0] },
  { name: 'Glasstadt', bpm: 120, pad: 1500, swing: 0,
    ch: [[50, 57, 61, 64, 66], [47, 57, 62, 66, 73], [55, 59, 62, 66, 69], [57, 59, 62, 64, 67], [54, 57, 61, 64, 69], [47, 57, 62, 66, 73], [52, 59, 62, 66, 67], [57, 61, 66, 67, 71]],
    me: [78, 0, 81, 0, 85, 0, 81, 0, 78, 0, 0, 74, 0, 0, 78, 0, 79, 0, 83, 0, 86, 0, 83, 0, 81, 0, 79, 0, 76, 0, 0, 0, 78, 0, 81, 0, 85, 0, 88, 0, 86, 0, 0, 85, 0, 0, 81, 0, 79, 0, 78, 0, 76, 0, 74, 0, 73, 0, 76, 0, 81, 0, 0, 0] },
  { name: 'Polarlicht', bpm: 86, pad: 800, swing: .06,
    ch: [[45, 60, 64, 67, 71], [41, 60, 64, 67, 69], [48, 59, 62, 64, 67], [43, 59, 62, 64, 69], [50, 57, 60, 64, 65], [45, 60, 64, 67, 71], [41, 57, 60, 64, 71], [40, 57, 59, 62, 64]],
    me: [0, 0, 88, 0, 0, 0, 83, 0, 0, 0, 84, 0, 0, 81, 0, 0, 0, 0, 79, 0, 0, 0, 83, 0, 0, 0, 81, 0, 0, 0, 0, 0, 0, 0, 77, 0, 76, 0, 74, 0, 0, 0, 72, 0, 0, 76, 0, 0, 0, 0, 83, 0, 0, 0, 81, 0, 0, 0, 80, 0, 0, 0, 0, 0] },
  /* ab hier: Musik der Insel */
  { name: 'Glanzinsel', bpm: 106, pad: 1300, swing: .09,
    ch: [[50, 61, 64, 66, 69], [47, 57, 62, 66, 69], [55, 59, 62, 66, 69], [57, 61, 64, 66, 71], [54, 57, 61, 64, 69], [47, 57, 61, 62, 66], [52, 59, 62, 66, 67], [57, 62, 64, 67, 71]],
    me: [0, 69, 74, 78, 0, 76, 0, 74, 78, 0, 0, 74, 0, 71, 0, 0, 0, 71, 74, 78, 0, 79, 0, 78, 76, 0, 0, 73, 0, 0, 69, 0, 0, 73, 76, 81, 0, 78, 0, 76, 78, 0, 74, 0, 0, 71, 74, 0, 79, 0, 78, 76, 0, 74, 0, 71, 73, 0, 76, 0, 74, 0, 0, 0] },
  { name: 'Spiegelgasse', bpm: 117, pad: 1500, swing: .05,
    ch: [[52, 56, 59, 63, 66], [49, 56, 59, 63, 64], [45, 56, 59, 61, 64], [47, 57, 61, 63, 68], [44, 59, 63, 66, 71], [49, 59, 64, 68, 71], [54, 57, 61, 64, 68], [47, 57, 59, 64, 66]],
    me: [80, 0, 83, 0, 0, 78, 80, 0, 0, 75, 0, 76, 0, 0, 80, 0, 76, 0, 80, 0, 0, 73, 76, 0, 75, 0, 73, 0, 71, 0, 0, 0, 78, 0, 83, 0, 0, 80, 78, 0, 0, 76, 0, 80, 0, 0, 83, 0, 81, 0, 80, 0, 76, 0, 73, 0, 71, 0, 75, 0, 78, 0, 0, 0] },
  { name: 'Mondblasen', bpm: 78, pad: 750, swing: .05,
    ch: [[53, 57, 60, 64, 71], [52, 59, 62, 67, 71], [50, 57, 60, 64, 65], [45, 60, 64, 67, 71], [48, 59, 62, 64, 67], [43, 59, 62, 64, 69], [41, 57, 60, 64, 67], [40, 57, 59, 62, 69]],
    me: [83, 0, 0, 0, 0, 0, 84, 0, 79, 0, 0, 0, 0, 0, 0, 0, 0, 0, 81, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0, 72, 74, 76, 0, 0, 0, 0, 0, 79, 0, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 72, 0, 76, 0, 81, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { name: 'Lagunenlicht', bpm: 70, pad: 900, swing: 0,
    ch: [[49, 56, 60, 63, 65], [46, 56, 60, 61, 65], [42, 58, 61, 65, 68], [44, 56, 60, 61, 65], [49, 56, 60, 63, 68], [41, 56, 60, 63, 68], [42, 58, 61, 65, 68], [44, 58, 60, 61, 65]],
    me: [0, 0, 80, 0, 0, 0, 84, 0, 0, 0, 0, 0, 77, 0, 0, 0, 0, 0, 82, 0, 0, 0, 85, 0, 0, 0, 0, 0, 80, 0, 0, 0, 0, 0, 87, 0, 0, 0, 84, 0, 0, 0, 0, 0, 80, 0, 0, 0, 0, 0, 77, 0, 80, 0, 82, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { name: 'Graupelz', bpm: 146, pad: 1200, swing: 0,
    ch: [[50, 57, 62, 65, 69], [50, 57, 62, 65, 69], [46, 58, 62, 65, 70], [48, 55, 60, 64, 67], [50, 57, 62, 65, 69], [53, 57, 60, 65, 69], [43, 58, 62, 67, 70], [45, 57, 61, 64, 69]],
    me: [74, 0, 74, 77, 0, 76, 74, 0, 81, 0, 0, 79, 0, 77, 76, 0, 77, 0, 77, 81, 0, 82, 81, 0, 79, 0, 0, 76, 0, 72, 0, 0, 74, 0, 74, 77, 0, 76, 74, 0, 84, 0, 0, 81, 0, 79, 77, 0, 82, 0, 81, 0, 79, 0, 77, 0, 76, 0, 73, 0, 69, 0, 0, 0] }
];
/* Begleitung je Stück: bs Bass, cp Akkordmuster, ki Bassdrum, cl Klatscher, ha Hi-Hat-Stärke, ld Melodieklang, ec Echo */
const STYLES = [
  { bs: [1, 0, 0, .8, .7, 0, 0, .7], cp: [0, 3, 0, 2, 4, 0, 3, 0], cv: .05, ki: [0, 5], cl: [2, 6], ha: 1 },
  { bs: [1, 0, .5, .8, 0, .8, 0, .5], cp: [1, 3, 2, 4, 3, 2, 4, 3], co: 12, cv: .05, ki: [0, 4], cl: [2, 6], ha: 1 },
  { bs: [1, 0, 0, 0, 0, 0, .6, 0], cp: [0, 2, 3, 4, 0, 3, 4, 2], cv: .035, ec: 1, air: 1 },
  { bs: [1, 0, 0, .7, 0, .7, .5, 0], cp: [1, 0, 3, 4, 0, 3, 2, 4], ck: 'pluck', cv: .075, ki: [0, 4], cl: [2, 6], ha: .8, ld: 'flute' },
  { bs: [1, 0, .7, 0, .8, .6, 0, .7], cp: [0, 3, 4, 0, 2, 0, 4, 3], co: 12, cv: .042, ki: [0, 2, 4, 6], cl: [2, 6], ha: 1.2, ld: 'pluck' },
  { bs: [1, 0, 0, 0, .5, 0, 0, 0], cp: [1, 2, 3, 4, 3, 2, 4, 3], cv: .030, ec: 1, air: 1 },
  { bs: [1, 0, 0, 0, 0, 0, 0, 0], cp: [1, 0, 3, 0, 2, 0, 4, 0], co: 12, cv: .032, ec: 1, air: .5 },
  { bs: [1, .8, 1, .8, 1, .8, 1, .8], cp: [4, 0, 3, 4, 0, 3, 4, 2], ck: 'pluck', cv: .06, ki: [0, 2, 4, 6], cl: [2, 6], ha: 1.6, ld: 'lead' }
];
class Audio_ {
  constructor() { this.ctx = null; this.mv = .6; this.sv = .8; this.tr = 0; this.on = true; this.step = 0; this.next = 0; }
  start() {
    if (this.hold) return; if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) { const r = this.ctx.resume(); if (r && r.catch) r.catch(() => { }); } return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(c.destination); const lp = this.lpf = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = .3; lp.connect(comp); this.trk = g(1);
    this.mus = g(this.mv * .9); this.sfx = g(this.sv); this.an = c.createAnalyser(); this.an.fftSize = 128; this.an.smoothingTimeConstant = .75;
    const rv = c.createConvolver(), n = c.sampleRate * 2.4, ib = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ib.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); } rv.buffer = ib;
    this.rev = g(.32); this.rev.connect(rv); rv.connect(this.sfx); this.mrev = g(.30); const rv2 = c.createConvolver(); rv2.buffer = ib; this.mrev.connect(rv2); rv2.connect(this.trk);
    this.trk.connect(this.mus); this.mus.connect(this.an); this.mus.connect(lp); this.sfx.connect(lp);
    const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const v = g(0); s.connect(b); b.connect(v); v.connect(this.sfx); s.start(); return { b, v }; };
    this.roll = loop('bandpass', 300, 1.1); this.flow = loop('lowpass', 1300, .6); this.wind = loop('bandpass', 700, .9); this.sea = loop('lowpass', 520, .4); this.fallN = loop('bandpass', 1100, .4); this.deep = loop('lowpass', 210, .8); this.high = loop('bandpass', 420, 1.4); this.amb(this.am || {});
    this.next = c.currentTime + .1; this.timer = setInterval(() => this.tick(), 60);
  }
  vol(m, s) { this.mv = m; this.sv = s; if (this.ctx) { this.mus.gain.setTargetAtTime(this.on ? m * .9 : 0, this.ctx.currentTime, .08); this.sfx.gain.setTargetAtTime(s, this.ctx.currentTime, .05); } }
  play(i) { if (i === this.tr) return; this.tr = i; this.step = 0; if (!this.ctx) return; const t = this.ctx.currentTime, g = this.trk.gain; this.next = t + .75; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .5); g.setValueAtTime(1, t + .7); }
  /* Hintergrundklänge der Insel */
  amb(o) { this.am = o; if (!this.ctx) return; const t = this.ctx.currentTime, S = (n, v, k = .5) => n.v.gain.setTargetAtTime(v || 0, t, k), u = !!o.under; S(this.sea, u ? 0 : (o.sea || 0) * .20); S(this.fallN, u ? 0 : (o.fall || 0) * .16); S(this.deep, u ? .5 : 0, .15); S(this.high, u ? 0 : (o.high || 0) * .10); this.lpf.frequency.setTargetAtTime(u ? 850 : 20000, t, .12); }
  nature() { const o = this.am; if (!o || !this.ctx || o.under) return; const t = this.ctx.currentTime + .02, r = Math.random; if (this.sea && o.sea) this.sea.b.frequency.setTargetAtTime(420 + 260 * Math.sin(t * .55), t, .3); if (o.birds > .1 && r() < .020 * o.birds) { const b = 2300 + r() * 1700, n = 2 + Math.floor(r() * 4), v = .010 + r() * .014; for (let i = 0; i < n; i++) this.tone(t + i * (.09 + r() * .03), b * (1 + (r() - .5) * .2), .08, v, { to: b * (1.15 + r() * .5), td: .05, rev: this.rev }); } if (o.night > .5 && r() < .06 && !(o.high > .8)) for (let i = 0; i < 4; i++) this.tone(t + i * .045, 4300, .03, .006 * o.night, { a: .008 }); if (o.sea > .5 && o.birds > .4 && r() < .004) { this.tone(t, 1500, .28, .014, { type: 'triangle', to: 950, rev: this.rev }); this.tone(t + .34, 1400, .22, .011, { type: 'triangle', to: 900, rev: this.rev }); } }
  voice(k, t, m, v, bus, rev) { const f = 440 * Math.pow(2, (m - 69) / 12); if (k === 'pluck') { this.tone(t, f, .34, v, { type: 'triangle', lp: 2600, bus, rev }); this.tone(t, f * 2, .12, v * .35, { bus }); } else if (k === 'flute') { this.tone(t, f, .62, v * .62, { type: 'triangle', lp: 1900, a: .035, hold: .22, bus, rev }); this.tone(t, f * 1.003, .5, v * .40, { a: .05, hold: .2, bus, rev }); this.noise(t, .09, v * .10, 'bandpass', f * 2, 3, 0, bus); } else if (k === 'lead') { this.tone(t, f, .30, v * .42, { type: 'square', lp: 1700, a: .008, hold: .12, bus, rev }); this.tone(t, f * 1.006, .30, v * .30, { type: 'sawtooth', lp: 1500, a: .008, hold: .12, bus }); } else this.bell(t, m, v, bus, rev); }
  toggle() { this.on = !this.on; this.vol(this.mv, this.sv); return this.on; }
  tone(t, f, d, v, o = {}) {
    const c = this.ctx, s = c.createOscillator(), g = c.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.td || d));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .004)); if (o.hold) g.gain.setValueAtTime(v, t + o.hold); g.gain.exponentialRampToValueAtTime(.0001, t + d); let out = g;
    if (o.lp) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = o.lp; g.connect(b); out = b; } s.connect(g); out.connect(o.bus || this.sfx); if (o.rev) out.connect(o.rev); s.start(t); s.stop(t + d + .05);
  }
  noise(t, d, v, type, f, q = 1, to, bus) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(bus || this.sfx); s.start(t, Math.random()); s.stop(t + d + .02); }
  bell(t, m, v, bus, rev) { const f = 440 * Math.pow(2, (m - 69) / 12); this.tone(t, f, .9, v, { bus, rev }); this.tone(t, f * 3.98, .22, v * .30, { bus, rev }); this.tone(t, f * 2, .5, v * .14, { bus }); }
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') return; this.nature(); const T = TRACKS[this.tr], Y = STYLES[this.tr], e = 60 / T.bpm / 2; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .22) {
      const s = this.step % 64, bar = s >> 3, b = s & 7, t = this.next + (b & 1 ? e * T.swing : 0), ch = T.ch[bar], M = this.trk, rep = Math.floor(this.step / 64), f = m => 440 * Math.pow(2, (m - 69) / 12);
      if (this.on) {
        if (b === 0) for (let i = 1; i < 5; i++) for (const dt of [-4, 5]) { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f(ch[i]); o.detune.value = dt; l.type = 'lowpass'; l.frequency.setValueAtTime(T.pad * .5, t); l.frequency.linearRampToValueAtTime(T.pad, t + e * 4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.020, t + e * 2); g.gain.setValueAtTime(.020, t + e * 6.4); g.gain.linearRampToValueAtTime(0, t + e * 9); o.connect(l); l.connect(g); g.connect(M); g.connect(this.mrev); o.start(t); o.stop(t + e * 9.2); }
        if (Y.bs[b]) this.tone(t, f(ch[0] - 12 + (b === 3 || b === 7 ? 7 : 0)), e * 1.8, .22 * Y.bs[b], { type: 'triangle', lp: 500, bus: M, a: .01 });
        const cp = Y.cp[b]; if (cp) this.voice(Y.ck, t, ch[cp] + (Y.co || 0), Y.cv, M, this.mrev);
        const me = T.me[s]; if (me && (rep & 3) !== 3) { this.voice(Y.ld, t, me, .11, M, this.mrev); if (Y.ec) this.bell(t + e * 1.5, me, .035, M, this.mrev); }
        if (Y.ki) { this.noise(t, .05, (b & 1 ? .030 : .016) * Y.ha, 'highpass', 7500, .7, 0, M); if (Y.ki.includes(b)) this.tone(t, 120, .16, .30, { to: 46, td: .09, bus: M }); if (Y.cl.includes(b)) this.noise(t, .07, .035, 'bandpass', 2100, 1.4, 0, M); }
        else if (b === 0 || b === 4) this.noise(t, .4, .010 * Y.air, 'highpass', 5200, .5, 0, M);
      }
      this.next += e; this.step++;
    }
  }
  /* ---- Effekte ---- */
  fx(k, a = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime + .003, R = this.rev, r = Math.random();
    switch (k) {
      case 'drop': { const sc = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], n = (a.n || 1) - 1; this.tone(t, 520, .10, .16, { to: 1500, td: .07, rev: R }); this.bell(t + .04, 76 + sc[n % 10], .13, this.sfx, R); break; }
      case 'jump': this.tone(t, 210, .15, .30, { to: 560, td: .11 }); this.tone(t + .05, 320, .11, .14, { to: 820, td: .08, rev: R }); break;
      case 'hit': { const v = clamp(a.v / 11, .08, 1); if (a.soft) { this.tone(t, 150, .12, .32 * v, { to: 70 }); this.noise(t, .08, .10 * v, 'lowpass', 900); } this.tone(t, 2150 + r * 160, .16, .055 * v, { rev: R }); this.tone(t, 3480 + r * 200, .10, .035 * v, { rev: R }); this.tone(t, 620 + r * 60, .08, .09 * v); break; }
      case 'bump': this.tone(t, 240, .28, .34, { type: 'triangle', to: 720, td: .10, rev: R }); this.tone(t + .09, 700, .22, .14, { to: 300 }); break;
      case 'spring': this.tone(t, 170, .42, .32, { to: 900, td: .30, rev: R }); this.tone(t, 340, .42, .12, { to: 1800, td: .30 }); break;
      case 'boost': this.noise(t, .55, .26, 'bandpass', 500, 1.2, 4200); this.tone(t, 300, .4, .10, { to: 1200, rev: R }); break;
      case 'check': [72, 76, 79, 84, 88].forEach((m, i) => this.bell(t + i * .07, m, .15, this.sfx, R)); break;
      case 'splash': this.noise(t, .7, .42, 'lowpass', 2600, .7, 300); this.noise(t + .03, .35, .16, 'highpass', 3000); for (let i = 0; i < 6; i++) this.tone(t + .15 + i * .07 + Math.random() * .04, 300 + Math.random() * 400, .09, .10, { to: 900 + Math.random() * 500 }); break;
      case 'fall': this.tone(t, 700, .7, .12, { to: 160, rev: R }); break;
      case 'dry': [69, 65, 62, 57].forEach((m, i) => this.bell(t + i * .16, m, .15, this.sfx, R)); break;
      case 'respawn': this.tone(t, 260, .2, .22, { to: 760, td: .15, rev: R }); this.tone(t + .1, 380, .18, .15, { to: 1000, td: .12, rev: R }); break;
      case 'win': [65, 69, 72, 76, 77, 81, 84, 88, 93].forEach((m, i) => this.bell(t + i * .075, m, .16, this.sfx, R)); [65, 69, 72, 76].forEach(m => this.tone(t + .72, 440 * Math.pow(2, (m - 69) / 12), 2.4, .07, { type: 'triangle', a: .05, rev: R })); break;
      case 'medal': this.bell(t, 84 + (a.n || 0) * 4, .2, this.sfx, R); this.bell(t + .06, 91 + (a.n || 0) * 4, .1, this.sfx, R); break;
      /* Insel */
      case 'jump2': this.tone(t, 300, .16, .24, { to: 860, td: .12 }); this.tone(t + .04, 460, .13, .14, { to: 1300, td: .09, rev: R }); break;
      case 'puffup': this.tone(t, 180, .28, .18, { to: 420, td: .22 }); this.noise(t, .22, .05, 'bandpass', 700, 1, 1700); break;
      case 'step': if (a.wet) this.noise(t, .09, .05, 'bandpass', 1300 + r * 500, 1.2, 600); else { this.tone(t, 230 + r * 70, .05, .045, { to: 130 }); this.noise(t, .04, .020, 'bandpass', 2600 + r * 900, 1); } break;
      case 'shot': this.tone(t, 420, .12, .17, { to: 1250, td: .08 }); this.noise(t, .08, .05, 'highpass', 2600); break;
      case 'pop': this.tone(t, 900 + r * 300, .06, .15, { to: 260, td: .04 }); this.noise(t, .035, .10, 'highpass', 2400); break;
      case 'puff': this.noise(t, .32, .20, 'lowpass', 900, .7, 200); break;
      case 'throw': this.noise(t, .4, .16, 'bandpass', 320, 1, 900); this.tone(t, 130, .3, .16, { type: 'triangle', to: 240 }); break;
      case 'slam': this.tone(t, 110, .5, .55, { to: 34, td: .22 }); this.noise(t, .5, .34, 'lowpass', 700, .7, 110); break;
      case 'hurt': this.tone(t, 520, .24, .20, { type: 'triangle', to: 170, td: .18 }); this.noise(t, .16, .14, 'lowpass', 1300); break;
      case 'bossHit': this.tone(t, 260, .2, .26, { type: 'triangle', to: 90 }); this.tone(t, 1250 + r * 300, .1, .09, { to: 500 }); this.noise(t, .2, .18, 'lowpass', 1500, .7, 260); break;
      case 'sneeze': this.noise(t, .10, .10, 'highpass', 1900); this.noise(t + .15, .30, .20, 'bandpass', 1500, .8, 480); this.tone(t + .15, 480, .16, .10, { type: 'triangle', to: 260 }); break;
      case 'catch': this.tone(t, 340, .22, .20, { to: 1100, td: .16, rev: R }); this.tone(t + .1, 700, .2, .10, { to: 1500, td: .12, rev: R }); break;
      case 'bell': { const m = [72, 74, 76, 79, 81, 84, 86, 88][(a.n || 0) % 8]; this.bell(t, m, .24, this.sfx, R); this.bell(t, m + 12, .07, this.sfx, R); break; }
      case 'grow': for (let i = 0; i < 7; i++) this.bell(t + i * .09, 67 + [0, 4, 7, 12, 16, 19, 24][i], .09, this.sfx, R); this.tone(t, 160, .7, .12, { type: 'triangle', to: 420, td: .6 }); break;
      case 'zone': [62, 66, 69, 74, 78, 81, 86, 90, 93].forEach((m, i) => this.bell(t + .1 + i * .16, m, .13, this.sfx, R)); [50, 57, 62, 66, 69].forEach(m => this.tone(t, 440 * Math.pow(2, (m - 69) / 12), 4.4, .055, { type: 'triangle', a: 1.1, hold: 2.4, rev: R })); this.noise(t, 2.6, .07, 'bandpass', 500, .8, 6500); break;
      case 'shutter': this.noise(t, .035, .22, 'highpass', 2100); this.noise(t + .09, .05, .17, 'highpass', 1500); break;
      case 'coin': this.bell(t, 88, .14, this.sfx, R); this.bell(t + .07, 93, .14, this.sfx, R); break;
      case 'no': this.tone(t, 240, .12, .16, { type: 'triangle', to: 190 }); this.tone(t + .12, 200, .16, .16, { type: 'triangle', to: 150 }); break;
      case 'voice': { const f = 330 * (a.v || 1) * (1 + (r - .5) * .34); this.tone(t, f, .075, .085, { type: 'triangle', to: f * (.85 + Math.random() * .5), td: .06, lp: 2400 }); this.tone(t, f * 2.02, .05, .025); break; }
      case 'low': this.bell(t, 88, .09, this.sfx, R); this.bell(t + .14, 83, .09, this.sfx, R); break;
      case 'hover': this.tone(t, 1250, .05, .025); break;
      case 'click': this.tone(t, 640, .07, .12, { to: 1150, td: .05 }); this.tone(t + .03, 1900, .06, .05, { rev: R }); break;
      case 'open': this.tone(t, 420, .16, .09, { to: 980, td: .12, rev: R }); this.bell(t + .05, 88, .05, this.sfx, R); break;
      case 'close': this.tone(t, 900, .13, .08, { to: 380, td: .11 }); break;
    }
  }
  loops(o) {
    if (!this.ctx) return; const t = this.ctx.currentTime, s = clamp(o.speed / 12, 0, 1.3);
    this.roll.v.gain.setTargetAtTime(o.ground && !o.slide ? s * .13 : 0, t, .05); this.roll.b.frequency.setTargetAtTime(170 + s * 620, t, .05);
    this.flow.v.gain.setTargetAtTime(o.slide ? .10 + s * .13 : 0, t, .10); this.flow.b.frequency.setTargetAtTime(700 + s * 1500, t, .1);
    this.wind.v.gain.setTargetAtTime(o.fan ? .16 : clamp((o.speed - 9) / 60, 0, .10), t, .12); this.wind.b.frequency.setTargetAtTime(o.fan ? 950 : 600 + s * 500, t, .1);
  }
}
