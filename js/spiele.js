'use strict';
/* Spielhalle: Liste aller fremden Spiele.
   Neues Spiel dazu: Ordner nach spiele/<name>/ legen (mit index.html) und hier einen Eintrag ergänzen.
   Die ersten sechs stehen als Automat in der Spielhalle, alle zusammen im Menü unter „Spiele“.
   n Name, d Beschreibung, url Startseite, online Adresse auf GitHub Pages (nur wenn das Spiel ein eigenes Repo hat), c Gehäusefarbe, m Leuchtschild (hell, mittel, dunkel),
   mal(c) malt den Bildschirm auf eine Fläche von 256 x 256. */
const MAL = {
  grund(c, farben) { const g = c.createLinearGradient(0, 0, 0, 256); farben.forEach((f, i) => g.addColorStop(i / (farben.length - 1), f)); c.fillStyle = g; c.fillRect(0, 0, 256, 256); },
  kreis(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); },
  eck(c, p, f) { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); },
  wolke(c, x, y, s) { for (const [a, b, r] of [[-22, 4, 14], [0, -5, 20], [23, 4, 15]]) MAL.kreis(c, x + a * s, y + b * s, r * s, 'rgba(255,255,255,.88)'); },
  sterne(c, n) { for (let i = 0; i < n; i++) MAL.kreis(c, (i * 97 + 31) % 256, (i * 61 + 17) % 256, .8 + (i * 7) % 3 * .6, 'rgba(255,255,255,.9)'); },
  glanz(c) { const g = c.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,.04)'); c.fillStyle = g; c.beginPath(); c.ellipse(128, -8, 190, 96, 0, 0, Math.PI * 2); c.fill(); },
  planet(c, x, y, r, hell, dunkel, ring) {
    const halb = (a, b) => { c.strokeStyle = ring; c.lineWidth = r * .2; c.beginPath(); c.ellipse(x, y, r * 1.75, r * .46, -.32, a, b); c.stroke(); };
    if (ring) halb(Math.PI, Math.PI * 2); const g = c.createRadialGradient(x - r * .4, y - r * .45, r * .1, x, y, r * 1.05); g.addColorStop(0, hell); g.addColorStop(1, dunkel); MAL.kreis(c, x, y, r, g); if (ring) halb(0, Math.PI);
  }
};

