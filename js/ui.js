'use strict';
/* Blubb – Oberfläche des Automaten: Fenster, Dock, Anzeigen. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmtT = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + s.toFixed(1).padStart(4, '0').replace('.', ','); };
const SKINS = [
  { n: 'Goldfisch', need: 0, a: '#ff7a12', b: '#ffc98a', f: '#ffa733', s: '' },
  { n: 'Clownfisch', need: 3, a: '#ff6a00', b: '#ff9a3c', f: '#ff7d14', s: 'clown' },
  { n: 'Kampffisch', need: 7, a: '#1550e8', b: '#19b4ff', f: '#e0217f', s: '' },
  { n: 'Neontetra', need: 12, a: '#39546b', b: '#c9d6dd', f: '#f04a4a', s: 'neon' },
  { n: 'Koi', need: 17, a: '#fffaf2', b: '#ffffff', f: '#fff1e2', s: 'koi' },
  { n: 'Polarfisch', need: 22, a: '#16d8b0', b: '#9d7bff', f: '#49e6ff', s: '' }
];
function fishSvg(k, i) {
  const x = k.s === 'clown' ? '<path d="M33 17q-5 13 0 27M52 15q5 15 0 32" stroke="#fff" stroke-width="6" fill="none"/>' : k.s === 'neon' ? '<path d="M20 27q22-9 46 1" stroke="#19e3ff" stroke-width="5" fill="none"/><path d="M44 38q12 0 22-6" stroke="#ff2f3f" stroke-width="6" fill="none"/>' : k.s === 'koi' ? '<path d="M28 15q12 14 24 0zM50 44q6-12 16-10l-4 6zM22 38q8-4 12 6z" fill="#ff4a1c"/>' : '';
  return `<svg viewBox="0 0 100 62" aria-hidden="true"><defs><linearGradient id="fb${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.a}"/><stop offset="1" stop-color="${k.b}"/></linearGradient><clipPath id="fc${i}"><path d="M10 31Q24 10 50 14 66 18 72 31 66 44 50 47 24 52 10 31Z"/></clipPath></defs>
  <path d="M66 31Q84 4 96 10 88 24 88 31 88 40 96 53 82 57 66 31Z" fill="${k.f}"/><path d="M34 15Q46 0 62 8L58 19Z" fill="${k.f}"/><path d="M42 47Q48 60 58 56L56 44Z" fill="${k.f}"/><path d="M10 31Q24 10 50 14 66 18 72 31 66 44 50 47 24 52 10 31Z" fill="url(#fb${i})"/><g clip-path="url(#fc${i})">${x}<path d="M12 28Q28 11 54 16 40 22 12 28Z" fill="#fff" opacity=".55"/></g><path d="M40 34Q52 32 54 42 44 44 40 34Z" fill="${k.f}" opacity=".9"/><circle cx="24" cy="27" r="6.4" fill="#fff"/><circle cx="22.6" cy="27" r="4.1" fill="#0a1722"/><circle cx="21" cy="25" r="1.5" fill="#fff"/></svg>`;
}
const medal = on => `<svg class="medal${on ? ' on' : ''}" viewBox="0 0 40 48" aria-hidden="true"><path d="M20 2C28 15 37 22 37 31A17 16 0 0 1 3 31C3 22 12 15 20 2Z"/><path class="g" d="M20 7C25 16 31 21 31 27 24 23 15 23 9 27 9 21 15 16 20 7Z"/></svg>`;

const UI = {
  z: 10, open_: null,
  init(G) {
    this.G = G;
    $$('[data-win]').forEach(b => b.onclick = () => this.win(b.dataset.win)); $$('#menu .win .x').forEach(b => b.onclick = () => this.close(b.closest('.win').id)); $('#bExit').onclick = () => G.app.toIsle();
    $$('#menu .win').forEach(w => this.drag(w));
    $('#go').onclick = () => G.startLevel(G.nextLevel());
    /* Player */
    $('#pPlay').onclick = () => $('#player').classList.toggle('off', !G.au.toggle()); const go = d => { G.au.play((G.au.tr + d + 3) % 3); this.track(); }; $('#pPrev').onclick = () => go(-1); $('#pNext').onclick = () => go(1);
    $('#eq').innerHTML = '<i></i>'.repeat(14); this.eq = $$('#eq i');
    /* Pause / Ergebnis */
    $('#bPause').onclick = () => G.pause(true); $('#pGo').onclick = () => G.pause(false); $('#pRe').onclick = $('#rRe').onclick = () => G.startLevel(G.L.i); $('#pMenu').onclick = $('#rMenu').onclick = () => G.toMenu(); $('#rNext').onclick = () => G.L.i < 8 ? G.startLevel(G.L.i + 1) : G.app.toIsle();
    this.maps = LEVELS.map((d, i) => this.map(buildLevel(i))); this.dial(); this.refresh();
  },
  track() { $('#pName').textContent = TRACKS[this.G.au.tr].name; $('#player').classList.toggle('off', !this.G.au.on); },
  win(id) { const w = $('#' + id); if (this.open_ === id) return this.close(id); if (this.open_) $('#' + this.open_).hidden = true; this.open_ = id; this.G.app.bindSettings(); w.style.transform = ''; w.hidden = false; $('#menu').classList.add('has'); this.refresh(); this.G.au.fx('open'); const f = w.querySelector('.body button:not(:disabled),input'); if (f) f.focus({ preventScroll: true }); },
  close(id) { $('#' + id).hidden = true; if (this.open_ === id) this.open_ = null; $('#menu').classList.remove('has'); this.G.au.fx('close'); },
  drag(w) { const t = w.querySelector('.tb'); let o = null, x = 0, y = 0; t.onpointerdown = e => { if (e.target.closest('button') || innerWidth < 760) return; const m = new DOMMatrix(getComputedStyle(w).transform); x = m.e; y = m.f; o = [e.clientX, e.clientY]; t.setPointerCapture(e.pointerId); }; t.onpointermove = e => { if (o) w.style.transform = `translate(${x + e.clientX - o[0]}px,${y + e.clientY - o[1]}px)`; }; t.onpointerup = t.onpointercancel = () => o = null; },
  map(L) {           // echte Strecke als Vorschaubild
    const P = [L.start.p]; for (const w of L.wp) P.push(w.p || add(w.ride.c0, mul(w.ride.m.d, .5))); let a = [1e9, 1e9], b = [-1e9, -1e9]; P.forEach(p => { a = [Math.min(a[0], p[0]), Math.min(a[1], p[2])]; b = [Math.max(b[0], p[0]), Math.max(b[1], p[2])]; });
    const W = b[0] - a[0], H = b[1] - a[1], s = Math.min(116 / (W || 1), 62 / (H || 1)), ox = 80 - W * s / 2, oy = 47 - H * s / 2; const Q = P.map(p => [(ox + (p[0] - a[0]) * s).toFixed(1), (oy + (p[2] - a[1]) * s).toFixed(1)]); const e = Q[Q.length - 1];
    return `<svg viewBox="0 0 160 94" aria-hidden="true"><polyline points="${Q.join(' ')}" class="sh"/><polyline points="${Q.join(' ')}" class="tr"/><circle cx="${Q[0][0]}" cy="${Q[0][1]}" r="4.2" class="st"/><circle cx="${e[0]}" cy="${e[1]}" r="6" class="en"/></svg>`;
  },
  stars() { return Object.values(this.G.save.best).reduce((s, b) => s + b.m.filter(Boolean).length, 0); },
  refresh() {
    const S = this.G.save, st = this.stars(), nx = this.G.nextLevel(); $('#goSub').textContent = `Level ${nx + 1}: ${LEVELS[nx].name}`; $$('.total').forEach(e => e.textContent = st + ' / 27');
    $('#worlds').innerHTML = WORLDS.map((w, wi) => `<section><h3>${w.name} <small>${w.line}</small></h3><div class="tiles">${LEVELS.map((l, i) => { if (l.w !== wi) return ''; const b = S.best[i], ok = i === 0 || S.best[i - 1]; return `<button class="tile w${wi}" data-l="${i}" ${ok ? '' : 'disabled'} aria-label="Level ${i + 1}: ${l.name}${ok ? '' : ', noch gesperrt'}"><span class="map">${this.maps[i]}${ok ? '' : '<svg class="lock" viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>'}</span><b>${i + 1}. ${l.name}</b><span class="info"><span>${[0, 1, 2].map(k => medal(b && b.m[k])).join('')}</span>${b ? fmtT(b.t) : ''}</span></button>`; }).join('')}</div></section>`).join('');
    $$('#worlds .tile').forEach(b => b.onclick = () => this.G.startLevel(+b.dataset.l));
    $('#skins').innerHTML = SKINS.map((k, i) => `<button class="tile skin" data-s="${i}" ${st >= k.need ? '' : 'disabled'} aria-pressed="${S.skin === i}"><span class="tank">${fishSvg(k, i)}</span><b>${k.n}</b><span class="info">${st >= k.need ? (S.skin === i ? 'Schwimmt gerade' : 'Auswählen') : `Ab ${k.need} Tropfen-Medaillen`}</span></button>`).join('');
    $$('#skins .tile').forEach(b => b.onclick = () => { S.skin = +b.dataset.s; this.G.store(); this.refresh(); this.G.burst(); });
  },
  dial() { let t = ''; for (let i = 0; i <= 10; i++) { const a = (-215 + i * 25) * RAD, c = Math.cos(a), s = Math.sin(a), r = i % 2 ? 38 : 35; t += `<line x1="${50 + c * r}" y1="${50 + s * r}" x2="${50 + c * 42}" y2="${50 + s * 42}"/>`; } $('#ticks').innerHTML = t; let u = ''; for (let i = 0; i < 12; i++) { const a = i * 30 * RAD, c = Math.cos(a), s = Math.sin(a); u += `<line x1="${50 + c * (i % 3 ? 38 : 34)}" y1="${50 + s * (i % 3 ? 38 : 34)}" x2="${50 + c * 42}" y2="${50 + s * 42}"/>`; } $('#cticks').innerHTML = u; },
  frame(G, dt) {
    if (G.mode === 'menu') {
      const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60; $('#hh').setAttribute('transform', `rotate(${h * 30} 50 50)`); $('#hm').setAttribute('transform', `rotate(${m * 6} 50 50)`); $('#hs').setAttribute('transform', `rotate(${Math.floor(s) * 6} 50 50)`);
      if (G.au.an) { const a = this.fa || (this.fa = new Uint8Array(64)); G.au.an.getByteFrequencyData(a); this.eq.forEach((e, i) => e.style.transform = `scaleY(${.06 + a[1 + i * 2] / 255 * .94})`); }
      return;
    }
    const s = G.sim; if (!s) return; const w = s.water; this.wv = damp(this.wv ?? 1, w, 5, dt); $('#wFill').setAttribute('transform', `translate(${(-G.time * 22 % 40).toFixed(1)} ${(88 - this.wv * 76).toFixed(1)})`);
    this.txt('#wPct', Math.ceil(w * 100) + ' %'); this.txt('#nD', s.got + ' / ' + G.L.drops.length); this.txt('#tm', fmtT(s.time)); $('#hud').classList.toggle('low', w < .25);
    const v = Math.hypot(...s.v) * 3.6; this.sp = damp(this.sp || 0, v, 9, dt); $('#needle').setAttribute('transform', `rotate(${-215 + clamp(this.sp, 0, 80) / 80 * 250} 50 50)`); this.txt('#kmh', String(Math.round(this.sp)));
  },
  c: {}, txt(k, v) { if (this.c[k] !== v) { this.c[k] = v; $(k).textContent = v; } },
  toast(t, ms = 3200) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), ms); },
  title(L) { const e = $('#title'); e.querySelector('b').textContent = L.name; e.querySelector('span').textContent = `${WORLDS[L.w].name}, Level ${L.i + 1}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  screen(m) { if (m !== 'play') $('#toast').classList.remove('on'); $('#menu').hidden = m !== 'menu'; $('#hud').hidden = m === 'menu' || m === 'result'; $('#pause').hidden = m !== 'pause'; $('#result').hidden = m !== 'result'; const f = { pause: '#pGo', result: '#rNext' }[m]; if (f) $(f).focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); },
  result(G, m, best, rec) {
    const s = G.sim; $('#rName').textContent = G.L.name; $('#rT').textContent = fmtT(s.time); $('#rB').textContent = rec ? 'Neue Bestzeit!' : 'Bestzeit ' + fmtT(best.t);
    const tx = ['Teich erreicht', `Alle Tropfen (${s.got} / ${G.L.drops.length})`, `Unter ${fmtT(G.L.par)}`]; $('#rM').innerHTML = tx.map((t, i) => `<li class="${m[i] ? 'on' : ''}" style="--d:${.25 + i * .28}s">${medal(m[i])}<span>${t}</span></li>`).join(''); m.forEach((x, i) => x && setTimeout(() => G.mode === 'result' && G.au.fx('medal', { n: i }), 350 + i * 280));
    $('#rNext').textContent = G.L.i < 8 ? 'Nächstes Level' : 'Zurück zur Insel'; const st = this.stars(), nu = SKINS.find(k => k.need > G.starsBefore && k.need <= st); $('#rNew').hidden = !nu; if (nu) $('#rNew').textContent = `Neu im Aquarium: ${nu.n}`;
  }
};
