// Haut der Aurora: gemalte Bilder für Farbe, Relief und Glanz der weißen Oberseite, die Kachelseite unten und ein feines
// Kachelmuster, das erst aus der Nähe sichtbar wird. Alles entsteht einmal beim Laden, ohne Bilddateien.
import * as T from '../lib/three-r187.js';
import { saat } from './welt.js';

const BX = 4.8, BZ = 6.3, ZV = 3.4, klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// Wo ein Punkt im Hautbild liegt: von oben gesehen, quer 4,8 und längs 6,3 Schiffsmaße. Der Rumpf ist in der Breite abgewickelt:
// dort ist x der Anteil am Bogen mal halbe Rumpfbreite. So sind auch die steilen Rumpfseiten scharf.
export const hautUv = (x, z) => [x / BX + .5, (z + ZV) / BZ];
// Die Leitwerke liegen in den freien Ecken vor den Flügeln: Außenseiten rechts, Innenseiten links, etwas größer als in echt
const FX = .85, FZ = -3.3, FK = 1.29;
export const finUv = (y, zl, aussen) => hautUv((aussen ? 1 : -1) * (FX + y * FK), FZ + (zl - .95) * FK);
const STAUCH = .66; // auf dem abgewickelten Rumpf wird alles um diesen Faktor schmaler gemalt, damit es am Schiff nicht breit gezogen ist
const eck = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