const SPIELE = [
  {
    id: 'raidtown', n: 'Raidtown', d: 'Bau dein Dorf auf, bilde Truppen aus und erobere die Burgen der Insel.', url: 'spiele/raidtown/index.html', online: '/raidtown/', c: '#8fd62e', m: ['#d6ff7c', '#6cc614', '#3d9a06'],
    mal(c) {
      MAL.grund(c, ['#2f9be8', '#9fe0ff', '#eafaff']); MAL.wolke(c, 54, 74, 1); MAL.wolke(c, 214, 98, .8); c.fillStyle = '#5cb81c'; c.beginPath(); c.ellipse(128, 262, 190, 84, 0, 0, Math.PI * 2); c.fill();
      const zinnen = (x, y, w, n) => { for (let i = 0; i < n; i++) c.fillRect(x + i * w * 2, y - w, w, w + 1); }; c.fillStyle = '#b9bfcc'; c.fillRect(82, 132, 92, 66); zinnen(82, 132, 10.2, 5); c.fillStyle = '#d5dae4'; c.fillRect(62, 104, 32, 96); c.fillRect(162, 104, 32, 96); zinnen(62, 104, 6.4, 3); zinnen(162, 104, 6.4, 3);
      c.fillStyle = '#6b3f1c'; c.beginPath(); c.moveTo(110, 200); c.lineTo(110, 172); c.arc(128, 172, 18, Math.PI, 0); c.lineTo(146, 200); c.fill(); c.fillStyle = '#39435a'; for (const x of [73, 173]) c.fillRect(x, 126, 10, 18);
      c.fillStyle = '#7a5230'; c.fillRect(76, 62, 4, 40); c.fillRect(176, 62, 4, 40); MAL.eck(c, [[80, 62], [112, 72], [80, 82]], '#ff3b2a'); MAL.eck(c, [[180, 62], [212, 72], [180, 82]], '#ff3b2a');
      for (const [x, y] of [[26, 214], [46, 228], [218, 210], [236, 226]]) { MAL.eck(c, [[x - 15, y], [x, y - 40], [x + 15, y]], '#2c7a12'); c.fillStyle = '#6b3f1c'; c.fillRect(x - 3, y, 6, 9); }
    }
  },
  {
    id: 'bluecity', n: 'Blue City', d: 'Offene Stadt mit Autos, Missionen, Flughafen und dem Casino Blue Diamond.', url: 'spiele/bluecity/index.html', online: '/Blue-City-/', c: '#ff5fa2', m: ['#ffb4d6', '#f0408c', '#b01060'],
    mal(c) {
      MAL.grund(c, ['#160a4a', '#6a1f9c', '#ff4f9a', '#ffb26b']); MAL.sterne(c, 18); const g = c.createLinearGradient(0, 70, 0, 190); g.addColorStop(0, '#ffe58a'); g.addColorStop(1, '#ff4f8a'); MAL.kreis(c, 128, 130, 58, g);
      [[4, 92, 34], [40, 122, 26], [70, 74, 30], [104, 112, 24], [132, 60, 32], [168, 104, 28], [200, 82, 30], [234, 118, 26]].forEach(([x, y, w], i) => { c.fillStyle = i % 2 ? '#12103c' : '#1b1852'; c.fillRect(x, y, w, 130); for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) if ((a * 5 + b * 3 + i) % 4) { c.fillStyle = (a + b + i) % 3 ? '#7fe4ff' : '#ffd36b'; c.fillRect(x + 5 + b * (w - 10) / 3, y + 9 + a * 16, 5, 7); } });
      c.fillStyle = '#0d0b2a'; c.fillRect(0, 186, 256, 70); c.fillStyle = '#ffd36b'; for (let i = 0; i < 6; i++) c.fillRect(8 + i * 46, 226, 24, 5);
      c.fillStyle = '#19b8ff'; c.beginPath(); c.roundRect(66, 188, 122, 24, 9); c.fill(); MAL.eck(c, [[90, 190], [106, 170], [146, 170], [166, 190]], '#19b8ff'); MAL.eck(c, [[98, 188], [109, 174], [124, 174], [124, 188]], '#d8f6ff'); MAL.eck(c, [[129, 188], [129, 174], [143, 174], [156, 188]], '#d8f6ff'); for (const x of [92, 162]) { MAL.kreis(c, x, 212, 12, '#05050f'); MAL.kreis(c, x, 212, 5.5, '#cfd8e6'); } MAL.kreis(c, 186, 198, 4, '#fff6c0');
    }
  },
  {
    id: 'digosky', n: 'DigoSky', d: 'Flieg durchs All, lande auf Planeten, bau deine Basis und triff die Leute dort.', url: 'spiele/digosky/index.html', online: '/Digosky/', c: '#8a6cff', m: ['#cdbcff', '#7a55f0', '#4a22c0'],
    mal(c) {
      MAL.grund(c, ['#060a2c', '#1c1a6a', '#5a2fae']); MAL.sterne(c, 60); MAL.planet(c, 98, 118, 50, '#ffd9a0', '#c2461c', 'rgba(255,226,170,.9)'); MAL.planet(c, 212, 56, 18, '#c8fff4', '#0f8f96');
      c.save(); c.translate(182, 178); c.rotate(.72); MAL.eck(c, [[-9, 34], [0, 70], [9, 34]], '#ffb21a'); MAL.eck(c, [[-5, 34], [0, 54], [5, 34]], '#fff6c0'); MAL.eck(c, [[-15, 12], [-31, 40], [-13, 34]], '#ff4a3a'); MAL.eck(c, [[15, 12], [31, 40], [13, 34]], '#ff4a3a'); c.fillStyle = '#f2f7fc'; c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(24, -14, 14, 36); c.lineTo(-14, 36); c.quadraticCurveTo(-24, -14, 0, -48); c.fill(); MAL.kreis(c, 0, -8, 9, '#1d9ff0'); MAL.kreis(c, -3, -11, 3, '#fff'); c.restore();
    }
  },
  {
    id: 'turboracer', n: 'Turbo Racer', d: '3D-Rennen gegen die KI durch Berge, Tunnel und Wüste, mit Nitro und Drift.', url: 'spiele/turboracer/index.html', c: '#ff7a1a', m: ['#ffc46a', '#ff8412', '#d84800'],
    mal(c) {
      MAL.grund(c, ['#1a78d8', '#8fdcff', '#fff0c8']); MAL.wolke(c, 196, 46, .8); MAL.wolke(c, 60, 62, .7); c.fillStyle = '#58b81c'; c.fillRect(0, 118, 256, 138); MAL.eck(c, [[0, 118], [52, 74], [104, 118]], '#4a8fc0'); MAL.eck(c, [[76, 118], [148, 62], [220, 118]], '#6aa9d4');
      MAL.eck(c, [[112, 118], [144, 118], [262, 256], [-6, 256]], '#4a5262'); for (let i = 0; i < 7; i++) { const a = (i / 7) ** 1.7, b = ((i + 1) / 7) ** 1.7, y0 = 118 + a * 138, y1 = 118 + b * 138; for (const k of [-1, 1]) { const x = t => 128 + k * (16 + t * 118), w = t => k * (2 + t * 15); MAL.eck(c, [[x(a), y0], [x(a) + w(a), y0], [x(b) + w(b), y1], [x(b), y1]], i % 2 ? '#fff' : '#ff3b2a'); } if (i % 2) MAL.eck(c, [[127 - a * 4, y0], [129 + a * 4, y0], [129 + b * 4, y1], [127 - b * 4, y1]], '#fff'); }
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(128, 236, 62, 9, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#12141c'; c.fillRect(74, 206, 20, 30); c.fillRect(162, 206, 20, 30); c.fillStyle = '#f0281a'; c.beginPath(); c.roundRect(76, 188, 104, 38, 12); c.fill(); MAL.eck(c, [[92, 190], [104, 164], [152, 164], [164, 190]], '#c81408'); MAL.eck(c, [[100, 186], [109, 169], [147, 169], [156, 186]], '#bdeaff'); c.fillStyle = '#12141c'; c.fillRect(70, 178, 116, 7); for (const x of [84, 154]) { c.fillStyle = '#ffd23a'; c.fillRect(x, 200, 18, 9); }
    }
  },
  {
    id: 'digosky3', n: 'DigoSky Beta 3', d: 'Die klassische Fassung von DigoSky, Beta 3.49.', url: 'spiele/digosky/DigoSky_Beta_3_49.html', online: '/Digosky/DigoSky_Beta_3_49.html', c: '#36c6ea', m: ['#a8f0ff', '#1fa8d8', '#08709c'],
    mal(c) {
      MAL.grund(c, ['#020818', '#07305a', '#0f7a9c']); MAL.sterne(c, 48); MAL.planet(c, 176, 78, 34, '#9fe8ff', '#1558b8'); MAL.kreis(c, 164, 70, 9, 'rgba(120,214,60,.9)'); MAL.kreis(c, 186, 90, 11, 'rgba(120,214,60,.9)'); c.fillStyle = '#c3ccd6'; c.beginPath(); c.ellipse(128, 268, 200, 84, 0, 0, Math.PI * 2); c.fill(); for (const [x, y, r] of [[44, 222, 13], [206, 214, 16], [150, 240, 10], [236, 240, 9]]) { c.fillStyle = '#97a3b0'; c.beginPath(); c.ellipse(x, y, r, r * .42, 0, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#e8eef4'; c.beginPath(); c.roundRect(76, 146, 46, 50, 14); c.fill(); c.fillRect(80, 186, 15, 26); c.fillRect(103, 186, 15, 26); c.beginPath(); c.roundRect(62, 150, 16, 34, 8); c.fill(); c.beginPath(); c.roundRect(120, 150, 16, 34, 8); c.fill(); MAL.kreis(c, 99, 122, 29, '#f6fafd'); c.fillStyle = '#0c2a4a'; c.beginPath(); c.ellipse(101, 123, 21, 17, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(140,226,255,.85)'; c.beginPath(); c.ellipse(94, 116, 9, 5, -.5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ff7a1a'; c.fillRect(88, 162, 22, 9);
      c.fillStyle = '#d8dee6'; c.fillRect(178, 142, 4, 62); c.fillStyle = '#ff7a1a'; c.fillRect(182, 142, 38, 24);
    }
  }
];
/* Auf GitHub Pages liegen die anderen Spiele unter derselben Adresse: dort immer die neueste Fassung nehmen, mit den Spielständen von dort */
if (/\.github\.io$/.test(location.hostname)) for (const s of SPIELE) if (s.online) s.url = s.online;
for (const s of SPIELE) { const m = s.mal; s.mal = c => { m(c); MAL.glanz(c); }; }
