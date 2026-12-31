'use strict';
/* Glanzinsel – Klammer um beide Spiele: Laden, Schleife, Eingabe, Einstellungen. */
const SKEY = 'glanzset', wait = ms => new Promise(r => setTimeout(r, ms)), frame1 = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });

class App {
  constructor() {
    this.set = { mus: .6, sfx: .8, cam: 1, q: matchMedia('(pointer: coarse)').matches ? 1 : 2, lock: 0 }; try { Object.assign(this.set, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { }
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.touch = false; this.radio = null; this.cur = null; this.busy = false; this.au = new Audio_(); this.au.mv = this.set.mus; this.au.sv = this.set.sfx; this.fr = []; this.scl = { isle: 1, cab: 1 };
  }
  async boot() {
    const bar = $('#lBar'), step = async (p, t) => { bar.style.width = p + '%'; if (t) $('#lTxt').textContent = t; await frame1(); };
    await step(4); const g = this.g = new Gfx($('#gl')); g.quality = this.set.q; WorldGfx.programs(g); await step(12, 'Hügel werden aufgeschüttet'); this.W = new World(); await step(42, 'Fenster werden geputzt'); const R = this.R = new WorldGfx(g, this.W); let n = 0; const T = { Netze: 'Fenster werden geputzt', Gelände: 'Hügel werden begrünt', Bauten: 'Lampen werden angeschlossen', Pflanzen: 'Bäume werden gegossen', Himmel: 'Wolken werden aufgeblasen' };
    let last = performance.now(); for (const k of R.build()) { n++; if (performance.now() - last > 30) { await step(42 + Math.min(44, n * 2.2), T[k]); last = performance.now(); } } for (const k of ['rotor', 'balloon', 'fanB']) R.M[k] = g.M[k]; R.M.gtree = g.up(PROPS.tree(false)); await step(88, 'Blasen werden gepustet');
    this.blubb = new Game(this); this.isle = new Isle(this); WUI.init(this); this.bindSettings(); this.input(); await step(94); this.cur = this.isle; this.isle.title(); this.isle.update(.016); this.isle.render(); await step(100); $('#load').classList.add('out'); setTimeout(() => $('#load').hidden = true, 700);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { R.signs(); }); this.last = performance.now(); requestAnimationFrame(t => this.loop(t));
  }
  loop(t) {
    requestAnimationFrame(q => this.loop(q)); const dt = (t - this.last) / 1000; this.last = t; if (dt <= 0 || this.busy || this.dead || this.ext) return; const g = this.g, c = this.cur;
    if (dt < .2 && !g.tq) { this.fr.push(dt); if (this.fr.length > 70) { const a = this.fr.sort((x, y) => x - y)[40]; this.fr.length = 0; if (a > .0235 && !this.capped) { const b = this.fb; if (!b || a < b.a * .9) this.fb = { a, s: g.scale, d: g.det, n: 0 }; else if (++b.n >= 3) { this.capped = 1; g.scale = b.s; g.det = b.d; return; } if (g.scale > .8 || g.det <= .45 && g.scale > .5) g.scale *= .85; else if (g.det > .45) g.det -= .2; } } }
    this.padUI(); c.update(Math.min(dt, .05)); if (this.cur !== c) return; g.time(true); c.render(); g.time(false);
  }
  /* Menüs mit dem Gamepad: Steuerkreuz oder Stick wählt, A drückt, B geht zurück */
  padUI() {
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null; if (!gp) return; const P = this.pb || [], b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), ax = i => gp.axes[i] || 0;
    const now = this.pb = [b(0), b(1), b(9), b(12) || ax(1) < -.6, b(13) || ax(1) > .6, b(14) || ax(0) < -.6, b(15) || ax(0) > .6], C = this.cur, isl = C === this.isle; if (!this.fading && C.mode === 'play' && !(isl && WUI.cur)) return; this.isle.gpB = gp.buttons.map(q => q.pressed); this.blubb.gpA = b(0); this.blubb.gpS = b(9); if (this.fading) return;
    const H = now.map((v, i) => v && !P[i]); if (!H.some(Boolean)) return; this.au.start(); document.body.classList.add('pad'); if (H[2] && isl && C.mode === 'play') { WUI.close(); return; } if (H[2] && !isl && C.mode === 'pause') { C.pause(false); return; }
    if (H[1]) { C.key({ code: 'Escape', target: document.body, preventDefault() { } }, true); return; }
    const seen = e => !e.disabled && e.getClientRects().length > 0, wins = $$('.win').filter(seen), root = isl ? (WUI.cur ? $('#fon') : $('#wt')) : wins.length ? wins[wins.length - 1] : $('#menu'), L = [...root.querySelectorAll('button')].filter(seen), cur = L.includes(document.activeElement) ? document.activeElement : null; if (!L.length) return;
    if (H[0] || H[2]) { (cur || root.querySelector('.gel.big') || L[0]).click(); return; } if (!H.slice(3).some(Boolean)) return;
    if (!cur) { (root.querySelector('.gel.big') || L[0]).focus(); return; } const d = H[3] ? [0, -1] : H[4] ? [0, 1] : H[5] ? [-1, 0] : [1, 0], mid = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, m = mid(cur); let best = null, bd = 1e9;
    for (const e of L) { const q = mid(e), x = q[0] - m[0], y = q[1] - m[1], al = x * d[0] + y * d[1], s = al + (Math.abs(x * d[1]) + Math.abs(y * d[0])) * 4; if (e !== cur && al > 4 && s < bd) { bd = s; best = e; } } if (best) { best.focus(); this.au.fx('hover'); }
  }
  /* weiche Blende, dahinter wird umgebaut */
  async fadeTo(f) { if (this.fading) return; this.fading = true; const w = $('#wipe'); w.classList.add('on'); await wait(420); this.busy = true; await frame1(); try { f(); } finally { this.busy = false; } await frame1(); await frame1(); w.classList.remove('on'); this.fading = false; }
  toBlubb() { const I = this.isle; if (this.fading) return; I.store(); if (document.pointerLockElement) document.exitPointerLock(); I.cine = { k: 'arcade', t: 0, d: 9 }; this.au.fx('zone'); setTimeout(() => this.fadeTo(() => { I.cine = null; I.keys = {}; this.scl.isle = this.g.scale; this.scl.det = this.g.det; this.g.det = .4; this.g.scale = this.scl.cab; this.au.amb({}); this.cur = this.blubb; WUI.screen('cab'); this.blubb.enter(); }), 420); }
  toIsle() { if (this.fading) return; this.au.fx('close'); this.fadeTo(() => { const B = this.blubb; B.mode = 'off'; B.keys = {}; if (UI.open_) UI.close(UI.open_); this.scl.cab = this.g.scale; this.g.scale = this.scl.isle; this.g.det = this.scl.det || 1; this.au.loops({ speed: 0 }); this.cur = this.isle; this.isle.back(); }); }
  /* ---- Andere Spiele der Spielhalle: laufen in einem eigenen Rahmen, die Insel schläft so lange ---- */
  toGame(G, q) {
    if (this.fading || this.ext) return; const I = this.isle, go = () => this.fadeTo(() => this.openGame(G)); if (document.pointerLockElement) document.exitPointerLock(); if (I.mode === 'play') I.store(); this.au.fx('zone');
    if (q) { I.cine = { k: 'arcade', t: 0, d: 9, at: q.p, sc: q.s }; setTimeout(go, 420); } else go();
  }
  openGame(G) {
    const I = this.isle, F = document.createElement('iframe'); I.cine = null; I.keys = {}; this.ext = { G, F, von: I.mode }; this.au.loops({ speed: 0 }); this.au.amb({}); this.au.hold = true; if (this.au.ctx) this.au.ctx.suspend(); WUI.screen('ext'); $('#extN').textContent = G.n; $('#extL').hidden = false; $('#extL b').textContent = G.n + ' startet';
    F.title = G.n; F.allow = 'fullscreen; gamepad; autoplay'; F.onload = () => { if (!F.src) return; $('#extL').hidden = true; F.focus(); }; $('#extF').append(F);
    setTimeout(() => { if (this.ext && this.ext.F === F) F.src = G.url; }, 650); /* erst die Blende weg, dann laden: grosse Spiele blockieren beim Aufbau kurz alles */
  }
  closeGame() {
    const E = this.ext; if (!E || this.fading) return; if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    this.fadeTo(() => { E.F.remove(); if (E.weg) { location.reload(); return; } this.ext = null; this.au.hold = false; this.au.start(); this.fr.length = 0; if (E.von === 'title') this.isle.title(); else this.isle.back(); });
  }
  fullGame() { const E = this.ext; if (!E) return; const r = E.F.requestFullscreen ? E.F.requestFullscreen() : null; if (r) r.catch(() => WUI.toast('Vollbild ist hier nicht erlaubt.')); else WUI.toast('Vollbild ist hier nicht erlaubt.'); E.F.focus(); }
  /* ---- Einstellungen, für beide Spiele gleich ---- */
  saveSet() { try { localStorage.setItem(SKEY, JSON.stringify(this.set)); } catch (e) { } }
  quality(q) { const g = this.g; this.fb = null; this.capped = 0; this.set.q = g.quality = q; g.scale = this.scl.isle = this.scl.cab = 1; if (this.cur !== this.blubb) g.det = 1; this.scl.det = 1; g.w = 0; this.R.farAt = null; if (this.cur === this.blubb) this.blubb.requality(); else this.R.requality(); this.saveSet(); }
  bindSettings() {
    const S = this.set; for (const b of $$('.sets')) {
      if (!b.children.length) {
        const id = 's' + Math.random().toString(36).slice(2, 7); b.innerHTML = [['mus', 'Musik', 0, 1, .05], ['sfx', 'Geräusche', 0, 1, .05], ['cam', 'Kameratempo', .4, 2, .1]].map(([k, n, a, z, s]) => `<label for="${id + k}">${n}</label><input type="range" id="${id + k}" data-k="${k}" min="${a}" max="${z}" step="${s}">`).join('') + `<span class="lab">Grafik</span><div class="seg" role="group" aria-label="Grafik">${['Leicht', 'Mittel', 'Schön'].map((n, i) => `<button data-q="${i}">${n}</button>`).join('')}</div><span class="lab mo">Maus einfangen</span><div class="seg mo" role="group" aria-label="Maus einfangen"><button data-l="0">Aus</button><button data-l="1">An</button></div>`;
        b.querySelectorAll('input').forEach(e => e.oninput = () => { S[e.dataset.k] = +e.value; if (e.dataset.k === 'mus') this.unmute(); this.au.vol(S.mus, S.sfx); this.saveSet(); this.bindSettings(); }); b.querySelectorAll('[data-q]').forEach(e => e.onclick = () => { this.quality(+e.dataset.q); this.bindSettings(); }); b.querySelectorAll('[data-l]').forEach(e => e.onclick = () => { S.lock = +e.dataset.l; this.saveSet(); this.bindSettings(); });
      }
      b.querySelectorAll('input').forEach(e => { e.value = S[e.dataset.k]; e.style.setProperty('--v', (e.value - e.min) / (e.max - e.min) * 100 + '%'); }); b.querySelectorAll('[data-q]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.q === S.q)); b.querySelectorAll('[data-l]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.l === +S.lock));
    }
  }
  /* ---- Eingabe ---- */
  input() {
    const cv = $('#gl'), P = new Map(), knob = $('#knob'), stick = $('#stick'), turn = (dx, dy) => { const c = this.cur.cam, k = this.set.cam * (this.isle.cam1 && this.cur === this.isle ? .6 / this.isle.cam1.z : 1); c.yaw -= dx * .0052 * k; c.pitch = clamp(c.pitch + dy * .0036 * k, this.cur === this.isle ? -.55 : -.12, 1.25); c.man = 0; };
    addEventListener('keydown', e => { if (e.target.matches && e.target.matches('input') && e.code !== 'Escape') return; if (e.ctrlKey || e.metaKey || e.altKey || this.ext) return; this.au.start(); if (!this.fading) this.cur.key(e, true); }); addEventListener('keyup', e => { if (!this.ext) this.cur.key(e, false); }); addEventListener('blur', () => { this.isle.keys = {}; this.blubb.keys = {}; this.isle.stick = this.blubb.stick = null; this.isle.tJump = this.isle.tRoll = false; stick.classList.remove('on'); P.clear(); });
    document.addEventListener('visibilitychange', () => { if (this.ext) return; const c = this.au.ctx; if (document.hidden) { if (this.cur === this.blubb) this.blubb.pause(true); else this.isle.store(); if (c) c.suspend(); } else { if (c) c.resume(); this.last = performance.now(); } }); addEventListener('pagehide', () => { if (!this.ext) this.isle.store(); });
    addEventListener('pointerdown', e => { this.au.start(); document.body.classList.remove('pad'); const t = e.pointerType === 'touch'; if (t !== this.touch) { this.touch = t; document.body.classList.toggle('touch', t); } }, true);
    for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => this.au.start(), true); document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) this.lkOk = 1; });
    document.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('button'); if (b && b !== this.hov) { this.hov = b; if (!b.disabled && !b.dataset.quiet && e.pointerType === 'mouse') this.au.fx('hover'); } if (!b) this.hov = null; }); document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.dataset.quiet) this.au.fx('click'); }, true);
    cv.onpointerdown = e => {
      if (e.button > 2 || this.fading) return; if (document.pointerLockElement === cv) { this.cur.tap(e); return; } const C = this.cur, t = e.pointerType === 'touch'; if (!C.canDrag()) { P.set(e.pointerId, { x: e.clientX, y: e.clientY, t0: performance.now(), mv: 0, off: 1 }); return; } try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      const st = t && e.clientX < innerWidth * .46 && ![...P.values()].some(q => q.st); P.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, st, t0: performance.now(), mv: 0 }); if (st) { C.stick = [0, 0]; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on'); knob.style.transform = ''; }
      if (!t && this.set.lock && C === this.isle && C.mode === 'play' && cv.requestPointerLock) { P.clear(); try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => this.noLock()); } catch (x) { this.noLock(); } }
    };
    cv.onpointermove = e => { if (document.pointerLockElement === cv) { if (this.cur.canDrag()) turn(e.movementX, e.movementY); return; } const q = P.get(e.pointerId); if (!q || q.off) return; const C = this.cur; if (q.st) { const dx = e.clientX - q.ox, dy = e.clientY - q.oy, l = Math.hypot(dx, dy), k = Math.min(1, l / 58), a = l > 6 ? [dx / l * k, dy / l * k] : [0, 0]; if (C.stick) C.stick = a; knob.style.transform = `translate(${a[0] * 44}px,${a[1] * 44}px)`; } else { const dx = e.clientX - q.x, dy = e.clientY - q.y; q.mv += Math.abs(dx) + Math.abs(dy); if (C.canDrag()) turn(dx, dy); q.x = e.clientX; q.y = e.clientY; } };
    const up = e => { const q = P.get(e.pointerId); P.delete(e.pointerId); if (!q) return; if (q.st) { this.isle.stick = this.blubb.stick = null; stick.classList.remove('on'); } else if (e.type === 'pointerup' && q.mv < 8 && performance.now() - q.t0 < 320) this.cur.tap(e); }; cv.onpointerup = cv.onpointercancel = up; cv.oncontextmenu = e => e.preventDefault(); $('#bJump').onpointerdown = e => { e.preventDefault(); this.blubb.inp.jump = true; };
    addEventListener('wheel', e => { const C = this.cur, k = 1 + Math.sign(e.deltaY) * .08; if (C.mode !== 'play' || WUI.cur && C === this.isle) return; if (C === this.blubb) C.zoom = clamp((C.zoom || 1) * k, .7, 1.7); else if (C.cam1) C.cam1.z = clamp(C.cam1.z / k, 1, 4); else C.cam.zoom = clamp(C.cam.zoom * k, .55, 2.2); }, { passive: true });
  }
  unmute() { if (this.au.on) return; this.au.on = true; this.au.vol(this.au.mv, this.au.sv); UI.track(); }
  noLock() { if (this.lkOk) return; this.set.lock = 0; this.saveSet(); this.bindSettings(); WUI.toast('Hier lässt sich die Maus nicht einfangen. Ziehen geht weiterhin.'); }
}
const failMsg = (m, h) => { const e = $('#fail'); e.hidden = false; if (h) e.querySelector('h2').textContent = h; e.querySelector('p').textContent = m; e.querySelector('button').onclick = () => location.reload(); $('#load').hidden = true; for (const k of ['#world', '#cab']) $(k).hidden = true; if (window.A) A.dead = true; };
window.A = new App();
$('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); if (A.ext) { A.ext.weg = 1; return; } if (A.isle && A.isle.mode === 'play' && !A.isle.boss) A.isle.store(); if (A.au.ctx) A.au.ctx.suspend(); failMsg('Die Grafikkarte hat die Verbindung getrennt. Lade die Seite neu, dein Spielstand ist gespeichert.', 'Kurze Unterbrechung'); });
A.ready = A.boot().then(() => {
  const h = window.claude && window.claude.hot; if (!h) return; if (h.snapshot) h.snapshot(() => ({ play: A.isle.mode === 'play', cab: A.cur === A.blubb })); const go = d => { if (d && d.play) { A.isle.play(false); } }; h.ready ? h.ready(go) : go(h.data);
}).catch(e => { console.error(e); failMsg(/WebGL2/.test(e.message) ? 'Dein Browser stellt kein WebGL 2 bereit. Aktuelle Versionen von Chrome, Edge, Firefox und Safari können das; manchmal hilft es, die Hardwarebeschleunigung einzuschalten.' : 'Beim Start ist etwas schiefgegangen: ' + e.message); });