// Feinbild: 8 mal 8 versetzte Kacheln, kachelbar. Rot und Grün = Neigung der Oberfläche, Blau = Ton, Alpha = Rauheit.
// Jede Kachel liegt eine Spur anders und glänzt darum für sich.
function feinbild() {
  const N = 512, K = 8, G = N / K, d = new Uint8ClampedArray(N * N * 4), R = saat(5), ton = [], rau = [], nx = [], ny = [];
  for (let i = 0; i < K * K; i++) { const r = R(); ton.push(r < .06 ? .74 + R() * .1 : r > .95 ? 1.08 : .90 + R() * .1); rau.push(.82 + R() * .36); nx.push((R() - .5) * .09); ny.push((R() - .5) * .09); }
  let z = 20077; const rausch = () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, B = 2.4;
  for (let y = 0; y < N; y++) { const j = Math.floor(y / G), b = y / G - j, vers = (j % 2) * .5;
    for (let x = 0; x < N; x++) { const xs = (x / G + vers) % K, i = Math.floor(xs), a = xs - i, id = j * K + i, dx = Math.min(a, 1 - a) * G, dy = Math.min(b, 1 - b) * G, e = Math.min(dx, dy), fuge = e < B ? 1 - e / B : 0;
      let gx = nx[id], gy = ny[id]; if (fuge) { const s = Math.sin(fuge * Math.PI * .5 + .2) * .62; if (dx < dy) gx += a < .5 ? -s : s; else gy += b < .5 ? -s : s; }
      const r = rausch(), r2 = rausch(), o = (y * N + x) * 4; gx += (r - .5) * .07; gy += (r2 - .5) * .07;
      d[o] = 128 + gx * 127; d[o + 1] = 128 + gy * 127; d[o + 2] = ton[id] * (1 - fuge * fuge * .5) * (.975 + r * .05) * 220; d[o + 3] = rau[id] * (1 + fuge * .5) * 128; } }
  const t = new T.DataTexture(new Uint8Array(d.buffer), N, N, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; return t;
}
// Aus einem Höhenbild (hell = hoch) wird ein Bild der Oberflächenneigung. Blau bleibt voll, die Länge stimmt der Werkstoff selbst ab.
function neigung(c, k) {
  const N = c.width, s = c.getContext('2d').getImageData(0, 0, N, N).data, d = new Uint8ClampedArray(N * N * 4), Z = N * 4;
  for (let y = 0; y < N; y++) { const ym = y * Z, y0 = (y ? y - 1 : y) * Z, y1 = (y < N - 1 ? y + 1 : y) * Z; let q = (N - 1 - y) * Z;
    for (let x = 0; x < N; x++, q += 4) { const m = x * 4; d[q] = 128 - (s[ym + (x < N - 1 ? m + 4 : m)] - s[ym + (x ? m - 4 : m)]) * k; d[q + 1] = 128 + (s[y1 + m] - s[y0 + m]) * k; d[q + 2] = 255; d[q + 3] = 255; } }
  const t = new T.DataTexture(new Uint8Array(d.buffer), N, N, T.RGBAFormat, T.UnsignedByteType); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; return t;
}

// F: Formkurven des Schiffs (VK, HK = Vorder- und Hinterkante der Flügel, BR = halbe Rumpfbreite, Z0, LAENGE)
export function baueHaut({ VK, HK, BR, Z0, LAENGE }) {
  const N = 2048, M = 1024, bild = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return c; };
  const mass = n => ({ px: x => (x / BX + .5) * n, py: z => (1 - (z + ZV) / BZ) * n, k: n / N }), br = z => BR(klemm((z - Z0) / LAENGE));
  // Bogenanteil (-1 links, 0 Mitte, 1 rechts) für eine echte Lage quer zum Rumpf, oben (rx) und unten (bx)
  const bogen = (f, n) => { let a = 0, b = Math.PI; for (let i = 0; i < 30; i++) { const w = (a + b) / 2, c = Math.cos(w), s = Math.sin(w); c / Math.pow(Math.abs(c) ** n + s ** n, 1 / n) > f ? a = w : b = w; } return 1 - (a + b) / Math.PI; };
  const rx = (x, z) => bogen(klemm(x / br(z), -1, 1), 2.35) * br(z), bx = (x, z) => -bogen(klemm(-x / br(z), -1, 1), 2.9) * br(z);
  const fin = (y, zl, e) => [e * (FX + y * FK), FZ + (zl - .95) * FK], finV = y => .95 + y / 1.12 * .95, finH = y => 2.42 + y / 1.12 * .22, ruder = a => 2.0 + (a - .66) * .162;
  // ---------- Fugen der Haut: g = 1 dünn, 2 kräftig (Klappen, Ruder, Ladeluken). Punkte in Bildmaßen [quer, längs] ----------
  const FUGEN = [], KLAPPEN = [], NIETEN = []; { const R = saat(11), zug = (g, ...p) => FUGEN.push({ g, p }), reihe = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) { const a = .7 + i * .17; zug(1, [s * a, VK(a) + .12], [s * a, ruder(a)]); } // Rippen
      for (const f of [.34, .58]) zug(1, ...reihe(24, t => { const a = .64 + t * 1.5; return [s * a, Math.min(ruder(a) - .03, VK(a) + .12 + f * (HK(a) - VK(a) - .12))]; })); // Holme
      zug(2, [s * .66, 2.0], [s * 2.16, ruder(2.16)]); for (const a of [.92, 1.42, 1.86]) zug(a === 1.42 ? 2 : 1, [s * a, ruder(a)], [s * a, HK(a)]); // Ruderfuge und Teilung
      for (let i = 0; i < 46; i++) { const k = Math.floor(R() * 9), a = .7 + k * .17, z0 = VK(a + .17) + .16, z1 = ruder(a) - .05, z = z0 + R() * (z1 - z0); if (z1 > z0 && a < 2.05) zug(1, [s * a, z], [s * (a + .17), z]); }
      for (const a of [.24, .5, .78]) { zug(1, ...reihe(44, t => { const z = -2.8 + t * 5.42; return [s * a * br(z), z]; })); if (a === .5) zug(2, ...reihe(20, t => { const z = -.62 + t * 2.56; return [s * a * br(z), z]; })); } // Meridiane, Ladeluke kräftiger
      KLAPPEN.push({ X: s * 1.05, Z: 1.50, b: .10, h: .085, r: 9 }, { X: s * 1.60, Z: 1.93, b: .075, h: .055, r: 8 }, { X: s * .90, Z: .86, b: .06, h: .11, r: 8 }, { X: s * .70 * br(.4), Z: .4 + s * .25, b: .05, h: .08, r: 7 }, { X: s * .72 * br(1.5), Z: 1.5, b: .035, h: .05, r: 6 });
    }
    KLAPPEN.push({ X: -.70 * br(-1.22), Z: -1.22, b: .075, h: .13, r: 14, luke: 1 }); // Einstieg an der linken Seite
    for (const z of [-.62, 1.94]) zug(2, [-.5 * br(z), z], [.5 * br(z), z]); // Stirnseiten der Ladeluke
    for (let z = -2.52; z < 2.62; z += .34) zug(1, [-br(z), z], [br(z), z]); // Spanten
    for (const e of [-1, 1]) { for (const y of [.28, .56, .84]) zug(1, fin(y, finV(y) + .09, e), fin(y, finH(y), e)); for (const [f, g, y1] of [[.30, 1, 1.08], [.70, 2, 1.04]]) zug(g, ...reihe(12, t => { const y = .05 + t * (y1 - .05); return fin(y, finV(y) + f * (finH(y) - finV(y)), e); })); KLAPPEN.push({ X: e * (FX + .16 * FK), Z: FZ + (1.45 - .95) * FK, b: .06, h: .09, r: 7 }); }
    // Nietreihen neben jeder dünnen Fuge
    for (const { g, p } of FUGEN) for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], ux = (c - a) * N / BX, uz = (d - b) * N / BZ, l = Math.hypot(ux, uz), n = Math.floor(l / 23); for (let j = 0; j < n; j++) { const t = (j + .5) / n; NIETEN.push([a + (c - a) * t, b + (d - b) * t, -uz / l * (g === 2 ? 8 : 6), -ux / l * (g === 2 ? 8 : 6)]); } }
  }
  const fugen = (x, n, farbe, breite, klappen = true) => { const { px, py, k } = mass(n); x.strokeStyle = farbe; x.lineJoin = x.lineCap = 'round'; for (const { g, p } of FUGEN) { x.lineWidth = breite * k * (g === 2 ? 1.55 : 1); x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(px(a), py(b)) : x.moveTo(px(a), py(b))); x.stroke(); } if (!klappen) return; x.lineWidth = breite * k * 1.2; for (const q of KLAPPEN) { eck(x, px(q.X - q.b), py(q.Z + q.h), px(q.X + q.b) - px(q.X - q.b), py(q.Z - q.h) - py(q.Z + q.h), q.r * k); x.stroke(); } };
  const nieten = (x, n, farbe, r) => { const { px, py, k } = mass(n); x.fillStyle = farbe; x.beginPath(); for (const [a, b, u, v] of NIETEN) { const X = px(a) + u * k, Y = py(b) + v * k; x.moveTo(X + r * k, Y); x.arc(X, Y, r * k, 0, 6.3); } x.fill(); };
  // Dunkle Nase und Vorderkanten aus Kohlefaser-Keramik. b = Breite des Bands
  const kante = (x, n, f, b, vor = .05) => { const { px, py } = mass(n); x.fillStyle = f; for (const s of [-1, 1]) { x.beginPath(); for (let i = 0; i <= 60; i++) { const a = .3 + i / 60 * 1.9; x.lineTo(px(s * a), py(VK(a) - vor)); } for (let i = 60; i >= 0; i--) { const a = .3 + i / 60 * 1.9; x.lineTo(px(s * (a - b * .4)), py(VK(a) + b)); } x.fill(); } x.fillRect(px(-.72), py(-2.98), px(.72) - px(-.72), n - py(-2.98));
    for (const e of [-1, 1]) { x.beginPath(); for (let i = 0; i <= 12; i++) { const y = i / 12 * 1.12, q = fin(y, finV(y) - .03, e); x.lineTo(px(q[0]), py(q[1])); } for (let i = 12; i >= 0; i--) { const y = i / 12 * 1.12, q = fin(y, finV(y) + b * .42, e); x.lineTo(px(q[0]), py(q[1])); } x.fill(); } };
  const DUESEN = [[-2.265, .682, .155], [2.135, .682, .155]]; // Lagedüsen: längs, Bogenanteil, halbe Länge
  const LAMELLEN = Array.from({ length: 7 }, (_, i) => [.26 + i * .1, 1.74 + i * .085]); // Kühlschlitze im Leitwerk: Höhe, Mitte längs
  const schrift = (x, px, py, farbe, strich) => { x.textAlign = 'center'; for (const s of [-1, 1]) { x.save(); x.translate(px(s * 1.22), py(1.83)); x.scale(1, -1); /* im Bild liegt der Bug unten: so steht die Schrift richtig, wenn man von hinten aufs Schiff schaut */ x.fillStyle = farbe; x.font = '600 62px "Barlow Condensed","Arial Narrow",sans-serif'; x.fillText('AURORA', 0, 0); if (strich) { x.fillStyle = strich; x.fillRect(-104, 18, 208, 7); } x.restore(); } };

  // ---------- Farbe der Oberseite ----------
  const grund = x => { const { px, py } = mass(N), R = saat(3); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#d1d3d4'; x.fillRect(0, 0, N, N);
    // weiche Wolken im Ton und einzelne hellere oder dunklere Felder: die Keramik ist nie ganz gleichmäßig
    for (let i = 0; i < 230; i++) { const u = R() * N, v = R() * N, r = 60 + R() * 210, h = R() < .5 ? '238,240,242' : '148,148,146', g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, `rgba(${h},.15)`); g.addColorStop(1, `rgba(${h},0)`); x.fillStyle = g; x.fillRect(u - r, v - r, 2 * r, 2 * r); }
    for (let i = 0; i < 620; i++) { const v = 182 + R() * 46; x.fillStyle = `rgba(${v},${v + 1},${v + 3},.24)`; x.fillRect(R() * N, R() * N, 30 + R() * 70, 30 + R() * 110); }
    for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const k = Math.floor(R() * 9), a = .7 + k * .17, z0 = VK(a + .17) + .14 + R() * 1.6, v = 168 + R() * 70; if (z0 < ruder(a) - .2) { x.fillStyle = `rgba(${v},${v + 1},${v + 2},.20)`; x.fillRect(px(s > 0 ? s * a : s * (a + .17)), py(z0 + .12 + R() * .3), px(.17) - px(0), (.12 + R() * .3) * N / BZ); } }
    // Schlieren in Flugrichtung, Ruß zum Heck hin
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${70 + R() * 50},${66 + R() * 45},${62 + R() * 40},${R() * .05})`; const w = 2 + R() * 8; x.fillRect(R() * N, R() * N, w, 60 + R() * 420); }
    { const g = x.createLinearGradient(0, py(1.2), 0, py(2.8)); g.addColorStop(0, 'rgba(40,36,34,0)'); g.addColorStop(1, 'rgba(40,36,34,.5)'); x.fillStyle = g; x.fillRect(px(-2.4), py(2.9), px(2.4) - px(-2.4), py(1.2) - py(2.9)); }
    // Vorderkanten, Nase, Kühlfeld auf dem Rücken, Kühlschlitze im Leitwerk
    kante(x, N, '#26282b', .17); x.strokeStyle = 'rgba(86,90,98,.55)'; x.lineWidth = 1.6; for (const s of [-1, 1]) for (let i = 1; i < 13; i++) { const a = .3 + i * .146; x.beginPath(); x.moveTo(px(s * a), py(VK(a) - .05)); x.lineTo(px(s * (a - .068)), py(VK(a) + .17)); x.stroke(); }
    x.fillStyle = '#3b3f45'; x.fillRect(px(-.14), py(1.75), px(.14) - px(-.14), py(-.55) - py(1.75)); x.fillStyle = '#2f3338'; for (let i = 0; i < 12; i++) x.fillRect(px(-.12), py(1.68 - i * .185), px(.12) - px(-.12), 34);
    for (const e of [-1, 1]) { x.fillStyle = '#30343a'; for (const [y, zl] of LAMELLEN) { const a = fin(y - .036, zl + .28, e), b = fin(y + .036, zl - .28, e); eck(x, Math.min(px(a[0]), px(b[0])), py(a[1]), Math.abs(px(b[0]) - px(a[0])), py(b[1]) - py(a[1]), 5); x.fill(); } }
    // Felder um die Lagedüsen, Ruß dahinter
    for (const s of [-1, 1]) for (const [z, a, l] of DUESEN) { const X = px(s * a * br(z)), g = x.createLinearGradient(0, py(z + l), 0, py(z + l + .75)); g.addColorStop(0, 'rgba(46,42,40,.42)'); g.addColorStop(1, 'rgba(46,42,40,0)'); x.fillStyle = g; x.fillRect(X - 30, py(z + l + .75), 60, py(z + l) - py(z + l + .75)); x.fillStyle = '#3a3d43'; eck(x, X - 23, py(z + l), 46, py(z - l) - py(z + l), 9); x.fill(); }
    // Fugen: breiter, zarter Schmutzsaum, dann die scharfe Linie. Nieten daneben
    fugen(x, N, 'rgba(52,50,50,.05)', 9); fugen(x, N, 'rgba(36,38,42,.52)', 1.9); nieten(x, N, 'rgba(34,36,40,.40)', 1.3);
    for (const q of KLAPPEN) { x.fillStyle = 'rgba(120,124,130,.10)'; eck(x, px(q.X - q.b), py(q.Z + q.h), px(q.X + q.b) - px(q.X - q.b), py(q.Z - q.h) - py(q.Z + q.h), q.r); x.fill(); x.fillStyle = 'rgba(40,42,46,.55)'; for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) if ((i * 5 + j * 3) % 4) x.fillRect(px(q.X - q.b) + j * 9, py(q.Z - q.h) + 8 + i * 6, 6, 2);
      if (q.luke) { x.fillStyle = '#16181c'; x.beginPath(); x.ellipse(px(q.X), py(q.Z + .03), 13, 20, 0, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(156,59,42,.85)'; x.lineWidth = 3; eck(x, px(q.X - q.b) - 7, py(q.Z + q.h) - 9, px(q.X + q.b) - px(q.X - q.b) + 14, py(q.Z - q.h) - py(q.Z + q.h) + 18, q.r + 6); x.stroke(); } }
    // Schrift und Zeichen
    schrift(x, px, py, '#23272d', '#9c3b2a'); x.fillStyle = '#9c3b2a'; for (const s of [-1, 1]) x.fillRect(px(s * 1.86) - 6, py(2.45), 12, 150);
    x.strokeStyle = 'rgba(150,60,42,.8)'; x.lineWidth = 3; for (const [a, z, w, h] of [[.34, -.9, 40, 90], [-.34, -.9, 40, 90], [.36, .7, 34, 70], [-.36, .7, 34, 70]]) x.strokeRect(px(rx(a, z)) - w / 2, py(z) - h / 2, w, h);
    for (const e of [-1, 1]) { const a = fin(.955, finV(.955) + .1, e), b = fin(1.02, finH(1.02), e); if (e > 0) { x.fillStyle = '#9c3b2a'; x.fillRect(Math.min(px(a[0]), px(b[0])), py(b[1]), Math.abs(px(b[0]) - px(a[0])), py(a[1]) - py(b[1])); } }
    x.fillStyle = '#15171a'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(px(s * .32 * br(-2.56)), py(-2.56), 6, 9, 0, 0, 6.3); x.fill(); } // Sternsucher
  };
  const farbe = bild(N, grund);
  // ---------- Relief der Oberseite ----------
  const hoehe = bild(M, x => { const { px, py } = mass(M), R = saat(8); x.fillStyle = '#808080'; x.fillRect(0, 0, M, M);
    for (let i = 0; i < 520; i++) { const v = 123 + R() * 10; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * M, R() * M, 20 + R() * 45, 20 + R() * 45); }
    kante(x, M, '#8a8a8a', .17); x.fillStyle = '#5c5c5c'; x.fillRect(px(-.14), py(1.75), px(.14) - px(-.14), py(-.55) - py(1.75));
    for (const e of [-1, 1]) { x.fillStyle = '#585858'; for (const [y, zl] of LAMELLEN) { const a = fin(y - .036, zl + .28, e), b = fin(y + .036, zl - .28, e); eck(x, Math.min(px(a[0]), px(b[0])), py(a[1]), Math.abs(px(b[0]) - px(a[0])), py(b[1]) - py(a[1]), 3); x.fill(); } }
    for (const s of [-1, 1]) for (const [z, a, l] of DUESEN) { x.fillStyle = '#5e5e5e'; eck(x, px(s * a * br(z)) - 11.5, py(z + l), 23, py(z - l) - py(z + l), 4.5); x.fill(); }
    for (const q of KLAPPEN) { x.fillStyle = '#868686'; eck(x, px(q.X - q.b), py(q.Z + q.h), px(q.X + q.b) - px(q.X - q.b), py(q.Z - q.h) - py(q.Z + q.h), q.r / 2); x.fill(); }
    fugen(x, M, '#6a6a6a', 5.6); fugen(x, M, '#383838', 2.9); nieten(x, M, '#a0a0a0', 2.1); });
  // ---------- Glanz der Oberseite: Rot = Schatten in den Fugen, Grün = Rauheit, Blau = wie stark das Kachelmuster wirkt ----------
  const glanz = bild(M, x => { const { px, py } = mass(M), R = saat(21); x.fillStyle = 'rgb(255,158,255)'; x.fillRect(0, 0, M, M);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,${105 + R() * 115},255,.3)`; x.fillRect(R() * M, R() * M, 4 + R() * 30, 10 + R() * 120); }
    x.fillStyle = 'rgba(255,215,255,.55)'; x.fillRect(px(-2.4), py(2.9), px(2.4) - px(-2.4), py(2.2) - py(2.9)); kante(x, M, 'rgb(255,104,0)', .17); x.fillStyle = 'rgb(255,150,60)'; x.fillRect(px(-.14), py(1.75), px(.14) - px(-.14), py(-.55) - py(1.75));
    for (const s of [-1, 1]) for (const [z, a, l] of DUESEN) { x.fillStyle = 'rgb(255,190,40)'; eck(x, px(s * a * br(z)) - 12, py(z + l), 24, py(z - l) - py(z + l), 4); x.fill(); }
    x.globalCompositeOperation = 'multiply'; fugen(x, M, 'rgb(205,255,255)', 9); fugen(x, M, 'rgb(150,255,225)', 3.4); });
  // ---------- Unterseite: schwarze Hitzekacheln, Klappen des Fahrwerks, Brandspuren der Landedüsen ----------
  const bauch = bild(M, x => { const { px, py } = mass(M), R = saat(6); x.fillStyle = '#16171a'; x.fillRect(0, 0, M, M);
    for (let i = 0; i < 200; i++) { const u = R() * M, v = R() * M, r = 30 + R() * 110, h = R() < .5 ? '44,45,50' : '4,4,5', g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, `rgba(${h},.30)`); g.addColorStop(1, `rgba(${h},0)`); x.fillStyle = g; x.fillRect(u - r, v - r, 2 * r, 2 * r); }
    for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${R() < .7 ? '92,90,88' : '0,0,0'},${R() * .07})`; x.fillRect(R() * M, R() * M, 1 + R() * 4, 30 + R() * 220); } // Schlieren vom Wiedereintritt
    for (let i = 0; i < 46; i++) { const v = R() < .5 ? 70 + R() * 50 : 6; x.fillStyle = `rgba(${v},${v},${v + 3},.5)`; x.fillRect(Math.floor(R() * 92) * 11.1, Math.floor(R() * 110) * 9.3, 11.1, 9.3); } // einzelne ersetzte Kacheln
    kante(x, M, '#2c2e33', .12, .06); { const g = x.createLinearGradient(0, py(1.9), 0, py(2.75)); g.addColorStop(0, 'rgba(70,52,40,0)'); g.addColorStop(1, 'rgba(70,52,40,.42)'); x.fillStyle = g; x.fillRect(0, py(2.9), M, py(1.9) - py(2.9)); }
    x.strokeStyle = 'rgba(96,100,108,.8)'; x.lineWidth = 1.5; x.lineJoin = 'round';
    for (const [X, Z, b, h] of [[0, -1.96, .10, .30], [-.735, 1.34, .125, .31], [.735, 1.34, .125, .31]]) { eck(x, px(X - b), py(Z + h), px(X + b) - px(X - b), py(Z - h) - py(Z + h), 3); x.stroke(); x.beginPath(); x.moveTo(px(X), py(Z + h)); x.lineTo(px(X), py(Z - h)); x.stroke(); x.fillStyle = 'rgba(130,134,142,.8)'; for (const q of [-1, 1]) for (let i = 0; i < 3; i++) x.fillRect(px(X + q * b) - 2, py(Z - h + (i + .5) * h * 2 / 3) - 4, 4, 8); }
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(px(s * .66), py(2.0)); x.lineTo(px(s * 2.16), py(ruder(2.16))); x.stroke(); for (const a of [.92, 1.42, 1.86]) { x.beginPath(); x.moveTo(px(s * a), py(ruder(a))); x.lineTo(px(s * a), py(HK(a))); x.stroke(); } }
    for (const [X0, Z, r] of [[-.30, -1.2, 1], [.30, -1.2, 1], [-.72, 1.75, 0], [.72, 1.75, 0]]) { const X = r ? bx(X0, Z) : X0, u = px(X), v = py(Z), g = x.createRadialGradient(u, v, 4, u, v, 44); g.addColorStop(0, 'rgba(96,80,68,.34)'); g.addColorStop(.45, 'rgba(70,60,54,.18)'); g.addColorStop(1, 'rgba(70,60,54,0)'); x.fillStyle = g; x.save(); x.translate(u, v); x.scale(r ? .8 : 1, 1.3); x.translate(-u, -v); x.fillRect(u - 60, v - 60, 120, 120); x.restore(); }
    x.fillStyle = 'rgba(200,204,210,.5)'; for (let i = 0; i < 26; i++) { const u = R() * M, v = R() * M; for (let j = 0; j < 4; j++) x.fillRect(u + j * 5, v, 3, 1.5); } });
  const t = (c, s) => { const q = new T.CanvasTexture(c); if (s) q.colorSpace = T.SRGBColorSpace; q.anisotropy = 16; return q; }, orm = t(glanz);
  const tex = { map: t(farbe, 1), normalMap: neigung(hoehe, 1.25), roughnessMap: orm, aoMap: orm };
  return { tex, bauch: t(bauch, 1), fein: feinbild(), male(D) { const x = farbe.getContext('2d'); grund(x); dekor(x, D); tex.map.needsUpdate = true; } }; // male: Lackierungen aus Geheimnissen neu auftragen

  // Lackierungen aus Geheimnissen (js/ostereier.js), auf die Haut gemalt: dunkler Rumpf, Ringstreifen, Prüfmuster, Abzeichen
  function dekor(x, D) { const { px, py } = mass(N);
    if (D.dunkel) { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#31343b'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'source-over'; fugen(x, N, 'rgba(176,186,202,.26)', 1.9); schrift(x, px, py, '#aab2be'); }
    if (D.streifen) { // Bänder in den Farben der Saturnringe: schräg über beide Flügel, dazu ein Gürtel um den Rumpf
      const F = [[.30, .40, '#b79a63'], [.40, .44, '#3a2f24'], [.44, .62, '#dccba4'], [.62, .66, '#7d6239'], [.66, .72, '#c2a878']];
      for (const s of [-1, 1]) for (const [o0, o1, f] of F) { x.fillStyle = f; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = .72 + 1.48 * i / 40; x.lineTo(px(s * a), py(Math.min(HK(a), VK(a) + o0))); } for (let i = 40; i >= 0; i--) { const a = .72 + 1.48 * i / 40; x.lineTo(px(s * a), py(Math.min(HK(a), VK(a) + o1))); } x.fill(); }
      for (const [o0, o1, f] of F) { x.fillStyle = f; x.fillRect(px(-.56), py(-.86 + o1), px(.56) - px(-.56), py(-.86 + o0) - py(-.86 + o1)); } }
    if (D.karo) { // schwarz-weiße Felder wie die Rollmarken früher Raketen: an den Flügelspitzen und als Band am Heck
      const feld = (x0, x1, z0, z1, k, kx = k) => { for (let i = 0; x0 + i * kx < x1 - 1e-6; i++) for (let j = 0; z0 + j * k < z1 - 1e-6; j++) { x.fillStyle = (i + j) % 2 ? '#e8e9eb' : '#17181b'; const a = px(x0 + i * kx), b = py(z0 + (j + 1) * k); x.fillRect(a, b, px(x0 + (i + 1) * kx) - a + .5, py(z0 + j * k) - b + .5); } };
      for (const s of [-1, 1]) { x.save(); x.beginPath(); for (let i = 0; i <= 12; i++) { const a = 1.76 + .46 * i / 12; x.lineTo(px(s * a), py(VK(a) + .24)); } x.lineTo(px(s * 2.22), py(2.75)); x.lineTo(px(s * 1.76), py(2.75)); x.clip(); feld(s > 0 ? 1.76 : -2.24, s > 0 ? 2.24 : -1.76, 1.6, 2.76, .16); x.restore(); }
      feld(-.636, .636, 2.16, 2.48, .16, .106); }
    if (D.wappen) { // eigenes Abzeichen: Schild mit Polarlicht über einem Planetenrand und einem Stern. Auf beiden Flügeln und auf der Nase
      const wappen = (cx, cz, b, h) => { const B = b * N / BX, H = h * N / BZ; x.save(); x.translate(px(cx), py(cz)); x.scale(1, -1); const form = () => { x.beginPath(); x.moveTo(-B, -H); x.lineTo(B, -H); x.lineTo(B, H * .12); x.quadraticCurveTo(B, H * .74, 0, H); x.quadraticCurveTo(-B, H * .74, -B, H * .12); x.closePath(); };
        form(); const g = x.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#0c1730'); g.addColorStop(.6, '#15305c'); g.addColorStop(1, '#1d4a7a'); x.fillStyle = g; x.fill(); x.save(); form(); x.clip();
        x.fillStyle = '#2e74ad'; x.beginPath(); x.ellipse(0, H * 1.5, B * 1.5, H * .95, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(196,228,255,.95)'; x.lineWidth = B * .06; x.stroke();
        x.lineCap = 'round'; for (const [f, o, w] of [['#4fdca4', -.34, .17], ['#86e58f', -.06, .13], ['#9c80f2', .20, .10]]) { x.strokeStyle = f; x.lineWidth = B * w; x.beginPath(); x.moveTo(-B * .82, H * (o + .26)); x.bezierCurveTo(-B * .3, H * (o - .26), B * .25, H * (o + .34), B * .84, H * (o - .14)); x.stroke(); }
        x.fillStyle = '#f5f7fa'; x.beginPath(); for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, r = B * (i % 2 ? .07 : .24); x.lineTo(B * .44 + Math.sin(w) * r, -H * .64 - Math.cos(w) * r); } x.fill(); x.restore();
        form(); x.strokeStyle = '#e4e7eb'; x.lineWidth = B * .10; x.lineJoin = 'round'; x.stroke(); x.restore(); };
      for (const s of [-1, 1]) wappen(s * 1.69, 2.08, .22, .27); wappen(0, -2.40, .125 * STAUCH, .17); }
  }
}

// Düsenglocke: Farbe (zum Rand hin von der Hitze verfärbt und verrußt), Relief (feine Kühlrillen entlang der Glocke, Schweißnähte ringsum) und das Glühen der Brennkammer
export function baueRillen() { const bild = (b, h, f) => { const c = document.createElement('canvas'); c.width = b; c.height = h; f(c.getContext('2d')); return c; }, R = saat(31);
  const farbe = new T.CanvasTexture(bild(64, 256, x => { const g = x.createLinearGradient(0, 256, 0, 0); for (const [p, f] of [[0, '#565a61'], [.3, '#676462'], [.62, '#6e6259'], [.86, '#4d4947'], [1, '#262628']]) g.addColorStop(p, f); x.fillStyle = g; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${R() * .09})`; x.fillRect(R() * 64, R() * 256, 1 + R() * 2, 20 + R() * 120); } })); farbe.colorSpace = T.SRGBColorSpace; farbe.wrapS = T.RepeatWrapping;
  const relief = neigung(bild(256, 256, x => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#565656'; for (let i = 0; i < 64; i++) x.fillRect(i * 4, 0, 1.5, 256); x.fillStyle = '#a6a6a6'; for (const y of [20, 88, 150, 206, 246]) x.fillRect(0, y, 256, 4); }), 1.3); relief.wrapS = T.RepeatWrapping; relief.repeat.set(3, 1);
  const glut = new T.CanvasTexture(bild(8, 128, x => { const g = x.createLinearGradient(0, 128, 0, 0); for (const [p, f] of [[0, '#ffffff'], [.2, '#e8e8e8'], [.42, '#6a6a6a'], [.75, '#1c1c1c'], [1, '#050505']]) g.addColorStop(p, f); x.fillStyle = g; x.fillRect(0, 0, 8, 128); })); glut.colorSpace = T.SRGBColorSpace; return { farbe, relief, glut }; }

// Gibt einem Werkstoff das feine Kachelmuster dazu. Das Netz braucht dafür die Angabe "fein": Lage auf der Oberfläche in Schiffsmaßen.
// w = Wiederholungen je Schiffsmaß (8 Kacheln je Wiederholung), k = Stärke des Reliefs, f = Stärke von Ton und Glanz, maske = Blau aus dem Glanzbild begrenzt das Muster
export function verfeinere(m, fein, { w = 1.4, k = .5, f = .5, maske = false } = {}) {
  const u = m.userData.fein = { feinT: { value: fein }, feinW: { value: w }, feinK: { value: k }, feinF: { value: f } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fein;varying vec2 vFein;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFein=fein;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D feinT;uniform float feinW,feinK,feinF;varying vec2 vFein;
mat3 feinRahmen(vec3 e,vec3 n,vec2 uv){vec3 q0=dFdx(e),q1=dFdy(e);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),b=cross(n,q0),t=a*s0.x+b*s1.x,c=a*s0.y+b*s1.y;float d=max(dot(t,t),dot(c,c)),s=d==0.?0.:inversesqrt(d);return mat3(t*s,c*s,n);}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec4 ft=texture2D(feinT,vFein*feinW);float fm=${maske ? 'texelRoughness.b' : '1.'};vec2 fn=(ft.xy*2.-1.)*feinK*fm;mat3 fr=feinRahmen(-vViewPosition,normal,vFein);normal=normalize(normal+fr[0]*fn.x+fr[1]*fn.y);
diffuseColor.rgb*=mix(1.,ft.b*1.22,feinF*fm);roughnessFactor=clamp(roughnessFactor*mix(1.,ft.a*1.992,feinF*fm),.04,1.);}`); };
  m.customProgramCacheKey = () => 'fein' + (maske ? 1 : 0); return m;
}
