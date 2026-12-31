// Das Eiserne Imperium: Reifjäger, Hammer, Schlachtschiff Brecher mit Turm und Schildgenerator, Flaggschiff Amboss, dazu die Kampfstation Sternfessel mit ihren Kupplungen.
// Alles eigene Entwürfe. Formensprache: dunkler Graphit, tiefrote Panzerbänder, Messing, glutrote Lichtlinien, warmweiße Fenster.
// Zwei Zeichen kehren überall wieder: der Reif (Ringflügel, Panzerkragen) und die Gabel (zwei Zinken). Bug zeigt nach -z, oben ist +y, eine Einheit sind etwa 15 m.
// Feines Detail kommt aus drei Bildern (Blechhaut, Relief, Fensterlichter), alle Lichter teilen sich einen Werkstoff, der mit der gemeinsamen Uhr blinkt, pulst und läuft.
import * as T from '../lib/three-r187.js';
import { baukasten as sammler, UHR } from './kampf.js';
import { saat } from './welt.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 2, TAU = Math.PI * 2, OBEN = V(0, 1, 0);

// ---------- Formen: harte Kanten, die Blechhaut wird nach Größe aufgelegt (t = Einheiten je Musterwiederholung) ----------
function netz(P, t = 5) { // Dreiecke -> Netz. Jede Fläche bekommt ihre eigene Normale; das Muster kommt aus der Richtung, in die die Fläche am meisten zeigt
  const p = [], n = [], u = [];
  for (let i = 0; i < P.length; i += 9) {
    const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz); if (l < 1e-10) continue; nx /= l; ny /= l; nz /= l;
    const X = Math.abs(nx) * 1.002, Y = Math.abs(ny) * 1.001, W = Math.abs(nz), k = X >= Y && X >= W ? 0 : Y >= W ? 1 : 2;
    for (let j = i; j < i + 9; j += 3) { const x = P[j], y = P[j + 1], z = P[j + 2]; p.push(x, y, z); n.push(nx, ny, nz); k === 0 ? u.push(z / t, y / t) : k === 1 ? u.push(x / t, z / t) : u.push(x / t, y / t); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g;
}
// Rumpf aus Querschnitten [z, [[x, y], ...]], von vorn (-z) nach hinten; Punkte gegen den Uhrzeiger, von hinten gesehen. f verbiegt oder verlegt die Punkte. kappen: 1 vorn, 2 hinten
const spiegelt = (f, x, y, z) => { if (!f) return false; const e = 1e-3, o = f(x, y, z), a = f(x + e, y, z), b = f(x, y + e, z), c = f(x, y, z + e), d = i => [a[i] - o[i], b[i] - o[i], c[i] - o[i]], [ax, bx, cx] = d(0), [ay, by, cy] = d(1), [az, bz, cz] = d(2); return ax * (by * cz - bz * cy) - bx * (ay * cz - az * cy) + cx * (ay * bz - az * by) < 0; }; // dreht f die Flächen um?
function loft(S, t, f, kappen = 3) {
  const P = [], pu = (z, q) => f ? f(q[0], q[1], z) : [q[0], q[1], z], um = spiegelt(f, S[0][1][0][0], S[0][1][0][1], S[0][0]), dr = (a, b, c) => um ? P.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]) : P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  for (let s = 0; s + 1 < S.length; s++) { const [z0, A] = S[s], [z1, C] = S[s + 1], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = pu(z0, A[i]), b = pu(z0, A[j]), c = pu(z1, C[j]), d = pu(z1, C[i]); dr(a, b, c); dr(a, c, d); } }
  const kappe = ([z, Q], vorn) => { for (const [a, b, c] of T.ShapeUtils.triangulateShape(Q.map(q => new T.Vector2(q[0], q[1])), [])) vorn ? dr(pu(z, Q[a]), pu(z, Q[c]), pu(z, Q[b])) : dr(pu(z, Q[a]), pu(z, Q[b]), pu(z, Q[c])); };
  if (kappen & 1) kappe(S[0], true); if (kappen & 2) kappe(S[S.length - 1], false); return netz(P, t);
}
const prisma = (Q, tiefe, t, f) => loft([[-tiefe / 2, Q], [tiefe / 2, Q]], t, f);
function rahmen(A, I, tiefe, t, f) { // Rahmen zwischen äußerem und innerem Vieleck mit gleich vielen Ecken, Öffnung längs z
  const P = [], h = tiefe / 2, pu = (q, z) => f ? f(q[0], q[1], z) : [q[0], q[1], z], um = spiegelt(f, A[0][0], A[0][1], 0), dr = (a, b, c) => um ? P.push(...a, ...c, ...b) : P.push(...a, ...b, ...c), n = A.length;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a0 = pu(A[i], -h), a1 = pu(A[j], -h), a2 = pu(A[j], h), a3 = pu(A[i], h), i0 = pu(I[i], -h), i1 = pu(I[j], -h), i2 = pu(I[j], h), i3 = pu(I[i], h); dr(a0, a1, a2); dr(a0, a2, a3); dr(i0, i2, i1); dr(i0, i3, i2); dr(a3, a2, i2); dr(a3, i2, i3); dr(a0, i1, a1); dr(a0, i0, i1); }
  return netz(P, t);
}
// Drehteil um die z-Achse aus dem Profil [[r, z], ...]; außen läuft das Profil nach +z. Kanten im Profil bleiben hart, rundum ist es glatt. hart: Vieleck mit n ebenen Seiten
function drehteil(pr, n = 24, t = 5, o = {}) {
  const { hart = false, zu = true, w0 = 0, w1 = TAU } = o, p = [], N = [], u = [], m = zu ? pr.length : pr.length - 1, c = hart ? Math.cos((w1 - w0) / n / 2) : 1; let lauf = 0;
  for (let k = 0; k < m; k++) {
    const [r0, z0] = pr[k], [r1, z1] = pr[(k + 1) % pr.length], l = Math.hypot(r1 - r0, z1 - z0); if (l < 1e-9) continue; const q = Math.hypot(z1 - z0, (r1 - r0) * c), nr = (z1 - z0) / q, nz = -(r1 - r0) * c / q, rm = Math.max(r0, r1);
    for (let i = 0; i < n; i++) { const a = w0 + (w1 - w0) * i / n, b = w0 + (w1 - w0) * (i + 1) / n, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), na = hart ? (a + b) / 2 : a, nb = hart ? na : b, ua = a * rm / t, ub = b * rm / t, v0 = lauf / t, v1 = (lauf + l) / t;
      const e = [[r0 * ca, r0 * sa, z0, na, ua, v0], [r0 * cb, r0 * sb, z0, nb, ub, v0], [r1 * cb, r1 * sb, z1, nb, ub, v1], [r1 * ca, r1 * sa, z1, na, ua, v1]];
      for (const j of r0 < 1e-9 ? [0, 2, 3] : r1 < 1e-9 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) { const [x, y, z, w, s, v] = e[j]; p.push(x, y, z); N.push(nr * Math.cos(w), nr * Math.sin(w), nz); u.push(s, v); } }
    lauf += l;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g;
}
const achteck = (w, h, f) => [[w, f - h], [w, h - f], [w - f, h], [f - w, h], [-w, h - f], [-w, f - h], [f - w, -h], [w - f, -h]], vieleck = (n, r, w0 = 0, sx = 1, sy = 1) => Array.from({ length: n }, (_, i) => [Math.cos(w0 + i / n * TAU) * r * sx, Math.sin(w0 + i / n * TAU) * r * sy]);
const B = (a, b, c) => new T.BoxGeometry(a, b, c), Z = (a, b, l, n = 16, offen = false) => new T.CylinderGeometry(a, b, l, n, 1, offen), K = (r, n = 18) => new T.SphereGeometry(r, n, Math.ceil(n * .6));
const BU = (a, b, c, t = 5) => { const g = B(a, b, c), u = g.attributes.uv, m = [[c, b], [c, b], [a, c], [a, c], [a, b], [a, b]]; for (let i = 0; i < 24; i++) { const [x, y] = m[i >> 2]; u.setXY(i, u.getX(i) * x / t, u.getY(i) * y / t); } return g; };
const platte = (a, c, h, f = .06, t = 5, R) => { const g = loft([[0, [[a / 2, -c / 2], [a / 2, c / 2], [-a / 2, c / 2], [-a / 2, -c / 2]]], [h, [[a / 2 - f, f - c / 2], [a / 2 - f, c / 2 - f], [f - a / 2, c / 2 - f], [f - a / 2, f - c / 2]]]], t, (x, y, z) => [x, z, -y], 2); return R ? versetzt(g, R(), R()) : g; }; // Panzerplatte mit schrägen Rändern, liegt auf der xz-Ebene und ist h dick
const versetzt = (g, du, dv) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) + du, u.getY(i) + dv); return g; }; // jede Platte zeigt ein anderes Stück der Blechhaut
function flicken(E, aus, h, R, f = .08, t = 22, fuge = .05) { // Panzerplatte auf einem ebenen Viereck E im Raum; aus zeigt ungefähr nach außen
  let e = E.map(p => V(...p)); const n = e[1].clone().sub(e[0]).cross(e[3].clone().sub(e[0])).normalize(); if (n.dot(V(...aus)) < 0) { e = [e[0], e[3], e[2], e[1]]; n.negate(); }
  const m = e[0].clone().add(e[1]).add(e[2]).add(e[3]).multiplyScalar(.25), ein = (p, d) => { const r = p.clone().sub(m), l = r.length(); return r.multiplyScalar(Math.max(0, 1 - d / l)).add(m); }, U = e.map(p => ein(p, fuge)), O = e.map(p => ein(p, fuge + f).addScaledVector(n, h)), P = [], q = (a, b, c) => P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(U[i], U[j], O[j]); q(U[i], O[j], O[i]); } q(O[0], O[1], O[2]); q(O[0], O[2], O[3]); const g = netz(P, t); return R ? versetzt(g, R(), R()) : g;
}
const streifen = (E, n) => { const m = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); return Array.from({ length: n }, (_, i) => [m(E[0], E[3], i / n), m(E[1], E[2], i / n), m(E[1], E[2], (i + 1) / n), m(E[0], E[3], (i + 1) / n)]); }; // Viereck längs in n Felder teilen
const gehrung = Q => { const n = Q.length, ein = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; }; return Q.map((p, i) => { const a = Q[(i + n - 1) % n], c = Q[(i + 1) % n], n1 = ein(p[1] - a[1], a[0] - p[0]), n2 = ein(c[1] - p[1], p[0] - c[0]), k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k]; }); }, versatz = (Q, u) => { const m = gehrung(Q); return Q.map((p, i) => [p[0] + m[i][0] * u, p[1] + m[i][1] * u]); }; // Vieleck um u nach außen versetzen
function reif(Q, pr, t, zu = true) { // Reif um das Vieleck Q (gegen den Uhrzeiger). Das Profil [[u, z], ...] läuft außen nach +z, u ist der Abstand von Q nach außen
  const n = Q.length, m = gehrung(Q), P = [], pu = (i, q) => [Q[i][0] + m[i][0] * q[0], Q[i][1] + m[i][1] * q[0], q[1]];
  for (let k = 0; k < (zu ? pr.length : pr.length - 1); k++) { const p0 = pr[k], p1 = pr[(k + 1) % pr.length]; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = pu(i, p0), b = pu(j, p0), c = pu(j, p1), d = pu(i, p1); P.push(...a, ...b, ...c, ...a, ...c, ...d); } }
  return netz(P, t);
}
const quader = (P, ex, ey, ez, a, b, c, t) => loft([[-c / 2, [[a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2], [-a / 2, -b / 2]]], [c / 2, [[a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2], [-a / 2, -b / 2]]]], t, (x, y, z) => [P[0] + x * ex[0] + y * ey[0] + z * ez[0], P[1] + x * ex[1] + y * ey[1] + z * ez[1], P[2] + x * ex[2] + y * ey[2] + z * ez[2]]); // Kiste a x b x c um P mit beliebigen Achsen
const seiten = Q => Q.map((p, i) => { const c = Q[(i + 1) % Q.length]; return { x: (p[0] + c[0]) / 2, y: (p[1] + c[1]) / 2, w: Math.atan2(p[0] - c[0], c[1] - p[1]), l: Math.hypot(c[0] - p[0], c[1] - p[1]), a: p, e: c }; }); // Seiten eines Vielecks: Mitte, Richtung nach außen, Länge
const lage = (a, b) => { const d = V(...b).sub(V(...a)), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(OBEN, d.normalize())); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, [1, l, 1]]; }; // Stab der Länge 1 längs y von a nach b legen
const setze = (b, teil, ...wo) => { for (const [g, m] of teil.fertig ? teil.fertig() : teil) b.add(m, g, ...wo); return b; }; // fertige Baugruppe versetzt einbauen
const FLECK = new T.PlaneGeometry(1, 1).toNonIndexed(); // Lichtfleck, zeigt nach +z
function glatt(g, grad = 40) { // rundet die Kanten eines Netzes: Normalen gleicher Ecken werden gemittelt, solange die Flächen weniger als grad Grad auseinanderliegen
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = Math.cos(grad * Math.PI / 180), H = new Map(), o = new Float32Array(n.length);
  for (let i = 0; i < p.length; i += 3) { const k = Math.round(p[i] * 4096) + '/' + Math.round(p[i + 1] * 4096) + '/' + Math.round(p[i + 2] * 4096); let l = H.get(k); if (!l) H.set(k, l = []); l.push(i); }
  for (const l of H.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] >= c) { x += n[j]; y += n[j + 1]; z += n[j + 2]; } const d = Math.hypot(x, y, z) || 1; o[i] = x / d; o[i + 1] = y / d; o[i + 2] = z / d; }
  n.set(o); return g;
}
function rundum(liste) { // fertige Baugruppen [[teil, winkel], ...] um die z-Achse gedreht zu wenigen Netzen verschmelzen; teil = [[Geometrie, Werkstoff], ...]
  const je = new Map(); for (const [teil, w] of liste) for (const [g, m] of teil) { let e = je.get(m); if (!e) je.set(m, e = { n: 0, l: [] }); e.l.push([g, w]); e.n += g.attributes.position.count; }
  return [...je].map(([m, e]) => { const P = new Float32Array(e.n * 3), N = new Float32Array(e.n * 3), U = new Float32Array(e.n * 2); let o = 0;
    for (const [g, w] of e.l) { const p = g.attributes.position.array, n = g.attributes.normal.array, c = Math.cos(w), s = Math.sin(w), k = p.length / 3; for (let i = 0; i < k; i++) { const a = i * 3, d = (o + i) * 3; P[d] = p[a] * c - p[a + 1] * s; P[d + 1] = p[a] * s + p[a + 1] * c; P[d + 2] = p[a + 2]; N[d] = n[a] * c - n[a + 1] * s; N[d + 1] = n[a] * s + n[a + 1] * c; N[d + 2] = n[a + 2]; } U.set(g.attributes.uv.array, o * 2); o += k; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); return [g, m]; });
}
function gestreckt(teil, sx, sy, sz) { // fertige Baugruppe strecken, die Normalen werden nachgeführt
  for (const [g] of teil) { const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { p[i] *= sx; p[i + 1] *= sy; p[i + 2] *= sz; const x = n[i] / sx, y = n[i + 1] / sy, z = n[i + 2] / sz, l = Math.hypot(x, y, z) || 1; n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l; } } return teil;
}

// ---------- Lichter: ein Werkstoff für alle. In u steht statt eines Bildorts die Lichtart (ganze Zahl), dahinter ein Lauf von 0 bis 1 (als Bruchteil mal 0,9), in v die Phase ----------
let LICHT = null, takt = 0;
const leuchte = (g, art, ph = 0, f) => { const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, art + (f ? Math.min(.999, Math.max(0, f(p.getX(i), p.getY(i), p.getZ(i)))) * .9 : 0), ph); return g; }; // f(x, y, z) -> Lauf
const FLECKE = {}, scheibe = (r, n = 20, ph = 0) => leuchte(new T.CircleGeometry(r, n), 4, ph, (x, y) => Math.hypot(x, y) / r); // Glutscheibe einer Düse: innen weiß, außen rot
function baukasten() { // wie der Baukasten des Spiels; Lichter (S.glut, S.fenster ...) sind nur Marken und landen alle im gemeinsamen Lichtwerkstoff
  const b = sammler(), k = { add(m, g, ...r) { if (m.licht !== undefined) { takt = (takt + 1) % 16; if (g === FLECK) g = FLECKE[m.licht * 16 + takt] ||= leuchte(FLECK.clone(), m.licht, takt / 16); else leuchte(g, m.licht, takt / 16); m = LICHT; } b.add(m, g, ...r); return k; }, fertig: () => b.fertig() }; return k;
}
const GLSL = `vec3 eisernLicht(vec2 l, float t) { float a = floor(l.x + .0005), k = clamp((l.x - a) / .9, 0., 1.), p = l.y;
  if (a < .5) return vec3(4.2, .74, .19) * (.9 + .1 * sin(t * 1.3 + p * 6.283));
  if (a < 1.5) return vec3(2.3, 1.85, 1.2) * (1. - .75 * step(.93, p) * step(.72, fract(sin(floor(t * 6.) * 12.9898 + 4.1) * 43758.5453)));
  if (a < 2.5) return vec3(.8, 2.2, 3.4) * (.8 + .2 * sin(t * 2.1 + p * 6.283));
  if (a < 3.5) { float x = fract(t * .7 + p); return vec3(5.2, .5, .22) * (.05 + .95 * smoothstep(0., .04, x) * (1. - smoothstep(.16, .22, x))); }
  if (a < 4.5) { float f = .85 + .1 * sin(t * 11. + p * 40.) + .05 * sin(t * 23.7 + p * 91.); return mix(vec3(6.5, 5., 3.4), vec3(4.4, .8, .16), smoothstep(.08, .8, k)) * f * (1. - .5 * k * k); }
  if (a < 5.5) { float w = pow(max(0., sin(6.283 * (k * 6. - t * .3 + p))), 6.); return vec3(4.2, .74, .19) * (.32 + 1.1 * w); }
  if (a < 6.5) { float x = fract(t * .55 + p); return vec3(3.4, 3.4, 3.8) * (.03 + step(x, .035) + step(.1, x) * step(x, .135)); }
  if (a < 7.5) { float w = pow(max(0., sin(6.283 * (k * 2.5 + t * .45))), 3.); return vec3(4.2, .74, .19) * (.42 + 1.05 * w); }
  if (a < 8.5) return vec3(3.2, 1.7, .4);
  if (a < 9.5) return vec3(1.3, .8, .4) * (.16 + .84 * k);
  float w = pow(max(0., sin(6.283 * (k * 5. - t * 1.15 + p))), 8.); return vec3(3.6, 2.6, 1.3) * (.1 + 1.25 * w); }`; // 0 Glut, 1 Fenster (einzelne flackern), 2 kaltes Schildlicht, 3 rotes Blinklicht, 4 Triebwerksglut, 5 Lauflicht, 6 weißer Doppelblitz, 7 Spulen (Ladung läuft zu Lauf 0), 8 Bernstein, 9 Hallenlicht (Lauf = Helligkeit), 10 Leitfeuer (schnelles Lauflicht der Hangars)
function lichtstoff(vor) {
  const m = new T.MeshBasicMaterial({ color: 0xffffff, ...vor }); m.customProgramCacheKey = () => 'eisernlicht';
  m.onBeforeCompile = s => { s.uniforms.zeit = UHR; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float zeit; varying vec2 vL;\n' + GLSL).replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( eisernLicht( vL, zeit ), opacity );'); };
  return m;
}

// ---------- Bilder: drei Flächen 1024 x 1024. Blechhaut (Grauwert, wird je Werkstoff eingefärbt), Relief (rot Höhe, grün Rauheit, blau Metall) und Fensterlichter ----------
function bilder() {
  const N = 1024, lw = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; }, [cf, f] = lw(), [cr, r] = lw(), [cl, l] = lw(), R = saat(8101);
  f.fillStyle = '#dcdcdc'; f.fillRect(0, 0, N, N); r.fillStyle = 'rgb(128,150,255)'; r.fillRect(0, 0, N, N);
  const niet = (x, y) => { r.fillStyle = 'rgb(220,110,255)'; r.fillRect(x - 1, y - 1, 2, 2); f.fillStyle = 'rgba(0,0,0,.2)'; f.fillRect(x - 1, y - 1, 2, 2); };
  const platte = (x, y, w, h) => { const ton = Math.round(221 + (R() - .5) * 26), hoch = Math.round(128 + (R() - .5) * 44), rauh = Math.round(150 + (R() - .5) * 80), z = R();
    f.fillStyle = `rgb(${ton},${ton},${ton})`; f.fillRect(x, y, w, h); r.fillStyle = `rgb(${hoch},${rauh},255)`; r.fillRect(x, y, w, h); r.strokeStyle = 'rgb(28,215,255)'; r.lineWidth = 2; r.strokeRect(x + 1, y + 1, w - 2, h - 2); f.strokeStyle = 'rgba(0,0,0,.6)'; f.lineWidth = 1.4; f.strokeRect(x + .7, y + .7, w - 1.4, h - 1.4); f.fillStyle = 'rgba(255,255,255,.1)'; f.fillRect(x + 2, y + 2, w - 4, 1);
    if (z < .22 && w > 40 && h > 40) { const a = 14 + R() * (w - 34) * .6, c = 12 + R() * (h - 30) * .6, u = Math.round(x + 8 + R() * (w - a - 16)), v = Math.round(y + 8 + R() * (h - c - 16)); r.fillStyle = `rgb(${hoch + 24},${rauh - 40},255)`; r.fillRect(u, v, a, c); r.strokeStyle = 'rgb(40,215,255)'; r.lineWidth = 1.5; r.strokeRect(u, v, a, c); f.strokeStyle = 'rgba(0,0,0,.5)'; f.lineWidth = 1; f.strokeRect(u, v, a, c); f.fillStyle = 'rgba(255,255,255,.06)'; f.fillRect(u, v, a, c); for (const [p, q] of [[3, 3], [a - 3, 3], [3, c - 3], [a - 3, c - 3]]) niet(u + p, v + q); } // Klappe
    else if (z < .36 && w > 34 && h > 26) { const n = 3 + Math.floor(R() * 5), a = Math.min(w - 16, 18 + R() * 40), u = Math.round(x + 8 + R() * (w - a - 16)), v = Math.round(y + 7 + R() * Math.max(0, h - n * 5 - 14)); for (let i = 0; i < n && v + i * 5 < y + h - 6; i++) { r.fillStyle = 'rgb(36,235,255)'; r.fillRect(u, v + i * 5, a, 2.4); f.fillStyle = 'rgba(0,0,0,.7)'; f.fillRect(u, v + i * 5, a, 2.2); } } // Lüftungsschlitze
    else if (z < .62) { if (R() < .5) { const v = y + (R() < .5 ? 5 : h - 5); for (let i = x + 6; i < x + w - 4; i += 9) niet(i, v); } else { const u = x + (R() < .5 ? 5 : w - 5); for (let i = y + 6; i < y + h - 4; i += 9) niet(u, i); } } }; // Nietenreihe
  const teile = (x, y, w, h, n) => { const lang = w > h ? w : h, s = Math.round((.3 + R() * .4) * lang / 8) * 8; if (n && s >= 24 && lang - s >= 24 && (lang > 230 || R() < .8 && lang > 64)) w > h ? (teile(x, y, s, h, n - 1), teile(x + s, y, w - s, h, n - 1)) : (teile(x, y, w, s, n - 1), teile(x, y + s, w, h - s, n - 1)); else platte(x, y, w, h); };
  teile(0, 0, N, N, 12);
  for (let i = 0; i < 900; i++) { const a = R() * .07, lang = 10 + R() * 90, x = R() * N, y = R() * N; f.fillStyle = R() < .4 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.6})`; R() < .75 ? f.fillRect(x, y, 1 + R() * 2.5, lang) : f.fillRect(x, y, lang, 1 + R() * 2); } // Schlieren
  for (let i = 0; i < 260; i++) { r.fillStyle = `rgba(128,${R() < .5 ? 70 : 235},255,${.22 + R() * .3})`; R() < .7 ? r.fillRect(R() * N, R() * N, 2 + R() * 5, 20 + R() * 120) : r.fillRect(R() * N, R() * N, 20 + R() * 100, 2 + R() * 4); } // blanke und stumpfe Streifen
  l.fillStyle = '#000'; l.fillRect(0, 0, N, N); // Fenster: 64 Decks je Bild, in kleinen Blöcken verschieden dicht besetzt
  for (let by = 0; by < 32; by++) for (let bx = 0; bx < 32; bx++) { const k = R(), d = k < .42 ? 0 : k < .72 ? .16 : k < .92 ? .36 : .62; if (!d) continue;
    for (let j = 0; j < 2; j++) { if (R() < .2) continue; let an = R() < d; for (let i = 0; i < 4; i++) { if (R() < .4) an = R() < d; if (!an) continue; const q = R(), h = .5 + R() * .5, [cr0, cg, cb] = q < .07 ? [255, 140, 50] : q < .12 ? [170, 205, 255] : [255, 218, 160]; l.fillStyle = `rgb(${Math.round(cr0 * h)},${Math.round(cg * h)},${Math.round(cb * h)})`; l.fillRect(bx * 32 + i * 8 + 1.5, by * 32 + j * 16 + 6, 5, 3.5); } } }
  const tx = (c, farbe) => { const t = new T.CanvasTexture(c); if (farbe) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  return [tx(cf, true), tx(cr, false), tx(cl, true)];
}

// ---------- Werkstoffe: werden von allen Modellen geteilt ----------
function stoffe(env) {
  // Schichtung für die Ferne: Panzerbänder, Messing und Lichter liegen nur knapp über dem Blech. Damit sie bei großem Abstand nicht flimmern, rückt jede Schicht im Tiefenpuffer ein wenig vor
  const [haut, relief, lichter] = bilder(), vor = f => ({ polygonOffset: true, polygonOffsetFactor: -f, polygonOffsetUnits: -4 * f }), farbe = (r, g, b) => new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace).multiplyScalar(1.4);
  const st = (f, rauh, metall, o) => new T.MeshStandardMaterial({ envMap: env, envMapIntensity: 1.3, map: haut, color: farbe(...f), bumpMap: relief, bumpScale: 1.5, roughnessMap: relief, roughness: rauh, metalnessMap: relief, metalness: metall, ...o });
  LICHT = lichtstoff(vor(1)); takt = 0;
  return { graphit: st([40, 42, 48], .85, .6), nacht: st([21, 22, 26], 1, .5), rot: st([84, 13, 15], .85, .55, vor(.5)), messing: st([170, 122, 58], .6, .85, vor(.75)), stadt: st([24, 25, 29], .95, .5, { emissiveMap: lichter, emissive: new T.Color(1, 1, 1), emissiveIntensity: 3.2 }),
    glas: new T.MeshStandardMaterial({ envMap: env, color: 0x06070a, roughness: .06, metalness: .9, envMapIntensity: 2.2 }), licht: LICHT, glut: { licht: 0 }, fenster: { licht: 1 }, kalt: { licht: 2 }, blink: { licht: 3 }, blitz: { licht: 6 }, bern: { licht: 8 }, halle: { licht: 9 } };
}

// ---------- Beläge: Panzerplatten, Kleinteile und Fensterreihen ----------
// Rechteck a x c in der xz-Ebene (Mitte im Ursprung, außen ist +y) wird in Felder zerlegt. Die meisten bekommen eine Panzerplatte, in den übrigen liegt Technik offen: Kästen, Rohre, Kühlrippen, Tanks.
function belag(S, R, a, c, o = {}) {
  const t = baukasten(), { gross = 3.2, klein = 1, dick = .22, lose = .16, stoff = [S.graphit], tt = 22, fuge = .05, hoch = 1 } = o; t.add(S.nacht, B(a, .03, c), 0, 0, 0);
  const kiste = (u, v, w, x, z) => versetzt(BU(u, v, w, tt * .5), x * .37, z * .53), kram = (x, z, w, l) => { const k = R(), lang = l > w, q = lang ? w : l, p = lang ? l : w;
    if (k < .34) { const n = 3 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const bw = w * (.18 + R() * .34), bl = l * (.18 + R() * .34), h = (.1 + R() * .38) * hoch; t.add(R() < .55 ? S.nacht : S.graphit, kiste(bw, h, bl, x + i * .7, z), x + (R() - .5) * (w - bw), h / 2, z + (R() - .5) * (l - bl)); } }
    else if (k < .62) { const n = 2 + Math.floor(R() * 3), r = Math.min(.15 * hoch, q / n * .3); for (let i = 0; i < n; i++) { const v = ((i + .5) / n - .5) * q * .84; lang ? t.add(S.nacht, Z(r, r, p * .92, 6), x + v, r * 1.05, z, D) : t.add(S.nacht, Z(r, r, p * .92, 6), x, r * 1.05, z + v, 0, 0, D); } for (const e of [-.3, .3]) t.add(S.graphit, kiste(lang ? q * .9 : .2, r * 2.5, lang ? .2 : q * .9, x + e, z), x + (lang ? 0 : e * p), r * 1.25, z + (lang ? e * p : 0)); }
    else if (k < .84) { const n = Math.min(9, Math.max(3, Math.floor(p / .3))), h = (.16 + R() * .16) * hoch; for (let i = 0; i < n; i++) { const v = ((i + .5) / n - .5) * p * .9; t.add(S.graphit, kiste(lang ? q * .86 : p / n * .4, h, lang ? p / n * .4 : q * .86, x + i * .3, z), x + (lang ? 0 : v), h / 2, z + (lang ? v : 0)); } }
    else { const r = Math.min(q * .34, .5 * hoch); t.add(S.graphit, Z(r, r, p * .66, 10), x, r * .8, z, lang ? D : 0, 0, lang ? 0 : D).add(S.messing, Z(r * 1.06, r * 1.06, p * .1, 10), x, r * .8, z, lang ? D : 0, 0, lang ? 0 : D).add(S.nacht, kiste(lang ? q * .8 : p * .8, r * .7, lang ? p * .8 : q * .8, x, z), x, r * .35, z); }
    if (R() < .4) t.add(R() < .5 ? S.glut : S.fenster, FLECK, x + (R() - .5) * w * .7, .02, z + (R() - .5) * l * .7, -D, 0, 0, [.13, .13, 1]); };
  const teile = (x, z, w, l, n) => {
    if (n && (w > gross || l > gross || R() < .55 && Math.max(w, l) > klein * 2)) { const s = .34 + R() * .32; w > l ? (teile(x, z, w * s, l, n - 1), teile(x + w * s, z, w * (1 - s), l, n - 1)) : (teile(x, z, w, l * s, n - 1), teile(x, z + l * s, w, l * (1 - s), n - 1)); return; }
    const mx = x + w / 2, mz = z + l / 2; if (R() < lose && Math.min(w, l) > .5) return kram(mx, mz, w - fuge * 4, l - fuge * 4);
    const h = dick * (.4 + R() * .85); t.add(stoff[Math.floor(R() * stoff.length)], platte(w - fuge * 2, l - fuge * 2, h, Math.min(.07, h * .5), tt, R), mx, 0, mz);
    if (R() < .1 && Math.min(w, l) > .8) { const e = .14 + R() * .2; t.add(S.nacht, kiste(Math.min(w * .4, .7), e, Math.min(l * .4, .7), mx, mz), mx + (R() - .5) * w * .3, h + e / 2, mz + (R() - .5) * l * .3); } };
  teile(-a / 2, -c / 2, a, c, 12); return t;
}
// Fensterreihe von a nach e. dreh wendet den Lichtfleck (zeigt nach +z) nach außen; w liegt längs der Reihe, wenn quer nicht gesetzt ist
function reihe(b, m, R, a, e, dreh, o = {}) {
  const { w = .17, h = .085, ab = .36, an = .5, quer = false } = o, d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = Math.floor(Math.hypot(...d) / ab); let hell = R() < an;
  for (let i = 0; i <= n; i++) { if (R() < .22) hell = R() < an; if (!hell || R() < .14) continue; const k = n ? i / n : .5; b.add(m, FLECK, a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k, ...dreh, quer ? [h, w, 1] : [w, h, 1]); }
}
const mische = (A, C, k) => A.map((p, i) => [p[0] + (C[i][0] - p[0]) * k, p[1] + (C[i][1] - p[1]) * k]), weite = (Q, d) => { const mx = Q.reduce((s, p) => s + p[0], 0) / Q.length, my = Q.reduce((s, p) => s + p[1], 0) / Q.length; return Q.map(p => { const l = Math.hypot(p[0] - mx, p[1] - my) || 1; return [p[0] + (p[0] - mx) / l * d, p[1] + (p[1] - my) / l * d]; }); }; // Querschnitte mischen und aufweiten
// Stadtfeld a x c auf der xz-Ebene: Hochhäuser mit Fensterbild, Dächer, Masten mit Blinklicht
function stadtfeld(S, R, a, c, o = {}) {
  const t = baukasten(), { zahl = 8, hoch = 5, tt = 40, mast = .35, lang = 3, dicke = 2.6 } = o, raster = () => Math.floor(R() * 64) / 64;
  for (let i = 0; i < zahl; i++) { const w = 1.1 + R() * dicke, l = 1.1 + R() * dicke, h = hoch * (.22 + R() * R() * .8), x = (R() - .5) * (a - w), z = (R() - .5) * (c - l);
    t.add(S.stadt, versetzt(BU(w, h, l, tt), raster(), raster()), x, h / 2, z).add(S.graphit, BU(w + .24, .16, l + .24, tt), x, h + .08, z);
    if (h > hoch * .4 && R() < .6) { const w2 = w * .6, l2 = l * .6, h2 = h * (.2 + R() * .3); t.add(S.stadt, versetzt(BU(w2, h2, l2, tt), raster(), raster()), x, h + h2 / 2, z).add(S.graphit, BU(w2 + .2, .14, l2 + .2, tt), x, h + h2 + .07, z); if (R() < mast) { const m = lang * (.4 + R() * .6); t.add(S.nacht, Z(.05, .09, m, 4), x, h + h2 + m / 2, z).add(R() < .6 ? S.blink : S.blitz, new T.OctahedronGeometry(.17), x, h + h2 + m, z); } }
    else if (R() < mast * .6) { const m = lang * (.3 + R() * .4); t.add(S.nacht, Z(.04, .07, m, 4), x + w * .3, h + m / 2, z - l * .3); } }
  return t;
}
// Hangar: Gehäuse a x c auf der xz-Ebene, h hoch, oben offen; drinnen Leitlinie, Lichtbänder und abgestellte Maschinen
function hangar(S, R, a, c, h, tt = 40) {
  const t = baukasten(), A = [[a / 2, -c / 2], [a / 2, c / 2], [-a / 2, c / 2], [-a / 2, -c / 2]];
  t.add(S.graphit, rahmen(A, versatz(A, -.7), h, tt, (x, y, z) => [x, z + h / 2, y])).add(S.messing, rahmen(versatz(A, .06), versatz(A, -.5), .16, tt, (x, y, z) => [x, z + h + .02, y])).add(S.nacht, B(a - 1.2, .06, c - 1.2), 0, .05, 0).add(S.glut, B(a - 3, .04, .12), 0, .1, 0);
  for (const e of [-1, 1]) { t.add(S.bern, B(a - 2.4, .12, .06), 0, h * .55, e * (c / 2 - .72)); for (let x = -a / 2 + 1.6; x < a / 2 - 1; x += 1.4) t.add(S.fenster, B(.3, .05, .12), x, .09, e * (c / 2 - 1.1)); }
  for (let i = 0, n = Math.floor(a / 3.2); i < n; i++) if (R() < .7) { const x = -a / 2 + 2 + i * 3.2 + R(); t.add(S.graphit, BU(.9, .3, 1.5, tt), x, .26, (R() - .5) * (c - 3.4)).add(S.rot, B(.5, .1, .6), x, .44, 0); }
  return t;
}
// Geschützstand auf der xz-Ebene: Drehkranz, Panzerhaus, zwei Rohre nach -z, um den Winkel e angehoben; k ist die Größe
function batterie(S, k = 1, e = .35) {
  const t = baukasten(), tt = 20, q = (a, y0, y1, y2) => [[a, y0], [a, y1], [a * .5, y2], [-a * .5, y2], [-a, y1], [-a, y0]].map(([x, y]) => [x * k, y * k]);
  t.add(S.graphit, Z(.9 * k, 1.05 * k, .4 * k, 8), 0, .2 * k, 0).add(S.messing, Z(.93 * k, .93 * k, .08 * k, 8), 0, .42 * k, 0).add(S.graphit, loft([[-.9 * k, q(.6, .4, .9, 1.1)], [.8 * k, q(.75, .4, 1.1, 1.35)]], tt)).add(S.rot, B(k, .08 * k, 1.1 * k), 0, 1.3 * k, .1 * k, .14);
  for (const s of [-1, 1]) t.add(S.nacht, Z(.1 * k, .12 * k, 1.9 * k, 5), s * .3 * k, (.8 + Math.sin(e) * .95) * k, (-.9 - Math.cos(e) * .95) * k, e - D).add(S.messing, Z(.14 * k, .14 * k, .24 * k, 5), s * .3 * k, (.8 + Math.sin(e) * 1.8) * k, (-.9 - Math.cos(e) * 1.8) * k, e - D);
  t.add(S.glut, FLECK, 0, .82 * k, -.92 * k, 0, Math.PI, 0, [.3 * k, .07 * k, 1]); return t;
}
const lauf = (g, f, ph = 0, art = 5) => leuchte(g, art, ph, f); // Lauflicht: f(x, y, z) gibt den Lauf von 0 bis 1 längs der Bahn

// ---------- Kleine Schiffe ----------
function reifjaeger(S) { // Reifjäger: Nadelrumpf, Ringflügel an drei Streben, Gabel aus zwei Kanonen unter dem Bug
  const b = baukasten(), t = 1.1, q6 = (w, h, y = 0) => [[w, y], [w * .5, y + h], [-w * .5, y + h], [-w, y], [-w * .5, y - h * .8], [w * .5, y - h * .8]], tr = (w, y0, v, y1) => [[w, y0], [v, y1], [-v, y1], [-w, y0]];
  b.add(S.graphit, loft([[-1, q6(.01, .008)], [-.72, q6(.042, .036)], [-.4, q6(.082, .07)], [-.06, q6(.122, .105)], [.26, q6(.135, .118)], [.5, q6(.122, .112)], [.64, q6(.1, .1)]], t)).add(S.rot, loft([[.2, q6(.143, .127)], [.4, q6(.137, .123)]], t)).add(S.messing, loft([[.4, q6(.14, .125)], [.425, q6(.136, .121)]], t));
  b.add(S.glas, loft([[-.52, tr(.012, .048, .006, .058)], [-.34, tr(.056, .058, .03, .136)], [-.14, tr(.066, .084, .036, .166)], [.04, tr(.05, .1, .022, .138)], [.17, tr(.02, .104, .008, .112)]], t));
  for (const s of [-1, 1]) { b.add(S.glut, Z(.0045, .0045, 1, 5), ...lage([s * .045, .099, -.33], [s * .053, .127, -.14])).add(S.glut, Z(.0045, .0045, 1, 5), ...lage([s * .053, .127, -.14], [s * .038, .121, .03])); // Sehschlitz
    b.add(S.graphit, BU(.024, .032, .62, t), s * .082, -.108, -.53).add(S.rot, BU(.036, .044, .2, t), s * .082, -.108, -.36).add(S.messing, BU(.031, .039, .028, t), s * .082, -.108, -.79).add(S.nacht, Z(.0095, .0095, .17, 8), s * .082, -.108, -.9, D).add(S.messing, Z(.013, .013, .03, 8), s * .082, -.108, -.972, D).add(S.glut, new T.CircleGeometry(.008, 8), s * .082, -.108, -.988, 0, Math.PI); for (const e of [-1, 1]) b.add(S.licht, lauf(B(.004, .009, .4), (x, y, z) => z / .4 + .5, 0, 7), s * .082 + e * .0135, -.108, -.56);
    b.add(S.nacht, BU(.03, .05, .16, t), s * .125, .0, .02).add(S.graphit, loft([[-.02, tr(.02, -.03, .008, -.02)], [.3, tr(.02, -.03, .02, .03)]], t, (x, y, z) => [s * (.118 + y + .03), x, z - .06])); } // Lufthutzen und Seitenwulst
  b.add(S.graphit, loft([[-.5, [[.03, -.07], [.03, -.045], [-.03, -.045], [-.03, -.07]]], [-.36, [[.09, -.118], [.09, -.06], [-.09, -.06], [-.09, -.118]]], [-.12, [[.1, -.13], [.1, -.075], [-.1, -.075], [-.1, -.13]]], [.1, [[.06, -.112], [.06, -.085], [-.06, -.085], [-.06, -.112]]]], t)); // Kinn trägt die Gabel
  // Reif: Ringflügel mit rotem Panzerband und Glutlinie an der Hinterkante
  b.add(S.graphit, glatt(drehteil([[.7, .13], [.722, .24], [.716, .45], [.702, .55], [.694, .45], [.686, .24]], 72, t * 1.8), 30)).add(S.rot, drehteil([[.714, .27], [.728, .285], [.728, .385], [.714, .4]], 56, t, { zu: false })).add(S.messing, drehteil([[.699, .125], [.708, .15], [.692, .15]], 56, t));
  for (let i = 0; i < 3; i++) { const w = D + i * TAU / 3, c = Math.cos(w), s = Math.sin(w), f = (x, y, z) => [z * c - x * s, z * s + x * c, y], q = (d, a, e) => [[d, a + (e - a) * .25], [d, a + (e - a) * .7], [0, e], [-d, a + (e - a) * .7], [-d, a + (e - a) * .25], [0, a]];
    b.add(S.graphit, loft([[.06, q(.022, -.02, .44)], [.4, q(.016, .14, .47)], [.692, q(.011, .2, .5)]], t, f)).add(S.rot, loft([[.3, q(.021, .14, .4)], [.46, q(.019, .2, .42)]], t, f)).add(S.messing, loft([[.655, q(.02, .2, .5)], [.69, q(.02, .21, .5)]], t, f));
    b.add(S.licht, lauf(drehteil([[.699, .545], [.703, .556], [.695, .556]], 20, t, { w0: w + .2, w1: w + TAU / 3 - .2 }), (x, y) => ((Math.atan2(y, x) - w + TAU) % TAU) / TAU * 1.5, i / 3)).add(i ? S.blink : S.blitz, new T.OctahedronGeometry(.014), c * .7, s * .7, .128); }
  b.add(S.graphit, loft([[.08, tr(.012, .1, .004, .13)], [.5, tr(.012, .1, .004, .17)]], t)).add(S.nacht, Z(.004, .004, .16, 5), 0, .8, .42).add(S.nacht, Z(.003, .003, .1, 5), .03, .77, .44);
  b.add(S.nacht, glatt(drehteil([[.085, .6], [.12, .64], [.128, .72], [.112, .8], [.098, .8], [.085, .7], [.06, .66]], 24, t), 40)).add(S.messing, new T.TorusGeometry(.106, .008, 6, 24), 0, 0, .8).add(S.licht, scheibe(.088, 24, .3), 0, 0, .705).add(S.glut, drehteil([[.099, .798], [.087, .708]], 24, t, { zu: false }));
  for (let i = 0; i < 8; i++) { const w = i * TAU / 8 + .39; b.add(S.graphit, B(.012, .03, .1), Math.cos(w) * .125, Math.sin(w) * .125, .7, 0, 0, w + D); } // Kühlrippen an der Düse
  { // Feinheiten: Kanzelrahmen, Kühlrippen und Zuleitungen der Kanonen, Raketenbehälter, Steuerdüsen, Rippen im Reif
    const kz = [[-.52, .012, .048, .006, .058], [-.34, .056, .058, .03, .136], [-.14, .066, .084, .036, .166], [.04, .05, .1, .022, .138], [.17, .02, .104, .008, .112]], N = S.nacht, st = (a, e, r = .0035) => b.add(N, Z(r, r, 1, 5), ...lage(a, e));
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) st([s * kz[k][3], kz[k][4] + .002, kz[k][0]], [s * kz[k + 1][3], kz[k + 1][4] + .002, kz[k + 1][0]]); for (const k of [1, 2, 3]) st([s * kz[k][1], kz[k][2], kz[k][0]], [s * kz[k][3], kz[k][4] + .002, kz[k][0]]);
      for (let z = -.7; z < -.45; z += .035) b.add(N, B(.034, .042, .007), s * .082, -.108, z); b.add(S.messing, B(.03, .006, .05), s * .082, -.089, -.3).add(N, B(.016, .02, .03), s * .082, -.108, -.93); st([s * .082, -.094, -.23], [s * .05, -.07, -.06], .005); st([s * .09, -.12, -.24], [s * .058, -.1, -.04], .004);
      b.add(N, BU(.05, .014, .09, t), s * .09, .062, .46).add(S.glut, FLECK, s * .09, .0695, .46, -D, 0, 0, [.03, .05, 1]).add(S.messing, B(.004, .004, .5), s * .1, .074, -.1); }
    for (const k of [1, 2, 3]) st([-kz[k][3], kz[k][4] + .002, kz[k][0]], [kz[k][3], kz[k][4] + .002, kz[k][0]]); b.add(N, B(.05, .016, .12), 0, .168, .13).add(S.messing, B(.02, .006, .2), 0, .176, .32).add(N, Z(.012, .016, .03, 8), 0, -.14, -.3).add(S.kalt, K(.008, 6), 0, -.156, -.3);
    for (let i = 1; i < 3; i++) { const w = D + i * TAU / 3, c = Math.cos(w), s = Math.sin(w); b.add(N, glatt(Z(.024, .024, .15, 8), 40), c * .38, s * .38 - .02, .22, D).add(S.messing, Z(.026, .026, .012, 8), c * .38, s * .38 - .02, .152, D).add(S.rot, Z(.0255, .0255, .04, 8), c * .38, s * .38 - .02, .25, D); for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(S.glut, new T.CircleGeometry(.0055, 6), c * .38 + x * .01, s * .38 - .02 + y * .01, .144, 0, Math.PI); }
    for (let i = 0; i < 24; i++) { const w = i * TAU / 24 + .13, c = Math.cos(w), s = Math.sin(w); b.add(S.graphit, B(.014, .01, .22), c * .689, s * .689, .34, 0, 0, w + D); if (i % 4 === 1) b.add(N, BU(.06, .012, .05, t), c * .727, s * .727, .19, 0, 0, w + D).add(S.glut, FLECK, c * .7285, s * .7285, .2, ...aussen(w), [.03, .008, 1]); }
    for (let i = 0; i < 10; i++) { const w = i * TAU / 10, c = Math.cos(w), s = Math.sin(w); b.add(N, B(.034, .005, .07), c * .112, s * .112, .775, 0, 0, w + D); }
  }
  return b.fertig();
}
function hammer(S) { // Hammer: breiter, flacher Rochenleib mit zwei Hörnern, dicker Bauch mit Bombenrost, am Heck ein flacher Reif um zwei Triebwerke
  const b = baukasten(), R = saat(61), t = 1.6, G = S.graphit, N = S.nacht, fl = (E, aus, h, m) => b.add(m, flicken(E, aus, h, R, .02, 3, .012));
  const q = (w, h, hb, c, cb) => { const xs = c + (w - c) * .45, xb = cb + (w - cb) * .4; return [[w, 0], [xs, h * .5], [c, h], [-c, h], [-xs, h * .5], [-w, 0], [-xb, -hb * .4], [-cb, -hb], [cb, -hb], [xb, -hb * .4]]; };
  const sp = [[-1.38, q(.09, .05, .05, .04, .04)], [-1.05, q(.24, .13, .12, .1, .1)], [-.6, q(.5, .2, .22, .16, .2)], [-.1, q(1.02, .22, .27, .2, .3)], [.45, q(1.4, .2, .27, .22, .3)], [.75, q(1.34, .17, .22, .22, .28)], [.95, q(.7, .15, .16, .22, .24)], [1.2, q(.36, .12, .12, .18, .18)]], P = (s, i) => [sp[s][1][i][0], sp[s][1][i][1], sp[s][0]];
  b.add(G, loft(sp, t));
  for (const [i, j, aus] of [[0, 1, [.3, 1, 0]], [4, 5, [-.3, 1, 0]]]) { fl([P(3, i), P(3, j), P(4, j), P(4, i)], aus, .018, S.rot); fl([P(2, i), P(2, j), P(3, j), P(3, i)], aus, .014, G); fl([P(4, i), P(4, j), P(5, j), P(5, i)], aus, .014, G); } // Panzerfelder auf den Flügeln
  for (const [i, j, aus] of [[1, 2, [.2, 1, 0]], [3, 4, [-.2, 1, 0]], [2, 3, [0, 1, 0]]]) for (const s of [2, 3, 4]) fl([P(s, i), P(s, j), P(s + 1, j), P(s + 1, i)], aus, .014, s === 3 && i === 2 ? S.rot : G);
  b.add(S.glas, loft([[-1.12, [[.03, .1], [.012, .12], [-.012, .12], [-.03, .1]]], [-.9, [[.11, .13], [.06, .215], [-.06, .215], [-.11, .13]]], [-.62, [[.14, .17], [.075, .265], [-.075, .265], [-.14, .17]]], [-.42, [[.08, .19], [.03, .225], [-.03, .225], [-.08, .19]]]], t));
  for (const s of [-1, 1]) { b.add(S.glut, Z(.005, .005, 1, 5), ...lage([s * .087, .176, -.9], [s * .11, .22, -.62])); // Sehschlitz
    b.add(G, loft([[-1.5, [[.012, -.012], [.012, .012], [-.012, .012], [-.012, -.012]]], [-1.28, [[.045, -.03], [.045, .04], [-.045, .04], [-.045, -.03]]], [-.5, [[.075, -.05], [.075, .06], [-.075, .06], [-.075, -.05]]], [-.15, [[.075, -.03], [.075, .05], [-.075, .05], [-.075, -.03]]]], t, (x, y, z) => [x + s * .58, y, z])); // Horn
    b.add(S.rot, BU(.17, .13, .26, t), s * .58, .005, -.74).add(S.messing, BU(.11, .09, .05, t), s * .58, .003, -1.22).add(N, Z(.014, .014, .22, 6), s * .58, -.06, -1.38, D).add(S.glut, new T.CircleGeometry(.012, 6), s * .58, -.06, -1.492, 0, Math.PI); for (const e of [-1, 1]) b.add(S.licht, lauf(B(.005, .012, .5), (x, y, z) => z / .5 + .5, 0, 7), s * .58 + e * .079, .0, -.85);
    b.add(N, BU(.05, .16, 1, t), s * .43, -.27, .13).add(N, BU(.17, .07, .32, t), s * .31, .178, .16).add(S.glut, FLECK, s * .31, .185, -.002, 0, Math.PI, 0, [.12, .012, 1]).add(N, B(.1, .03, .12), s * .15, .2, .64).add(S.messing, B(.012, .012, 1), s * .4, -.356, .13).add(N, glatt(drehteil([[.1, 1.02], [.15, 1.08], [.158, 1.3], [.14, 1.45], [.125, 1.45], [.11, 1.3], [.07, 1.16]], 24, t), 40), s * .24, 0, 0).add(S.messing, new T.TorusGeometry(.134, .01, 5, 24), s * .24, 0, 1.45).add(S.licht, scheibe(.113, 24, s * .2 + .5), s * .24, 0, 1.275).add(S.glut, drehteil([[.126, 1.448], [.111, 1.3]], 24, t, { zu: false }), s * .24, 0, 0);
    b.add(G, B(.03, .16, .26), s * .24, .23, 1.2).add(G, B(.03, .16, .26), s * .24, -.23, 1.2).add(G, B(.24, .03, .26), s * .5, 0, 1.2).add(S.blink, new T.OctahedronGeometry(.02), s * 1.372, .012, .6).add(G, B(.02, .09, .24), s * 1.36, -.03, .6); }
  // Bombenrost im Bauch: zwei Reihen zu fünf
  for (const z of [-.12, .38]) { b.add(N, B(.84, .03, .05), 0, -.275, z - .12).add(N, B(.84, .03, .05), 0, -.275, z + .1); for (let i = -2; i <= 2; i++) b.add(G, Z(.062, .062, .3, 8), i * .16, -.34, z, D).add(G, new T.ConeGeometry(.062, .11, 8), i * .16, -.34, z - .205, -D).add(S.rot, Z(.066, .066, .05, 8), i * .16, -.34, z - .1, D).add(N, B(.016, .12, .09), i * .16, -.34, z + .13).add(N, B(.12, .016, .09), i * .16, -.34, z + .13); }
  // Reif um die Triebwerke
  const HQ = achteck(.6, .3, .15); b.add(G, reif(HQ, [[0, .98], [.02, 1.08], [.014, 1.36], [0, 1.44], [-.016, 1.36], [-.03, 1.08]], t)).add(S.rot, reif(HQ, [[.016, 1.12], [.03, 1.14], [.03, 1.26], [.016, 1.28]], t, false)).add(S.messing, reif(HQ, [[-.002, .975], [.012, 1.0], [-.014, 1.0]], t)).add(S.licht, lauf(reif(HQ, [[-.003, 1.435], [.003, 1.446], [-.009, 1.446]], t), (x, y) => (Math.atan2(y, x) / TAU + 1) % 1));
  const tr = (w, y0, v, y1) => [[w, y0], [v, y1], [-v, y1], [-w, y0]]; b.add(G, loft([[-.4, tr(.07, .19, .03, .25)], [.2, tr(.1, .19, .05, .275)], [.86, tr(.07, .14, .04, .215)]], t)); for (let i = 0; i < 5; i++) b.add(N, B(.13, .012, .03), 0, .262 - i * .004, .3 + i * .07); // Rückgrat mit Kühlschlitzen
  b.add(N, Z(.006, .006, .3, 5), .3, .32, .2).add(N, Z(.004, .004, .2, 5), .34, .27, .26).add(G, BU(.13, .05, .42, t), 0, -.232, -.62).add(N, Z(.022, .022, .05, 8), 0, -.265, -.74).add(S.glut, K(.01, 6), 0, -.292, -.74);
  { // Feinheiten: Kanzelrahmen, Rückenturm, Kühlrippen an den Hörnern, Lichter am Rost, Lauflicht an den Flügelkanten
    const kz = [[-1.12, .03, .1, .012, .12], [-.9, .11, .13, .06, .215], [-.62, .14, .17, .075, .265], [-.42, .08, .19, .03, .225]], st = (a, e, r = .005) => b.add(N, Z(r, r, 1, 5), ...lage(a, e));
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) st([s * kz[k][3], kz[k][4] + .003, kz[k][0]], [s * kz[k + 1][3], kz[k + 1][4] + .003, kz[k + 1][0]]); for (const k of [1, 2]) st([s * kz[k][1], kz[k][2], kz[k][0]], [s * kz[k][3], kz[k][4] + .003, kz[k][0]]);
      for (let z = -1.12; z < -.9; z += .04) b.add(N, B(.1, .1, .008), s * .58, .004, z); b.add(S.messing, Z(.019, .019, .03, 6), s * .58, -.06, -1.47, D).add(N, B(.03, .05, .1), s * .58, -.045, -1.25); st([s * .5, .04, -.5], [s * .3, .15, -.3], .008); st([s * .52, -.02, -.46], [s * .34, .1, -.2], .006);
      b.add(S.licht, lauf(B(.008, 1, .008), (x, y) => y + .5), ...lage([s * 1.403, .002, .46], [s * 1.343, .002, .75])).add(S.licht, lauf(B(1, .008, .008), x => s * x + .5, .5), s * 1.02, .002, .852, 0, s * .303, 0, [.66, 1, 1]);
      for (let i = 0; i < 4; i++) b.add(N, BU(.1, .01, .05, t), s * (.62 + i * .17), .168 - i * .034, .32 + i * .02, 0, 0, -s * .2).add(N, B(.06, .012, .012), s * (.62 + i * .17), .172 - i * .034, .32 + i * .02, 0, 0, -s * .2);
      b.add(N, Z(.008, .008, .2, 6), s * .028, .312, .36, D).add(S.messing, Z(.011, .011, .03, 6), s * .028, .312, .27, D); }
    for (const k of [1, 2]) st([-kz[k][3], kz[k][4] + .003, kz[k][0]], [kz[k][3], kz[k][4] + .003, kz[k][0]]);
    b.add(G, Z(.07, .08, .03, 10), 0, .275, .5).add(G, loft([[-.08, [[.05, 0], [.05, .03], [.025, .05], [-.025, .05], [-.05, .03], [-.05, 0]]], [.08, [[.06, 0], [.06, .04], [.03, .065], [-.03, .065], [-.06, .04], [-.06, 0]]]], t, (x, y, z) => [x, y + .285, z + .5])).add(S.rot, B(.07, .006, .1), 0, .348, .51).add(S.glut, FLECK, 0, .312, .418, 0, Math.PI, 0, [.05, .01, 1]).add(S.blitz, new T.OctahedronGeometry(.018), 0, .335, 1.2).add(N, Z(.004, .004, .07, 4), 0, .3, 1.2);
    for (const z of [-.12, .38]) { b.add(S.licht, lauf(B(.8, .006, .008), x => x / .8 + .5, z), 0, -.293, z - .12); for (let i = -2; i <= 2; i++) b.add(S.bern, B(.02, .005, .02), i * .16, -.2745, z + .02); }
  }
  return b.fertig();
}

// ---------- Fernmodelle: dieselben Umrisse aus wenigen Flächen. Für die Schwärme der Armada in der Ferne und für die abgestellten Maschinen in den Hangars ----------
function reifjaegerFern(S) {
  const b = baukasten(), t = 1.1, q6 = (w, h) => [[w, 0], [w * .5, h], [-w * .5, h], [-w, 0], [-w * .5, -h * .8], [w * .5, -h * .8]];
  b.add(S.graphit, loft([[-1, q6(.01, .008)], [-.4, q6(.082, .07)], [.26, q6(.135, .118)], [.64, q6(.1, .1)]], t)).add(S.rot, loft([[.2, q6(.143, .127)], [.42, q6(.137, .124)]], t, null, 0));
  b.add(S.graphit, drehteil([[.7, .13], [.722, .24], [.702, .55], [.686, .24]], 16, t * 1.8)).add(S.rot, drehteil([[.714, .27], [.728, .285], [.728, .385], [.714, .4]], 16, t, { zu: false }));
  for (let i = 0; i < 3; i++) { const w = D + i * TAU / 3; b.add(S.graphit, B(.03, .58, .34), Math.cos(w) * .4, Math.sin(w) * .4, .33, 0, 0, w - D); }
  for (const s of [-1, 1]) b.add(S.graphit, B(.026, .034, .62), s * .082, -.108, -.53);
  b.add(S.nacht, Z(.125, .1, .2, 8), 0, 0, .7, D).add(S.licht, scheibe(.1, 8, .3), 0, 0, .802);
  return b.fertig();
}
function hammerFern(S) {
  const b = baukasten(), t = 1.6, G = S.graphit, q = (w, h, hb, c, cb) => { const xs = c + (w - c) * .45, xb = cb + (w - cb) * .4; return [[w, 0], [xs, h * .5], [c, h], [-c, h], [-xs, h * .5], [-w, 0], [-xb, -hb * .4], [-cb, -hb], [cb, -hb], [xb, -hb * .4]]; };
  b.add(G, loft([[-1.38, q(.09, .05, .05, .04, .04)], [-.6, q(.5, .2, .22, .16, .2)], [-.1, q(1.02, .22, .27, .2, .3)], [.45, q(1.4, .2, .27, .22, .3)], [.75, q(1.34, .17, .22, .22, .28)], [1.2, q(.36, .12, .12, .18, .18)]], t));
  for (const s of [-1, 1]) { b.add(G, loft([[-1.5, [[.012, -.012], [.012, .012], [-.012, .012], [-.012, -.012]]], [-1.28, [[.045, -.03], [.045, .04], [-.045, .04], [-.045, -.03]]], [-.15, [[.075, -.03], [.075, .05], [-.075, .05], [-.075, -.03]]]], t, (x, y, z) => [x + s * .58, y, z]));
    b.add(S.rot, B(.17, .13, .26), s * .58, .005, -.74).add(S.nacht, Z(.16, .12, .44, 8), s * .24, 0, 1.24, D).add(S.licht, scheibe(.13, 8, s * .2 + .5), s * .24, 0, 1.462); }
  const HQ = achteck(.6, .3, .15), tr = (w, y0, v, y1) => [[w, y0], [v, y1], [-v, y1], [-w, y0]];
  b.add(G, reif(HQ, [[0, .98], [.02, 1.08], [0, 1.44], [-.03, 1.08]], t)).add(S.rot, reif(HQ, [[.016, 1.12], [.03, 1.14], [.03, 1.26], [.016, 1.28]], t, false)).add(G, loft([[-.4, tr(.07, .19, .03, .25)], [.2, tr(.1, .19, .05, .275)], [.86, tr(.07, .14, .04, .215)]], t));
  return b.fertig();
}

// ---------- Schlachtschiff ----------
const aussen = w => [-D, D - w, 0]; // dreht einen Lichtfleck so, dass er in der xy-Ebene in Richtung w nach außen zeigt
function brecherRumpf(S) { // Rumpf des Brechers im alten Maß (wird danach gestreckt): Gabel aus zwei Klingenrümpfen, dazwischen liegt die Lanze offen. Hinten die Zitadelle, um die Taille der achteckige Panzerreif, am Heck fünf Düsen
  const b = baukasten(), R = saat(1905), t = 14, G = S.graphit, N = S.nacht, ROT = S.rot, ME = S.messing, PI = Math.PI, unten = Q => Q.map(([x, y]) => [x, -y]).reverse();
  const lb = (x, y, z, rz, a, c, o) => setze(b, belag(S, R, a, c, o), x, y, z, 0, 0, rz), fl = (E, aus, h, m = G, n = 1) => { for (const q of streifen(E, n)) b.add(m, flicken(q, aus, h * (.7 + R() * .6), R)); };
  const sockel = (x, y, z, r) => [x, y, z, r];
  { // Zinken: obere und untere Panzerschale um einen dunklen Kern, dazwischen läuft außen wie innen ein Graben
    const ob = [[2.8, .7], [2.8, 3.1], [1.8, 4.1], [-1.8, 4.1], [-2.8, 3.1], [-2.8, .7]], so = [[2.8, .5], [2.8, 1.5], [2.65, 1.8], [2.35, 1.8], [2.2, 1.5], [2.2, .5]], sl = [[2.8, .5], [2.8, .8], [2.65, 1], [2.35, 1], [2.2, .8], [2.2, .5]], kz = [[2.3, -2.9], [2.3, 2.9], [-2.3, 2.9], [-2.3, -2.9]], kragen = achteck(2.8, 4.1, 1);
    for (const s of [-1, 1]) { const f = (x, y, z) => [s * (8.6 + x), y, z], X = x => s * (8.6 + x);
      b.add(G, loft([[-58, so], [-42, ob], [5, ob]], t, f)).add(G, loft([[-58, unten(sl)], [-42, unten(ob)], [5, unten(ob)]], t, f)).add(N, loft([[-57.6, [[2.7, -.55], [2.7, .55], [2.3, .55], [2.3, -.55]]], [-42, kz], [5, kz]], t, f));
      b.add(ME, loft([[-58.2, weite(so, .07)], [-55.4, weite(mische(so, ob, 2.6 / 16), .07)]], t, f)).add(ME, loft([[-58.2, weite(unten(sl), .07)], [-55.4, weite(mische(unten(sl), unten(ob), 2.6 / 16), .07)]], t, f));
      { const o = k => mische(ob, so, k).map(([x, y]) => f(x, y, -42 - 16 * k)), u = k => mische(unten(ob), unten(sl), k).map(([x, y]) => f(x, y, -42 - 16 * k)), q = (p, i, j) => [p(.01)[i], p(.01)[j], p(.82)[j], p(.82)[i]]; // Platten auf den schrägen Spitzen
        fl(q(o, 2, 3), [0, 1, 0], .14, G, 3); fl(q(o, 0, 1), [s, 0, 0], .14, G, 3); fl(q(o, 1, 2), [s, 1, 0], .16, ROT, 3); fl(q(o, 4, 5), [-s, 0, -.3], .12, G, 3); fl(q(u, 2, 3), [0, -1, 0], .14, G, 3); fl(q(u, 4, 5), [s, 0, 0], .14, G, 3); fl(q(u, 3, 4), [s, -1, 0], .12, G, 3); fl(q(u, 0, 1), [-s, 0, -.3], .12, G, 3); }
      for (const [z0, z1] of [[-42, -35.1], [-32.9, -13.1], [-10.9, 0]]) { const l = z1 - z0, m = (z0 + z1) / 2, n = Math.max(1, Math.round(l / 5.5)); lb(X(0), 4.1, m, 0, 3.6, l); lb(X(0), -4.1, m, PI, 3.6, l); lb(X(2.8), 2.3, m, -s * D, 1.6, l); lb(X(2.8), -2.3, m, -s * D, 1.6, l);
        for (let i = 0; i < n; i++) b.add(ROT, platte(1.2, l / n - .12, .16, .07, 22, R), X(2.3), 3.6, z0 + (i + .5) * l / n, 0, 0, -s * D / 2).add(G, platte(1.2, l / n - .12, .12, .07, 22, R), X(2.3), -3.6, z0 + (i + .5) * l / n, 0, 0, -s * 1.5 * D); }
      for (const z of [-34, -12]) b.add(ROT, reif(kragen.map(([x, y]) => [X(0) + x, y]), [[-.05, -1.1], [.5, -.9], [.5, .9], [-.05, 1.1]], t, false), 0, 0, z).add(ME, reif(kragen.map(([x, y]) => [X(0) + x, y]), [[.5, -.98], [.6, -.94], [.6, -.8], [.5, -.76]], t, false), 0, 0, z).add(ME, reif(kragen.map(([x, y]) => [X(0) + x, y]), [[.5, .76], [.6, .8], [.6, .94], [.5, .98]], t, false), 0, 0, z); // Panzerkragen
      b.add(N, Z(.13, .13, 44, 6), X(2.46), .38, -19.5, D).add(N, Z(.09, .09, 44, 6), X(2.42), -.3, -19.5, D); for (let z = -41; z < 2; z += 1.2 + R() * 2.4) b.add(R() < .5 ? G : N, B(.36, .5 + R() * .7, .5 + R() * 1.3), X(2.46), (R() - .5) * .4, z);
      reihe(b, S.glut, R, [X(2.33), -.5, -41], [X(2.33), -.5, 1], [0, s * D, 0], { ab: 1.7, an: .75, w: .22, h: .08 }); for (const y of [1.0, 1.28, -1.0, -1.28]) { b.add(N, B(.04, .16, 41.4), X(2.8), y, -21.2); reihe(b, S.fenster, R, [X(2.83), y, -41.5], [X(2.83), y, -.6], [0, s * D, 0]); }
      for (let z = -40; z < -1; z += 4) b.add(S.glut, B(.05, .12, 3.3), X(-2.32), 0, z + 1.65); for (let z = -40.5; z < 0; z += 3) for (const y of [1.9, -1.9]) b.add(G, BU(.3, 2.2, .45, t), X(-2.9), y, z); }
  }
  { // Lanze: Lauf, vier Schienen, Spanten und glühende Spulen; an der Wurzel sitzt die offene Zündkammer
    b.add(N, Z(.95, .95, 43.5, 16), 0, 0, -29.6, D); for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(G, BU(.5, .5, 48.4, t), x * 1.55, y * 1.55, -27.6, 0, 0, D / 2);
    const spule = drehteil([[1.53, 0], [1.42, .11], [1.31, 0], [1.42, -.11]], 14, t);
    for (let i = 0; i < 8; i++) { const z = -8 - i * 6; b.add(G, rahmen(vieleck(8, 2.95, D / 4), vieleck(8, 1.1, D / 4), .7, t), 0, 0, z).add(ME, rahmen(vieleck(8, 3.06, D / 4), vieleck(8, 2.7, D / 4), .2, t), 0, 0, z); if (i < 7) for (let k = 0; k < 6; k++) b.add(S.glut, spule, 0, 0, z - 1.25 - k * .7); }
    b.add(S.glut, K(1.5, 20), 0, 0, -5.7).add(ME, new T.TorusGeometry(1.66, .14, 6, 24), 0, 0, -6.7).add(ME, new T.TorusGeometry(1.66, .14, 6, 24), 0, 0, -4.7).add(G, drehteil([[1.2, -3.4], [3.3, -3.4], [3.3, -2.4], [4.4, -1.5], [4.4, .4]], 8, t, { hart: true, zu: false, w0: D / 4, w1: D / 4 + TAU }));
    b.add(ME, Z(1.25, 1.25, 1.3, 16), 0, 0, -51.4, D).add(S.glut, new T.CircleGeometry(.75, 16), 0, 0, -52.08, 0, PI);
    for (const s of [-1, 1]) b.add(ME, loft([[-55.2, [[1.2, -.2], [1.2, .2], [1, .2], [1, -.2]]], [-52, [[1.7, -.7], [1.7, .7], [1, .7], [1, -.7]]], [-50.6, [[1.7, -.7], [1.7, .7], [1, .7], [1, -.7]]]], t, (x, y, z) => [s * x, y, z])).add(S.glut, B(.05, .5, 2.4), s * .98, 0, -52.6);
    for (const z of [-14, -26, -38]) for (const s of [-1, 1]) { b.add(G, BU(3.8, .6, .8, t), s * 4.5, 0, z); for (const y of [-1, 1]) b.add(N, Z(.13, .13, 1, 6), ...lage([s * 2, y * 1.9, z], [s * 5.8, y * 2.6, z])); }
  }
  { // Zitadelle mit Breitseiten-Erkern, Kiel und Hangar
    const zo = [[11.8, .8], [11.8, 3.8], [9.7, 5.9], [-9.7, 5.9], [-11.8, 3.8], [-11.8, .8]], zl = [[11.8, .8], [11.8, 3.6], [9.7, 5.7], [-9.7, 5.7], [-11.8, 3.6], [-11.8, .8]], zv = [[11.8, .8], [11.8, 2.6], [9.7, 4.1], [-9.7, 4.1], [-11.8, 2.6], [-11.8, .8]], zh = [[8, .8], [8, 3.2], [6.4, 4.8], [-6.4, 4.8], [-8, 3.2], [-8, .8]], kern = achteck(11.2, 3.6, 1.6);
    b.add(G, loft([[-1.5, zv], [2.5, zo], [29, zo], [34.5, zh]], t)).add(G, loft([[-1.5, unten(zv)], [2.5, unten(zl)], [29, unten(zl)], [34.5, unten(zh)]], t)).add(N, loft([[-1, kern], [29, kern], [34.6, achteck(7.4, 3.4, 1.5)]], t));
    for (const s of [-1, 1]) { const f = (x, y, z) => [s * x, y, z];
      lb(s * 6.45, 5.9, 19.75, 0, 6.1, 18.5, { gross: 4 }); lb(s * 8.9, 5.9, 6.3, 0, 1.4, 7.2); lb(s * 11.8, 2.75, 5.25, -s * D, 2.1, 5.5); lb(s * 11.8, -2.65, 5.25, -s * D, 1.9, 5.5); lb(s * 7.75, -5.7, 16.25, PI, 3.9, 27.5);
      for (let i = 0; i < 5; i++) b.add(ROT, platte(2.75, 5.05, .3, .12, 22, R), s * 10.75, 4.85, 5.2 + i * 5.3, 0, 0, -s * D / 2).add(G, platte(2.75, 5.05, .22, .1, 22, R), s * 10.75, -4.65, 5.2 + i * 5.3, 0, 0, -s * 1.5 * D);
      for (const y of [1.05, 1.36, -1.05, -1.36]) reihe(b, S.fenster, R, [s * 11.83, y, 2.9], [s * 11.83, y, 8], [0, s * D, 0]); for (const y of [3.35, -3.1]) reihe(b, S.fenster, R, [s * 11.83, y, 8.5], [s * 11.83, y, 28.5], [0, s * D, 0]);
      b.add(N, Z(.16, .16, 9, 6), s * 11.42, .36, 3.5, D).add(N, Z(.16, .16, 6.5, 6), s * 11.2, .36, 31, D, s * -.6); for (let z = -1; z < 8; z += 1.2 + R() * 2) b.add(R() < .5 ? G : N, B(.4, .5 + R() * .8, .5 + R() * 1.2), s * 11.4, (R() - .5) * .4, z); reihe(b, S.glut, R, [s * 11.23, -.55, -.6], [s * 11.23, -.55, 8], [0, s * D, 0], { ab: 1.7, an: .75, w: .22, h: .08 });
      // Erker mit Breitseite
      const voll = [[11.5, -2.6], [14.2, -1.7], [14.2, 1.7], [13.3, 2.9], [11.5, 2.9]], spitz = [[11.5, -1.6], [12.1, -1.3], [12.1, 1.3], [11.9, 1.9], [11.5, 1.9]]; b.add(G, loft([[8, spitz], [11, voll], [25, voll], [28, spitz]], t, f)); lb(s * 12.4, 2.9, 18, 0, 1.7, 13.6);
      fl([[s * 14.2, 1.7, 11], [s * 13.3, 2.9, 11], [s * 13.3, 2.9, 25], [s * 14.2, 1.7, 25]], [s, 1, 0], .2, ROT, 3); fl([[s * 14.2, -1.7, 11], [s * 11.5, -2.6, 11], [s * 11.5, -2.6, 25], [s * 14.2, -1.7, 25]], [s, -3, 0], .16, G, 4); fl([[s * 12.1, -1.3, 8], [s * 12.1, 1.3, 8], [s * 14.2, 1.7, 11], [s * 14.2, -1.7, 11]], [s, 0, -1], .16, ROT); fl([[s * 12.1, -1.3, 28], [s * 12.1, 1.3, 28], [s * 14.2, 1.7, 25], [s * 14.2, -1.7, 25]], [s, 0, 1], .16, G);
      for (let i = 0; i < 5; i++) { const z = 12.6 + i * 2.7; b.add(N, B(.12, .84, 1.5), s * 14.2, -.2, z).add(ME, B(.2, .1, 1.7), s * 14.2, .27, z).add(S.glut, FLECK, s * 14.29, -.2, z, 0, s * D, 0, [1.1, .1, 1]).add(N, Z(.11, .14, 1.1, 6), s * 14.7, -.2, z, 0, 0, D); } for (const y of [.95, 1.3, -1.15]) reihe(b, S.fenster, R, [s * 14.23, y, 11.4], [s * 14.23, y, 24.6], [0, s * D, 0]);
      // Kielwangen neben dem Hangar
      b.add(G, prisma([[4.6, -8.2], [5.6, -5.5], [3.2, -5.5], [3.2, -8.2]], 15, t, (x, y, z) => [s * x, y, z + 17.5])); fl([[s * 4.6, -8.2, 7.5], [s * 5.6, -5.5, 7.5], [s * 5.6, -5.5, 28], [s * 4.6, -8.2, 28]], [s, -.3, 0], .16, G, 6); reihe(b, S.fenster, R, [s * 5.3, -6.6, 8], [s * 5.3, -6.6, 27.5], [-.355 * s, s * D, 0], { an: .4 });
      reihe(b, S.fenster, R, [s * 3.17, -6.3, 10.6], [s * 3.17, -6.3, 24.4], [0, -s * D, 0], { ab: .9, an: .85, w: .34, h: .14 }); reihe(b, S.glut, R, [s * 3.17, -7.7, 10.6], [s * 3.17, -7.7, 24.4], [0, -s * D, 0], { ab: 1.4, an: .9, w: .2, h: .09 }); b.add(ME, B(.3, .16, 15.6), s * 3.35, -8.26, 17.5).add(S.fenster, FLECK, s * 1.6, -5.73, 17.5, D, 0, 0, [.24, 13, 1]); }
    const kq = [[4.6, -8.2], [5.6, -5.5], [-5.6, -5.5], [-4.6, -8.2]], ke = [[5.5, -5.9], [5.6, -5.5], [-5.6, -5.5], [-5.5, -5.9]]; b.add(G, loft([[3, ke], [7.5, kq], [10, kq]], t)).add(G, loft([[25, kq], [28, kq], [32.5, ke]], t));
    fl([[-4.6, -8.2, 7.5], [4.6, -8.2, 7.5], [5.5, -5.9, 3], [-5.5, -5.9, 3]], [0, -1, -1], .2, ROT, 1); fl([[-4.6, -8.2, 28], [4.6, -8.2, 28], [5.5, -5.9, 32.5], [-5.5, -5.9, 32.5]], [0, -1, 1], .2, ROT, 1); lb(0, -8.2, 8.75, PI, 8.8, 2.3); lb(0, -8.2, 26.5, PI, 8.8, 2.8);
    for (const z of [9.85, 25.15]) b.add(ME, B(6.4, .16, .3), 0, -8.26, z); for (let i = 0; i < 3; i++) b.add(G, B(2.2, .5, 3), 0, -5.9, 13 + i * 4.5).add(N, B(.9, .5, 1.6), (i - 1) * 1.7, -6.3, 13 + i * 4.5);
    for (const [z, d] of [[10.03, 0], [24.97, PI]]) reihe(b, S.fenster, R, [-2.8, -6.4, z], [2.8, -6.4, z], [0, d, 0], { ab: .8, an: .8, w: .3, h: .14 });
    // Bugschräge zwischen den Zinken
    fl([[-5.6, 2.62, -1.48], [5.6, 2.62, -1.48], [5.6, 5.88, 2.48], [-5.6, 5.88, 2.48]].map(([x, y, z]) => [x, y - (y > 5 ? 0 : 0), z]), [0, 1, -1], .26, ROT, 1); for (const y of [1.15, 1.5, 1.85, -1.15, -1.5, -1.85]) for (const s of [-1, 1]) reihe(b, S.fenster, R, [s * 4.6, y, -1.53], [s * 5.6, y, -1.53], [0, PI, 0]);
    { // Kommandoband: flach und breit, vorn ein durchgehender Sehschlitz
      const pr = [[3.2, 5.6], [9.8, 5.6], [9, 7.5], [4.4, 7.5]], kl = [[4.2, 5.6], [9.2, 5.6], [8.6, 6.7], [5, 6.7]], w = Math.atan2(1.2, 1.9); b.add(G, loft([[-7.9, kl], [-6.8, pr], [6.8, pr], [7.9, kl]], t, (z, y, x) => [x, y, z])).add(S.fenster, FLECK, 0, 6.795, 3.92, w - PI, 0, 0, [13, .2, 1]).add(ME, B(13.7, .12, .16), 0, 7.53, 4.44).add(ROT, platte(12.6, 3.4, .16, .08, 22, R), 0, 7.5, 7);
      for (let x = -6.3; x <= 6.31; x += .7) b.add(N, B(.09, .44, .1), x, 6.778, 3.944, w); reihe(b, S.fenster, R, [-6.2, 6.1, 3.5], [6.2, 6.1, 3.5], [w - PI, 0, 0], { ab: .5, an: .6 }); reihe(b, S.fenster, R, [-6, 6.6, 9.42], [6, 6.6, 9.42], [-.4, 0, 0], { ab: .6 });
      for (const x of [-5, 5]) b.add(N, Z(.05, .05, 2.8, 5), x, 9, 8).add(N, Z(.03, .03, 1.6, 5), x * .9, 8.4, 8.4).add(G, B(1.4, .3, 1), x, 7.8, 8); b.add(N, B(3.4, .16, .4), 0, 7.8, 8.2).add(G, B(1.2, .4, 1.2), 0, 7.8, 6.2); }
    const rg = [[2.8, 5.8], [2.3, 7], [-2.3, 7], [-2.8, 5.8]]; b.add(G, loft([[10.2, rg], [29.5, rg], [33.8, [[2.2, 4.7], [1.8, 5.9], [-1.8, 5.9], [-2.2, 4.7]]]], t)); lb(0, 7, 19.9, 0, 4.6, 19, { lose: .3, gross: 2.4 }); for (const s of [-1, 1]) reihe(b, S.fenster, R, [s * 2.58, 6.4, 11], [s * 2.58, 6.4, 29], [0, s * D, -s * .39], { ab: .6 });
  }
  const gen = [sockel(0, 7.2, 21.5, 2.1)], tuerme = [sockel(-8.6, 4.25, -22, 1.5), sockel(8.6, 4.25, -22, 1.5), sockel(-6.45, 6.1, 14.5, 1.5), sockel(6.45, 6.1, 14.5, 1.5)];
  { // Taille mit Trommeln und Kühlern, darum der Panzerreif
    b.add(N, loft([[34.3, achteck(7.6, 4.6, 1.8)], [36, achteck(6.8, 4.4, 1.7)], [46, achteck(6.8, 4.4, 1.7)], [47.2, achteck(10, 6, 3)]], t));
    for (const sx of [-1, 1]) { b.add(G, BU(8.2, 2, 5, t), sx * 10.8, 0, 41).add(ROT, BU(4.4, 2.3, 3.4, t), sx * 10.8, 0, 41); for (const sy of [-1, 1]) { b.add(G, Z(1.35, 1.35, 7.6, 14), sx * 5.9, sy * 3.5, 41, D).add(ROT, Z(1.43, 1.43, 1.8, 14), sx * 5.9, sy * 3.5, 41, D).add(ME, Z(1.4, 1.4, .3, 14), sx * 5.9, sy * 3.5, 38, D).add(ME, Z(1.4, 1.4, .3, 14), sx * 5.9, sy * 3.5, 44, D); for (let i = 0; i < 6; i++) b.add(G, B(.1, 1.3, 6.6), sx * (1.8 + i * .44), sy * 5, 41); } }
    for (const sy of [-1, 1]) b.add(G, BU(2.6, 4.6, 5, t), 0, sy * 6.6, 41).add(ROT, BU(2.9, 1.6, 3.4, t), 0, sy * 6.8, 41);
    const HQ = achteck(17.5, 11.5, 5.6), zz = pr => pr.map(([u, z]) => [u, z + 41]);
    b.add(G, reif(HQ, zz([[0, -3.3], [0, -.55], [-.55, -.55], [-.55, .55], [0, .55], [0, 3.3], [-.7, 4], [-2.1, 4], [-2.7, 3.4], [-2.7, -3.4], [-2.1, -4], [-.7, -4]]), t)).add(N, reif(HQ, zz([[-.5, -.56], [-.5, .56]]), t, false)).add(S.glut, reif(HQ, zz([[-.46, -.07], [-.46, .07]]), t, false)).add(ROT, reif(HQ, zz([[0, -2.9], [.22, -2.75], [.22, -1.1], [0, -.95]]), t, false));
    for (const z of [-.68, .68]) b.add(ME, reif(HQ, zz([[0, z - .12], [.1, z - .08], [.1, z + .08], [0, z + .12]]), t, false));
    for (const k of seiten(HQ)) lb(k.x, k.y, 42.95, k.w - D, k.l - .5, 2.4);
    const va = versatz(HQ, -.8), vi = versatz(HQ, -2), vm = versatz(HQ, -1.4), vr = seiten(versatz(HQ, -2.7));
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, n = Math.max(1, Math.round(vr[i].l / 3.2)); for (const [z, d] of [[37, -1], [45, 1]]) { fl([[...va[i], z], [...vi[i], z], [...vi[j], z], [...va[j], z]], [0, 0, d], .15, G, n); const tx = vm[j][0] - vm[i][0], ty = vm[j][1] - vm[i][1]; reihe(b, S.fenster, R, [vm[i][0] + tx * .1, vm[i][1] + ty * .1, z + d * .24], [vm[j][0] - tx * .1, vm[j][1] - ty * .1, z + d * .24], d < 0 ? [0, PI, Math.atan2(ty, -tx)] : [0, 0, Math.atan2(ty, tx)], { an: .3 }); }
      const k = vr[i], c = Math.cos(k.w), s = Math.sin(k.w); for (let q = -k.l / 2 + 1; q < k.l / 2 - .5; q += 2.2) b.add(G, B(.4, .5, 6.4), k.x + s * q - c * .2, k.y - c * q - s * .2, 41, 0, 0, k.w - D); }
    gen.push(sockel(-6.5, 11.95, 41, 2.1), sockel(6.5, 11.95, 41, 2.1)); for (const x of [-6.5, 6.5]) b.add(G, BU(5, .6, 6.6, t), x, 11.7, 41);
  }
  { // Heck: Triebwerksblock mit fünf Düsen
    b.add(G, loft([[47.2, achteck(10, 6, 3)], [52.4, achteck(10, 6, 3)], [53.4, achteck(9.2, 5.2, 2.7)]], t)); lb(0, 6, 49.8, 0, 13.6, 4.8); lb(0, -6, 49.8, PI, 13.6, 4.8);
    for (const s of [-1, 1]) { lb(s * 10, 0, 49.8, -s * D, 5.6, 4.8); b.add(ROT, platte(3.8, 4.6, .3, .12, 22, R), s * 8.5, 4.5, 49.8, 0, 0, -s * D / 2).add(ROT, platte(3.8, 4.6, .3, .12, 22, R), s * 8.5, -4.5, 49.8, 0, 0, -s * 1.5 * D); }
    const duesen = [[0, 0, 3.1, 32], [6.2, 2.9, 2.4, 26], [-6.2, 2.9, 2.4, 26], [6.2, -2.9, 2.4, 26], [-6.2, -2.9, 2.4, 26]];
    for (const [x, y, r, n] of duesen) { b.add(N, drehteil([[r * .7, 52.6], [r * .8, 54.2], [r, 57.6], [r * .98, 58], [r * .9, 58], [r * .84, 56], [r * .58, 53.6]], n, t), x, y, 0).add(ME, drehteil([[r, 57.2], [r * 1.05, 57.3], [r * 1.05, 57.7], [r, 57.8]], n, t, { zu: false }), x, y, 0).add(S.licht, scheibe(r * .86, n, (x + y) * .07 + .5), x, y, 55.9);
      for (let i = 0; i < 10; i++) { const w = i * TAU / 10 + .3; b.add(G, B(r * .16, .16, 3), x + Math.cos(w) * r * .88, y + Math.sin(w) * r * .88, 55.3, 0, 0, w); } }
    return { teile: b.fertig(), tuerme, gen, duesen };
  }
}
function brecher(S, orte) { // Brecher: Gabel aus zwei Klingenrümpfen um die offene Lanze, Zitadelle, achteckiger Panzerreif, Triebwerksbank. Der Rumpf wird breit und hoch gestreckt, darauf kommt der Ausbau
  const F = 1.3, roh = brecherRumpf(S), b = baukasten(), R = saat(1907), t = 14, G = S.graphit, N = S.nacht, ROT = S.rot, ME = S.messing, PI = Math.PI, OKT = () => new T.OctahedronGeometry(.2);
  const lb = (x, y, z, rz, a, c, o) => setze(b, belag(S, R, a, c, o), x, y, z, 0, 0, rz), fl = (E, aus, h, m = G, n = 1, tt = 22) => { for (const q of streifen(E, n)) b.add(m, flicken(q, aus, h * (.7 + R() * .6), R, .08, tt)); };
  const bat = (x, y, z, k = 1, rz = 0, e = .35) => setze(b, batterie(S, k, e), x, y, z, 0, 0, rz), mast = (x, y, z, h, licht, d = 1) => { b.add(N, Z(.05, .12, h, 4), x, y + d * h / 2, z, d < 0 ? PI : 0); if (h > 3) b.add(N, B(1.1, .06, .06), x, y + d * h * .62, z).add(N, B(.06, .06, .8), x, y + d * h * .8, z); if (licht) b.add(licht, OKT(), x, y + d * (h + .12), z); };
  const sockel = ([x, y, z, r]) => { b.add(G, Z(r, r * 1.1, .45, 16), x * F, y * F + .2, z).add(ME, new T.TorusGeometry(r * .97, .07, 5, 20), x * F, y * F + .43, z, D); return [x * F, y * F + .45, z]; };
  const tuerme = roh.tuerme.map(sockel), gen = roh.gen.map(sockel), duesen = roh.duesen.map(([x, y]) => [x * F, y * F, 58]);
  for (const s of [-1, 1]) { const X0 = 14.76, f = (u, v, z) => [s * (X0 + u), v, z], voll = [[0, -3.5], [3, -2.3], [3, 1.5], [2.1, 3.1], [0, 3.6]], spitz = [[0, -1.3], [.2, -1.1], [.2, .9], [.1, 1.3], [0, 1.3]];
    { // Wange an der Klinge: Breitseite mit sechs Scharten, darüber ein Fensterband
      const z0 = -32.6, z1 = -13.4, a = z0 + 3, e = z1 - 3, m = (a + e) / 2, l = e - a; b.add(G, loft([[z0, spitz], [a, voll], [e, voll], [z1, spitz]], t, f));
      fl([f(3, 1.5, a), f(2.1, 3.1, a), f(2.1, 3.1, e), f(3, 1.5, e)], [s, 1, 0], .2, ROT, 3); fl([f(0, -3.5, a), f(3, -2.3, a), f(3, -2.3, e), f(0, -3.5, e)], [s * .4, -1, 0], .16, G, 4); fl([f(3, -2.3, a), f(3, -1.2, a), f(3, -1.2, e), f(3, -2.3, e)], [s, 0, 0], .14, G, 3);
      fl([f(.2, -1.1, z0), f(.2, .9, z0), f(3, 1.5, a), f(3, -2.3, a)], [s, 0, -1], .16, ROT); fl([f(.2, -1.1, z1), f(.2, .9, z1), f(3, 1.5, e), f(3, -2.3, e)], [s, 0, 1], .16, G);
      for (const q of streifen([f(3, .55, a + .2), f(3, 1.4, a + .2), f(3, 1.4, e - .2), f(3, .55, e - .2)], 3)) b.add(S.stadt, flicken(q, [s, 0, 0], .1, R, .05, 40, .04));
      for (let i = 0; i < 6; i++) { const z = a + 1.1 + i * (l - 2.2) / 5; b.add(N, B(.12, .84, 1.4), s * (X0 + 3), -.35, z).add(ME, B(.2, .1, 1.6), s * (X0 + 3), .12, z).add(S.glut, FLECK, s * (X0 + 3.09), -.35, z, 0, s * D, 0, [1, .1, 1]).add(N, Z(.11, .14, 1.2, 6), s * (X0 + 3.5), -.35, z, 0, 0, D); }
      lb(s * (X0 + 1.05), 3.37, m, -s * .234, 1.9, l, { gross: 2.6 }); for (const z of [a + 2.4, e - 2.4]) bat(s * (X0 + 1.05), 3.42, z, .62, -s * .234); b.add(S.licht, lauf(B(.07, .1, l), (x, y, z) => z / l + .5), s * (X0 + 3.03), -2.18, m); }
    { // hintere Wange mit seitlichem Hangar: innen Lichtbänder, Leitfeuer und abgestellte Jäger
      const z0 = -10.6, a = -7.6, ha = -6.5, he = 1.9, e = 4, ob = [[0, 1.1], [3, 1.1], [3, 1.5], [2.1, 3.1], [0, 3.6]], un = [[0, -3.5], [3, -2.3], [3, -1.9], [0, -1.9]], m = (ha + he) / 2, l = he - ha;
      b.add(G, loft([[z0, spitz], [a, voll], [ha, voll]], t, f)).add(G, loft([[he, voll], [e, voll]], t, f)).add(G, loft([[ha, ob], [he, ob]], t, f, 0)).add(G, loft([[ha, un], [he, un]], t, f, 0)).add(N, B(.1, 3, l), s * (X0 + .3), -.4, m);
      fl([f(3, 1.5, a), f(2.1, 3.1, a), f(2.1, 3.1, e), f(3, 1.5, e)], [s, 1, 0], .2, ROT, 3); fl([f(0, -3.5, a), f(3, -2.3, a), f(3, -2.3, e), f(0, -3.5, e)], [s * .4, -1, 0], .16, G, 3); fl([f(.2, -1.1, z0), f(.2, .9, z0), f(3, 1.5, a), f(3, -2.3, a)], [s, 0, -1], .16, ROT);
      lb(s * (X0 + 1.05), 3.37, (a + e) / 2, -s * .234, 1.9, e - a, { gross: 2.6 }); bat(s * (X0 + 1.05), 3.42, -4.4, .62, -s * .234);
      for (const [y, h] of [[1.2, .16], [-2, .16]]) b.add(ME, B(.14, h, l + .5), s * (X0 + 3.03), y, m); for (const z of [ha - .1, he + .1]) b.add(ME, B(.14, 3.2, .16), s * (X0 + 3.03), -.4, z);
      for (const u of [.9, 2.1]) b.add(S.bern, B(.1, .05, l - .6), s * (X0 + u), 1.06, m); b.add(S.licht, lauf(B(.12, .04, l - .4), (x, y, z) => z / l + .5), s * (X0 + 1.6), -1.87, m); for (let z = ha + .6; z < he; z += 1.2) b.add(S.fenster, B(.1, .05, .22), s * (X0 + 2.75), -1.86, z).add(S.fenster, B(.1, .05, .22), s * (X0 + .55), -1.86, z);
      for (let i = 0; i < 3; i++) { const z = ha + 1.5 + i * 2.7; b.add(G, BU(1.2, .34, 1.7, t), s * (X0 + 1.5), -1.55, z).add(ROT, B(.6, .1, .7), s * (X0 + 1.5), -1.34, z + .2).add(N, new T.TorusGeometry(.62, .06, 4, 10), s * (X0 + 1.5), -1.5, z + .35); }
      for (const q of streifen([f(3, -1.1, a + .2), f(3, 1, a + .2), f(3, 1, ha - .3), f(3, -1.1, ha - .3)], 1)) b.add(S.stadt, flicken(q, [s, 0, 0], .1, R, .05, 40, .04)); for (const q of streifen([f(3, -1.6, he + .3), f(3, 1.3, he + .3), f(3, 1.3, e - .1), f(3, -1.6, e - .1)], 1)) b.add(S.stadt, flicken(q, [s, 0, 0], .1, R, .05, 40, .04)); }
    // Batterien auf und unter den Klingen, Lauflicht im Graben
    for (const z of [-39, -29, -16.5, -6]) bat(s * 11.18, 5.33 + .25, z, .8); for (const z of [-38, -27, -16, -5]) bat(s * 11.18, -5.33 - .2, z, .8, PI); b.add(S.blink, OKT(), s * 11.18, 2.5, -57.4).add(S.blitz, OKT(), s * 14, .1, -55.5);
    b.add(S.licht, lauf(B(.07, .09, 40), (x, y, z) => z / 40 + .5, s * .25), s * 8.1, .55, -21);
    // Kasematten auf der Zitadelle, nach hinten gestaffelt
    for (const [z0, z1, x0, x1, h, n] of [[17.8, 23.3, 4.7, 12.3, 2.3, 0], [23.6, 29.4, 5.1, 11.7, 4.1, 1], [10.6, 12.4, 4.7, 12.3, 1.3, 2]]) { const w = (x1 - x0) / 2, xm = s * (x0 + x1) / 2, y0 = 7.9, q = [[w, 0], [w, h - .5], [w - .5, h], [.5 - w, h], [-w, h - .5], [-w, 0]];
      b.add(S.stadt, loft([[z0, q], [z1, q]], 40, (x, y, z) => [xm + x, y0 + y, z])); setze(b, belag(S, R, w * 2 - 1.1, z1 - z0 - .3, { gross: 2.4, hoch: .8 }), xm, y0 + h, (z0 + z1) / 2); b.add(ME, B(w * 2 + .1, .12, .14), xm, y0 + h - .5, z0 - .05).add(ROT, B(w * 2 + .16, .5, .1), xm, y0 + h * .34, z0 - .04);
      if (n < 2) { bat(xm, y0 + h + .2, z0 + 1.7, n ? .9 : .8); bat(xm + s * (w - 1.4), y0 + h + .2, z1 - 1.5, .6); mast(xm - s * (w - .8), y0 + h + .2, z1 - .8, 2 + n * 2.2, n ? S.blitz : S.blink); } }
    for (const z of [4.2, 8.4]) bat(s * 11.6, 7.9, z, .7); for (const z of [5, 12, 19, 26]) bat(s * 12.4, -7.5, z, .75, PI); for (const z of [13, 23]) bat(s * (18.46 - 1.5), 3.95, z, .7);
    // Reif: Batterien auf den Flanken, Blinklichter an den Ecken
    for (const y of [-5.2, 0, 5.2]) bat(s * 23.05, y, 41.6, .8, -s * D); for (const x of [3.6, 12]) bat(s * x, -15.2, 41.6, .8, PI); bat(s * 3.2, 15.2, 41.6, .8); b.add(S.blink, OKT(), s * 19.2, 11.4, 37 - .1).add(S.blink, OKT(), s * 19.2, -11.4, 37 - .1).add(S.blitz, OKT(), s * 23.1, 0, 45.2);
  }
  { // Leib im Reif: achteckiger Block statt der schmalen Taille, davor ein Häuserband
    const WQ = achteck(16.6, 9.4, 4.4); b.add(G, loft([[30.4, achteck(13.2, 7.2, 3.4)], [33, WQ], [45.8, WQ], [47.2, achteck(13, 7.8, 3.9)]], t));
    for (const k of seiten(WQ)) { lb(k.x, k.y, 35, k.w - D, k.l - .5, 3.7, { gross: 3 }); const c = Math.cos(k.w), s = Math.sin(k.w); b.add(S.glut, B(k.l - 1.6, .05, .14), k.x + c * .04, k.y + s * .04, 36.95, 0, 0, k.w - D); }
    setze(b, stadtfeld(S, R, 20, 2.6, { zahl: 13, hoch: 3, dicke: 1.6, lang: 3.6 }), 0, 9.4, 34.8); setze(b, stadtfeld(S, R, 18, 2.4, { zahl: 9, hoch: 2.2, dicke: 1.4, mast: .2 }), 0, -9.4, 34.8, 0, 0, PI);
  }
  { // Mastenwald auf dem Rücken hinter dem Generator, Kommandomasten, Kielantennen
    for (let i = 0; i < 16; i++) { const x = (R() - .5) * 5, z = 24.8 + R() * 4.6, h = 1.6 + R() * R() * 6.5; mast(x, 9.1, z, h, h > 4.4 ? (R() < .5 ? S.blink : S.blitz) : R() < .25 ? S.bern : null); }
    for (const x of [-8.6, 8.6]) { mast(x, 9.75, 8.6, 6.4, S.blitz); mast(x * .62, 9.75, 9.1, 3.8, S.blink); } for (let i = 0; i < 7; i++) mast((R() - .5) * 9, -10.7, 26 + R() * 5.5, 1.4 + R() * 3.6, i % 3 ? null : S.blink, -1);
    b.add(G, BU(4.4, 1, 3.2, t), 0, 9.5, 27.2).add(ROT, B(4.6, .3, 1.6), 0, 9.9, 27.2);
  }
  { // Kielhangar: Deckenlicht, Leitfeuer, aufgehängte Jäger
    for (const x of [-2.9, 2.9]) b.add(S.bern, B(.16, .05, 13.4), x, -7.5, 17.5); b.add(S.licht, lauf(B(.2, .05, 13.6), (x, y, z) => z / 13.6 + .5), 0, -7.48, 17.5);
    for (let i = 0; i < 4; i++) for (const x of [-2.2, 2.2]) { if (R() < .2) continue; const z = 12 + i * 3.6; b.add(N, Z(.07, .07, .9, 4), x, -7.9, z).add(G, BU(1.1, .32, 1.7, t), x, -8.5, z).add(ROT, B(.5, .1, .7), x, -8.7, z + .2).add(N, new T.TorusGeometry(.6, .06, 4, 10), x, -8.5, z + .35); }
    for (const z of [10.6, 24.4]) b.add(S.bern, B(6.4, .08, .08), 0, -10.5, z);
  }
  { // Triebwerksbank: vier Nebendüsen zu den fünf alten, glühende Wände, darum ein Panzerschurz
    for (const [x, y, r] of [[0, 5.95, 1.45], [0, -5.95, 1.45], [11.25, 0, 1.3], [-11.25, 0, 1.3]]) { duesen.push([x, y, 58]); b.add(N, glatt(drehteil([[r * .7, 52.6], [r * .8, 54.2], [r, 57.6], [r * .98, 58], [r * .9, 58], [r * .84, 56], [r * .58, 53.6]], 16, t), 40), x, y, 0).add(ME, drehteil([[r, 57.2], [r * 1.06, 57.3], [r * 1.06, 57.7], [r, 57.8]], 16, t, { zu: false }), x, y, 0).add(S.licht, scheibe(r * .86, 16, x * .1 + y * .07), x, y, 55.9); }
    for (const [x, y] of duesen) { const r = (x || y ? Math.abs(x) > 9 || !x ? 0 : 2.4 : 3.1) * F; if (r) b.add(S.glut, drehteil([[r * .9, 57.9], [r * .845, 56.2]], 24, t, { zu: false }), x, y, 0); }
    b.add(G, reif(achteck(12.7, 7.5, 3.75), [[-.6, 53.2], [.1, 53.2], [.5, 54], [.5, 55.6], [.1, 56.2], [-.6, 56.2]], t)).add(ROT, reif(achteck(12.7, 7.5, 3.75), [[.5, 54.3], [.66, 54.4], [.66, 55.2], [.5, 55.3]], t, false)).add(S.glut, reif(achteck(12.7, 7.5, 3.75), [[-.62, 56.1], [-.62, 55.6]], t, false));
  }
  orte.brecher = { tuerme, generatoren: gen, kern: [0, 0, -5.7], duesen, hangar: [0, -8.2 * F, 17.5], boxen: [[-11.18, 0, -26.5, 3.8, 5.9, 31.5], [11.18, 0, -26.5, 3.8, 5.9, 31.5], [-16.6, 0, -14.3, 2, 3.8, 18.4], [16.6, 0, -14.3, 2, 3.8, 18.4], [0, 0, -28, 3.9, 3.9, 27], [0, -.5, 16.5, 18.7, 10.4, 18], [0, 10.4, 23.6, 12.6, 2, 6.2], [0, 0, 35.6, 16.8, 9.7, 1.6], [0, 0, 41, 23.4, 15.4, 4.2], [0, 0, 52.5, 13.4, 8.2, 5.6]] };
  return rundum([[gestreckt(roh.teile, F, F, 1), 0], [b.fertig(), 0]]);
}

// ---------- Anbauten des Brechers: stehen auf y = 0, der Fuß reicht etwas in den Rumpf ----------
function turm(S) { // Geschützturm: Drehkranz mit Zähnen, kantiges Panzergehäuse, zwei Rohre nach vorn
  const b = baukasten(), R = saat(31), t = 3, G = S.graphit, N = S.nacht, fl = (E, aus, h, m) => b.add(m, flicken(E, aus, h, R, .05, 6, .04));
  b.add(N, drehteil([[1.3, -.3], [1.3, .1], [1.18, .24], [.8, .24]], 12, t, { hart: true, zu: false }), 0, 0, 0, -D).add(S.messing, new T.TorusGeometry(1.1, .045, 5, 20), 0, .25, 0, D); for (let i = 0; i < 12; i++) { const w = i * TAU / 12; b.add(G, BU(.2, .2, .22, t), Math.cos(w) * 1.3, -.02, Math.sin(w) * 1.3, 0, -w); }
  const v = [[.6, .22], [.6, .68], [.4, .86], [-.4, .86], [-.6, .68], [-.6, .22]], m = [[1, .22], [1, .98], [.66, 1.3], [-.66, 1.3], [-1, .98], [-1, .22]], h = [[.96, .22], [.96, .94], [.62, 1.22], [-.62, 1.22], [-.96, .94], [-.96, .22]], e = [[.6, .3], [.6, .72], [.4, .9], [-.4, .9], [-.6, .72], [-.6, .3]], p = (Q, i, z) => [Q[i][0], Q[i][1], z];
  b.add(G, loft([[-1.05, v], [-.3, m], [.7, h], [1.1, e]], t));
  for (const s of [0, 4]) fl([p(m, s, -.3), p(m, s + 1, -.3), p(h, s + 1, .7), p(h, s, .7)], [s ? -1 : 1, 0, 0], .07, S.rot); fl([p(m, 2, -.3), p(m, 3, -.3), p(h, 3, .7), p(h, 2, .7)], [0, 1, 0], .06, G); fl([p(v, 2, -1.05), p(v, 3, -1.05), p(m, 3, -.3), p(m, 2, -.3)], [0, 1, -1], .06, S.rot);
  for (const s of [-1, 1]) b.add(G, Z(.2, .17, .5, 10), s * .34, .56, -1.12, D).add(N, Z(.105, .09, 1.3, 8), s * .34, .56, -1.7, D).add(S.messing, Z(.13, .13, .2, 8), s * .34, .56, -2.3, D).add(N, BU(.16, .5, .5, t), s * 1.03, .56, .1).add(G, BU(.1, .3, .7, t), s * .5, 1.3, .25);
  b.add(S.glut, FLECK, 0, .6, -1.065, 0, Math.PI, 0, [.26, .06, 1]).add(N, BU(.3, .16, .3, t), 0, 1.3, .5).add(S.blink, new T.OctahedronGeometry(.09), 0, 1.44, .5).add(N, Z(.02, .02, .8, 4), -.5, 1.6, .6); for (let i = 0; i < 4; i++) b.add(N, B(1, .05, .06), 0, .42 + i * .14, 1.02 + (i < 2 ? .06 : 0));
  for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) b.add(N, B(.3, .3, .03), s * .34, .56, -1.36 - k * .09); b.add(S.licht, lauf(B(.02, .03, 1.1), (x, y, z) => z / 1.1 + .5, 0, 7), s * .34, .68, -1.78).add(S.messing, B(.05, .34, .9), s * 1.02, .62, .1).add(N, Z(.06, .06, .8, 6), s * .78, 1.0, .25, D).add(S.fenster, FLECK, s * 1.012, .5, -.02, 0, s * D, 0, [.3, .05, 1]);
    b.add(N, BU(.34, .1, .5, t), s * .3, 1.3, -.02).add(S.glut, FLECK, s * .3, 1.353, -.02, -D, 0, 0, [.2, .04, 1]); for (let k = 0; k < 3; k++) b.add(G, B(.05, .22, .05), s * 1.0, .4, -.2 + k * .28); }
  b.add(N, Z(.014, .014, .5, 4), .5, 1.5, .7).add(S.messing, drehteil([[1.3, -.02], [1.34, 0], [1.34, .06], [1.3, .08]], 12, t, { hart: true, zu: false }), 0, 0, 0, -D);
  return b.fertig();
}
function generator(S) { // Schildgenerator: achteckiger Panzersockel mit Kühlrippen, darin eine kalt leuchtende Kuppel unter vier Krallen
  const b = baukasten(), t = 3.5, G = S.graphit, o = { hart: true, zu: false, w0: D / 4, w1: D / 4 + TAU };
  b.add(G, drehteil([[1.8, -.3], [1.8, .3], [1.5, .56], [1.5, .9], [1.25, 1.08], [.9, 1.08]], 8, t, o), 0, 0, 0, -D).add(S.rot, drehteil([[1.5, .6], [1.58, .64], [1.58, .82], [1.5, .86]], 8, t, o), 0, 0, 0, -D).add(S.messing, new T.TorusGeometry(1.12, .06, 5, 24), 0, 1.09, 0, D).add(S.kalt, new T.SphereGeometry(1, 24, 9, 0, TAU, 0, D * 1.1), 0, 1.02, 0);
  for (let i = 0; i < 8; i++) { const w = i * TAU / 8, c = Math.cos(w), s = Math.sin(w); for (const q of [-.36, 0, .36]) b.add(S.nacht, BU(.62, .62, .09, t), c * 1.72 - s * q, .62, s * 1.72 + c * q, 0, -w); b.add(S.fenster, FLECK, c * 1.81, .06, s * 1.81, 0, D - w, 0, [.5, .07, 1]); }
  b.add(S.licht, lauf(new T.TorusGeometry(1.2, .035, 4, 32), (x, y) => (Math.atan2(y, x) / TAU + 1) % 1, 0, 7), 0, 1.0, 0, D).add(S.messing, drehteil([[1.8, .3], [1.84, .32], [1.84, .4], [1.8, .42]], 8, t, o), 0, 0, 0, -D).add(S.nacht, drehteil([[1.82, -.2], [1.86, -.18], [1.86, .2], [1.82, .22]], 8, t, o), 0, 0, 0, -D);
  for (let i = 0; i < 8; i++) { const w = (i + .5) * TAU / 8, c = Math.cos(w), s = Math.sin(w); b.add(G, BU(.3, .5, .3, t), c * 1.62, .82, s * 1.62, 0, -w).add(i % 2 ? S.blink : S.glut, new T.OctahedronGeometry(.07), c * 1.62, 1.12, s * 1.62).add(S.nacht, Z(.05, .05, .7, 5), c * 1.3, 1.0, s * 1.3, 0, -w, D); }
  for (let i = 0; i < 4; i++) { const w = D / 2 + i * D, c = Math.cos(w), s = Math.sin(w), q = (d, h) => [[d, 0], [d, h], [-d, h], [-d, 0]], f = (x, y, a) => { const r = 1.08 + y, k = r * Math.cos(a); return [c * k - s * x, 1.02 + r * Math.sin(a), s * k + c * x]; };
    b.add(G, loft([[-.1, q(.17, .3)], [.3, q(.16, .26)], [.7, q(.13, .2)], [1.02, q(.1, .15)], [1.26, q(.05, .09)]], t, f)).add(S.messing, loft([[1.16, q(.085, .15)], [1.3, q(.045, .1)]], t, f)); }
  return b.fertig();
}

// ---------- Kampfstation Sternfessel ----------
// Der Ring besteht aus 24 Panzermodulen um einen dunklen Kern; zwischen den Modulen laufen Gräben. Er dreht sich als Ganzes, innen trägt er zwei runde Schienen für die Laufwerke der Speichen
const WM = TAU / 48, TGM = Math.tan(WM), FUGE = 1.3, breit = u => (100 + u) * TGM - FUGE; // ein Modul deckt 15 Grad; halbe Breite im Abstand u von der Mittellinie
const BUCHT = { r: 100, z: -15, tief: 18, breit: 9.4, hoch: 8 }; // Großhangar: Mündung in der vorderen Stirnseite des Rings (Mitte im Abstand r, halbe Breite und Höhe), die Bucht reicht tief in den Ring
function ringmodul(S, art, zahl, fern) { // gebaut oben auf der y-Achse: x längs des Rings, y nach außen, z längs der Achse. art: 1 Batterie, 2 Stadt, 3 Dock, 4 Startbucht, 5 Landebucht. 4 und 5 liegen nebeneinander und bilden einen Großhangar
  const s = baukasten(), R = saat(zahl), t = 40, G = S.graphit, N = S.nacht, ROT = S.rot, ME = S.messing, PI = Math.PI, bucht = art > 3, XB = BUCHT.breit, HB = BUCHT.hoch, TB = BUCHT.z + BUCHT.tief;
  const KERN0 = [[12.4, -9], [12.4, 9], [9.6, 12.2], [-9.6, 12.2], [-13.6, 9], [-13.6, -9], [-9.6, -12.2], [9.6, -12.2]], SCHALE0 = [[16, -11], [16, -3.2], [12.8, -3.2], [12.8, 3.2], [16, 3.2], [16, 11], [12, 15], [-12, 15], [-16, 11], [-16, -11], [-12, -15], [12, -15]];
  // Bei den Buchten ist vorn ein Stück aus Kern und Schale geschnitten: Das ist der Hangar
  const KERN = bucht ? [...KERN0.slice(0, 7), [-HB - .6, -12.2], [-HB - .6, TB + .6], [HB + .6, TB + .6], [HB + .6, -12.2], KERN0[7]] : KERN0, SCHALE = bucht ? [...SCHALE0.slice(0, 11), [-HB, -15], [-HB, TB], [HB, TB], [HB, -15], SCHALE0[11]] : SCHALE0;
  s.add(N, loft([[-1, KERN], [1, KERN]], t, (u, z, k) => [k * (100 + u) * TGM, 100 + u, z], 0)).add(G, loft([[-1, SCHALE], [1, SCHALE]], t, (u, z, k) => [k * breit(u), 100 + u, z]));
  const lb = (x, y, z, rx, rz, a, c, o) => setze(s, belag(S, R, a, c, { tt: 40, gross: 9, klein: 3.4, dick: .4, hoch: 1.8, fuge: .08, lose: .12, ...o }), x, y, z, rx, 0, rz), auf = (teil, x, y, d, ry = 0) => setze(s, teil, x, y, d * 15, d * D, ry, 0);
  // Großhangar: Die Bucht ist vorn offen. Der Boden liegt außen (dorthin drückt die Drehung des Rings), hinten führt ein Tor tiefer in den Ring. Aus der Startbucht laufen die Leitfeuer hinaus, in die Landebucht hinein
  const grossbucht = () => {
    const aus = art === 4, zm = (TB - 15) / 2, l = TB + 15, yb = 100 + HB, yd = 100 - HB, raus = z => aus ? .5 - z : .5 + z, okt = r => new T.OctahedronGeometry(r);
    for (const e of [-1, 1]) s.add(G, loft([[-15, [[XB, yd], [breit(-HB), yd], [breit(HB), yb], [XB, yb]]], [TB, [[XB, yd], [breit(-HB), yd], [breit(HB), yb], [XB, yb]]]], t, (x, y, z) => [e * x, y, z])); // Seitenwände zum Graben hin
    lb(0, yb, zm, 0, PI, 2 * XB - .3, l - .4, { hoch: .5, lose: .04, gross: 5, dick: .16 }); lb(0, yd, zm, 0, 0, 2 * XB - .3, l - .4, { lose: .34, gross: 4.4, klein: 1.6, hoch: 1.2 }); // Boden: flache Platten. Decke: offene Technik
    for (const x of [-6, -2, 2, 6]) s.add(N, B(.9, .5, l - 1.6), x, yd + .3, zm).add(S.fenster, B(.5, .14, l - 2), x, yd + .6, zm); // Lichtbänder unter der Decke
    // Rückwand: Tor mit zwei halb offenen Flügeln, dahinter das helle Innere; darüber der Leitstand, links und rechts Lichtsäulen
    const TA = [[6.4, 104.7], [-6.4, 104.7], [-6.4, 95.9], [6.4, 95.9]];
    s.add(N, B(12.6, 8.6, .3), 0, 100.3, TB - .16).add(ME, rahmen(TA, versatz(TA, -.55), .8, t), 0, 0, TB - .4).add(S.licht, leuchte(B(5.6, 8, .06), 9, 0, (x, y) => .62 - Math.abs(y) * .11), 0, 100.3, TB - .34);
    for (const y of [97.6, 99.4, 101.2, 103]) s.add(N, B(5.8, .2, .16), 0, y, TB - .42); s.add(N, B(.26, 8.2, .2), 0, 100.3, TB - .44); // Gitter im Tor
    for (const e of [-1, 1]) { s.add(G, BU(3, 8.2, .36, t), e * 4.55, 100.3, TB - .5).add(ROT, B(2.2, 1.1, .1), e * 4.55, 102.6, TB - .72).add(S.bern, B(.12, 7.8, .1), e * 2.96, 100.3, TB - .7).add(S.licht, leuchte(B(.34, 10.4, .08), 9, 0, () => 1), e * 7.9, 100.6, TB - .06).add(N, B(.8, 11, .1), e * 7.9, 100.6, TB - .02); }
    s.add(S.stadt, versetzt(BU(15.4, 1.9, .5, t), .28, .53), 0, yd + 2, TB - .25).add(G, BU(16.4, .3, 1, t), 0, yd + 3.1, TB - .5).add(S.bern, B(12.4, .08, .08), 0, 105, TB - .5);
    for (const e of [-1, 1]) { // Seitenwände: Spanten, Laufsteg mit Fensterband, Lichtwand über dem Boden
      for (let z = -13; z < TB - 1; z += 3.75) s.add(G, BU(.5, 2 * HB - .3, .7, t), e * (XB - .2), 100, z);
      s.add(S.stadt, versetzt(BU(.3, 2.2, l - 2.4, t), R(), R()), e * (XB - .14), yd + 2.4, zm).add(G, BU(1, .25, l - 1.4, t), e * (XB - .5), yd + 3.7, zm).add(S.bern, B(.08, .1, l - 1.6), e * (XB - 1), yd + 3.74, zm);
      for (let z = -13.9; z < TB - 1; z += 1.25) s.add(S.fenster, B(.1, .34, .42), e * (XB - .1), yb - 2.3, z); s.add(S.bern, B(.08, .1, l - 1.2), e * (XB - .08), yb - .7, zm); // Flutlichter über dem Boden
      // Rollbahn: Randfeuer, daneben abgestellte Maschinen auf ihren Plätzen
      for (let z = -14.2; z < TB - .5; z += 1.5) s.add(S.fenster, B(.22, .1, .34), e * 2.7, yb - .22, z);
      for (let i = 0; i < 3; i++) { const z = -11.8 + i * 4.6, x = e * 6.1, bomber = i === 2 && e > 0; if (fern) setze(s, bomber ? fern.hammer : fern.reifjaeger, x, yb - (bomber ? .37 : .49), z, 0, 0, PI, .385); s.add(S.bern, B(2.4, .06, .1), x, yb - .2, z + 1.3).add(S.bern, B(.1, .06, 1.6), x - e * 1.6, yb - .2, z + .5); }
      // Rahmenlichter und Leitsteg: ein Ausleger vor der Mündung, darauf läuft das Leitfeuer
      s.add(S.blink, okt(.34), e * (XB + .8), yd - .7, -16.1).add(S.blink, okt(.34), e * (XB + .8), yb + .7, -16.1);
      s.add(G, BU(.8, .8, 16, t), e * (XB - .6), yb - .1, -23).add(ME, B(.95, .95, .4), e * (XB - .6), yb - .1, -31).add(S.licht, lauf(B(.28, .28, 15.4), (x, y, z) => raus(z / 15.4), (e + 1) * .25, 10), e * (XB - .6), yb - .64, -23).add(aus ? S.blitz : S.blink, okt(.32), e * (XB - .6), yb - .1, -31.6);
    }
    s.add(S.licht, lauf(B(.45, .1, l - .6), (x, y, z) => raus(z / (l - .6)), 0, 10), 0, yb - .23, zm).add(aus ? S.bern : S.glut, B(11, .1, .3), 0, yb - .22, TB - 1.3); // Leitfeuer in der Mitte der Rollbahn, vor dem Tor die Haltelinie
    // Rahmen der Mündung: rotes Panzerband, innen Messing
    const bo = y => breit(y - 100) - .12, A = [[bo(109.4), 109.4], [-bo(109.4), 109.4], [-bo(90.6), 90.6], [bo(90.6), 90.6]], I = [[XB, yb], [-XB, yb], [-XB, yd], [XB, yd]];
    s.add(ROT, rahmen(A, I, 1.1, t), 0, 0, -15.35).add(ME, rahmen(versatz(I, .32), I, .3, t), 0, 0, -15.95).add(S.blitz, okt(.3), 0, yd - .9, -16.1);
  };
  for (const d of [-1, 1]) { // Stirnseiten: Panzerplatten in drei Bändern, darauf je nach Art Buchten, Hochhäuser, Geschütze, Docks
    const vorn = d < 0, ry = vorn ? PI : 0;
    for (const [y0, y1] of bucht && vorn ? [[88.5, 90.5], [109.5, 111.5]] : [[88.5, 95.7], [96.1, 103.7], [104.1, 111.5]]) lb(0, (y0 + y1) / 2, d * 15, d * D, 0, 2 * breit(y0 - 100) - .7, y1 - y0);
    if (bucht && vorn) grossbucht(); else if (bucht) { auf(hangar(S, R, 9, 3.6, 2.2), -5, 94, d); auf(hangar(S, R, 9, 3.6, 2.2), 5.6, 106.4, d); auf(stadtfeld(S, R, 9, 5, { zahl: 4, hoch: 4 }), 5.5, 93.5, d); auf(batterie(S, 1.5), -6, 106, d, ry); }
    else if (art === 1) { for (const x of [-7, 0, 7]) auf(batterie(S, 1.7, .5), x, 107.6, d, ry); for (const x of [-5.4, 5.4]) auf(batterie(S, 1.3, .3), x, 92.6, d, ry);
      s.add(G, BU(17, 2.6, 1.6, t), 0, 100, d * 15.8, D).add(ROT, flicken([[-8.3, 98.8, d * 16.6], [8.3, 98.8, d * 16.6], [8.3, 101.2, d * 16.6], [-8.3, 101.2, d * 16.6]], [0, 0, d], .3, R, .12, 40)); for (let x = -7; x <= 7; x += 2) s.add(N, Z(.16, .2, 1.6, 6), x, 100, d * 17.4, D).add(S.glut, FLECK, x, 101.6, d * 16.62, 0, vorn ? PI : 0, 0, [.7, .12, 1]); auf(stadtfeld(S, R, 8, 3, { zahl: 3, hoch: 2.6 }), vorn ? 6 : -6, 96, d); }
    else if (art === 2) { auf(stadtfeld(S, R, 19, 7, { zahl: 9, hoch: 5.5 }), 0, 92.6, d); auf(stadtfeld(S, R, 22, 7, { zahl: 11, hoch: 6.2 }), 0, 100.2, d); auf(stadtfeld(S, R, 24, 6.4, { zahl: 10, hoch: 4.6 }), 0, 107.8, d); }
    else { auf(stadtfeld(S, R, 18, 5, { zahl: 6, hoch: 4 }), 0, 92, d); auf(hangar(S, R, 7, 3.4, 2), vorn ? -7 : 7, 107.6, d); // Dock: ein Frachter liegt in zwei Klammern, daneben Kräne
      const z = d * 18.6, f = (x, y, k) => [k, 101 + y, z + x]; s.add(G, loft([[-8.5, achteck(.6, .5, .2)], [-6.5, achteck(1.5, 1.2, .5)], [5.5, achteck(1.5, 1.2, .5)], [8, achteck(1, .9, .4)]], 30, f)).add(ROT, B(5, 2.5, .3), -1, 101, z + d * 1.42).add(S.stadt, versetzt(BU(11.4, .9, 3.06, 40), .3, .2), -.4, 101.2, z).add(S.licht, new T.CircleGeometry(.7, 10), 8.02, 101, z, 0, D, 0);
      for (const x of [-4.6, 3.4]) s.add(G, BU(1, 4.4, 3.4, t), x, 101, d * 16.7).add(ME, B(1.2, 4.6, .3), x, 101, d * 18.5); for (const x of [-9.4, 9.6]) { s.add(N, Z(.2, .3, 5.4, 6), x, 104.2, d * 17.7, D).add(N, B(3.4, .2, .2), x * .86, 104.2, d * 20.2).add(S.blitz, K(.14, 6), x, 104.2, d * 20.5); } }
    for (const [u0, u1, z0, z1] of [[12.25, 15.75, 14.75, 11.25], [-12.25, -15.75, 14.75, 11.25]]) for (const q of streifen([[-breit(u0) + .5, 100 + u0, d * z0], [-breit(u1) + .5, 100 + u1, d * z1], [breit(u1) - .5, 100 + u1, d * z1], [breit(u0) - .5, 100 + u0, d * z0]], 3)) s.add(R() < .7 ? S.stadt : G, flicken(q, [0, u0, d * 12], .32, R, .12, 40, .1)); // Schrägen: Fensterfelder
    // Graben zum Nachbarn: Lauflicht auf dem Kern, Rohrbrücken
    if (!(bucht && vorn)) s.add(S.licht, lauf(B(.22, 1, .08), (x, y) => y + .5), ...lage([91 * TGM, 91, d * 12.26], [109 * TGM, 109, d * 12.26])); for (const y of [93, 101, 108.5]) s.add(N, Z(.3, .3, 3, 6), y * TGM, y, d * 13.1, 0, 0, D).add(G, BU(1, 1.2, 1, t), y * TGM, y, d * 12.6);
    // Außenrand: zwei Panzerstreifen neben dem Graben
    lb(0, 116, d * 7.1, 0, 0, 2 * breit(16) - .8, 7.4);
    if (art === 1) for (const x of [-7, 7]) setze(s, batterie(S, 2, .6), x, 116, d * 7.1, 0, vorn ? 0 : PI, 0); else setze(s, stadtfeld(S, R, 24, 5, { zahl: art === 2 ? 8 : 5, hoch: 2.8, lang: 1.5, dicke: 2 }), 0, 116, d * 7.1);
    s.add(ME, B(2 * breit(16) - .6, .2, .2), 0, 116.06, d * 3.3).add(S.glut, B(2 * breit(16) - 1, .08, .1), 0, 115.5, d * 3.16);
  }
  lb(0, 112.8, 0, 0, 0, 2 * breit(12.8) - .6, 6, { lose: .45, gross: 4.4, klein: 1.8 }); s.add(S.licht, lauf(B(2 * breit(12.8), .1, .2), x => x / (2 * breit(12.8)) + .5), 0, 113.3, 0); // Randgraben mit Lauflicht
  s.add(S.licht, lauf(B(.22, .08, 1), (x, y, z) => z + .5), 112.4 * TGM, 112.46, 0, 0, 0, 0, [1, 1, 17]); for (const z of [-6, 0, 6]) s.add(N, Z(.3, .3, 3, 6), 112.6 * TGM, 113.2, z, 0, 0, D);
  // Innenrand: flach gehalten, hier laufen die Speichen vorbei
  lb(0, 84, 0, 0, PI, 2 * breit(-16) - .6, 6.6, { hoch: .8, dick: .3, gross: 4.5 }); s.add(S.glut, B(2 * breit(-16) - .4, .06, .14), 0, 83.6, 0);
  return s.fertig();
}
const FOLGE = [1, 4, 5, 1, 2, 3]; // Folge der Module rundum, viermal: Batterie, Startbucht, Landebucht, Batterie, Stadt, Dock
function ring(S, fern) { // 24 Module in sechs Spielarten, dazu die beiden Schienen
  const arten = FOLGE.map((a, i) => ringmodul(S, a, [12, 11, 17, 15, 13, 14][i], fern)), b = baukasten(), t = 40;
  for (const z0 of [-7, 7]) { b.add(S.graphit, glatt(drehteil([[86.6, z0 - .8], [86.6, z0 + .8], [81.2, z0 + .8], [81.2, z0 + 3.2], [80.4, z0 + 3.2], [80.4, z0 - 3.2], [81.2, z0 - 3.2], [81.2, z0 - .8]], 144, t), 20)); for (const e of [-1, 1]) b.add(S.messing, drehteil([[81.24, z0 + e * 3.22 - .04], [81.24, z0 + e * 3.22 + .04], [80.36, z0 + e * 3.22 + .04], [80.36, z0 + e * 3.22 - .04]], 144, t)); b.add(S.licht, lauf(drehteil([[80.38, z0 + .3], [80.38, z0 - .3]], 144, t, { zu: false }), (x, y) => (Math.atan2(y, x) / TAU + 1) % 1 * 4 % 1)); }
  return rundum([...Array.from({ length: 24 }, (_, k) => [arten[k % 6], k * TAU / 24]), [b.fertig(), 0]]);
}
function speiche(S) { // Leitungsbrücke von der Nabe (y = 37) bis zum Laufwerk, das unter den Ringschienen hängt; gebaut längs +y. Steht still, während der Ring darüber läuft
  const s = baukasten(), R = saat(31), t = 30, G = S.graphit, N = S.nacht, ROT = S.rot, ME = S.messing, PI = Math.PI, o = { hart: true, zu: false, w0: D / 4, w1: D / 4 + TAU }, dy = (m, pr, n = 8) => s.add(m, drehteil(pr, n, t, o), 0, 0, 0, -D);
  const pr = [[0, 37], [6.2, 37], [6.2, 38.4], [5, 38.8], [5, 40], [8, 41.2], [8, 45.4], [5.6, 47.2], [4.4, 47.8]]; for (let y = 53.4; y < 72; y += 6.4) pr.push([4.4, y - 1.1], [5.3, y - .8], [5.3, y + .8], [4.4, y + 1.1]); pr.push([4.4, 73.2], [7.4, 74.8], [7.4, 76]);
  dy(G, pr); dy(ME, [[6.2, 37.3], [6.4, 37.4], [6.4, 38.1], [6.2, 38.2]]); dy(ROT, [[8, 41.8], [8.3, 42], [8.3, 44.6], [8, 44.8]]); dy(ME, [[8, 41.3], [8.16, 41.36], [8.16, 41.62], [8, 41.7]]); for (let y = 53.4; y < 72; y += 6.4) { dy(ME, [[5.3, y - .5], [5.42, y - .44], [5.42, y + .44], [5.3, y + .5]]); if (y < 66) dy(ROT, [[4.4, y + 1.6], [4.66, y + 1.8], [4.66, y + 4.6], [4.4, y + 4.8]]); }
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { s.add(S.licht, lauf(B(x ? .06 : .14, 1, z ? .06 : .14), (a, y) => y + .5), x * 4.09, 60.5, z * 4.09, 0, 0, 0, [1, 25, 1]); s.add(G, loft([[36, [[.9, 5.2], [.9, 6.6], [-.9, 6.6], [-.9, 5.2]]], [38.6, [[.9, 4.6], [.9, 6.6], [-.9, 6.6], [-.9, 4.6]]]], t, (a, r, y) => [x ? x * r : a, y, z ? z * r : a])).add(ME, B(x ? .5 : 2, .5, z ? .5 : 2), x * 6.3, 36.2, z * 6.3); } // Lauflicht und Klauen der Nabe
  for (const e of [-1, 1]) { s.add(N, glatt(Z(1.3, 1.3, 34, 10), 50), e * 7.2, 58, 0); for (const y of [45, 58, 71]) s.add(G, BU(3.2, 2.2, 3.2, t), e * 7.2, y, 0).add(ME, B(3.3, .3, 3.3), e * 7.2, y, 0); s.add(N, Z(.5, .5, 30, 6), e * 6, 58, 3.4).add(N, Z(.36, .36, 30, 6), e * 6.2, 58, -3.2); }
  for (const d of [-1, 1]) { s.add(G, BU(10, 33, 1.8, t), 0, 58.5, d * 7.4); setze(s, belag(S, R, 9.4, 33, { tt: 30, gross: 6, klein: 2.2, dick: .34, hoch: 1.4 }), 0, 58.5, d * 8.3, d * D); for (const e of [-1, 1]) for (const q of streifen([[e * 5.02, 42.4, d * 6.6], [e * 5.02, 42.4, d * 8.2], [e * 5.02, 74.6, d * 8.2], [e * 5.02, 74.6, d * 6.6]], 4)) s.add(S.stadt, flicken(q, [e, 0, 0], .14, R, .06, 40, .06));
    s.add(ROT, flicken([[-3, 39.4, d * 8.02], [3, 39.4, d * 8.02], [3, 45.2, d * 8.02], [-3, 45.2, d * 8.02]], [0, 0, d], .3, R, .12, 30)); }
  for (let y = 44; y < 73; y += 6.4) { s.add(G, rahmen([[9.6, -8.8], [9.6, 8.8], [-9.6, 8.8], [-9.6, -8.8]], [[8.6, -7.8], [8.6, 7.8], [-8.6, 7.8], [-8.6, -7.8]], .9, t, (x, z, k) => [x, y + k, z])); if (y < 68) for (const e of [-1, 1]) for (const d of [-1, 1]) s.add(N, Z(.32, .32, 1, 5), ...lage([e * 9.1, y, d * 8.3], [e * 9.1, y + 6.4, -d * 8.3 * (Math.round(y) % 2 ? 1 : -1) * .0 + d * 8.3 * (((y - 44) / 6.4) % 2 < 1 ? -1 : 1)])); }
  for (const e of [-1, 1]) for (const d of [-1, 1]) s.add(G, BU(.9, 31, .9, t), e * 9.1, 58.6, d * 8.3);
  // Laufwerk: Sattel unter beiden Schienen mit Rollen, Klammern und glühenden Schleifern
  s.add(G, BU(17, 5.4, 23, t), 0, 76.6, 0).add(ME, B(17.2, .3, 23.2), 0, 74.4, 0).add(ROT, B(17.3, 2.2, 15), 0, 76.8, 0).add(S.stadt, versetzt(BU(17.1, 1.6, 23.1, 40), .2, .35), 0, 78.2, 0);
  for (const z0 of [-7, 7]) { for (const x of [-5.4, 0, 5.4]) s.add(N, glatt(Z(.55, .55, 6.6, 10), 50), x, Math.sqrt(80.4 * 80.4 - x * x) - .58, z0, D).add(ME, Z(.3, .3, 6.9, 6), x, Math.sqrt(80.4 * 80.4 - x * x) - .58, z0, D);
    for (const e of [-1, 1]) s.add(G, BU(15, 3.2, .7, t), 0, 80.4, z0 + e * 3.95).add(G, BU(15, .45, 1.5, t), 0, 81.85, z0 + e * 3.2).add(ME, B(15.1, .2, .74), 0, 82, z0 + e * 3.95).add(S.blink, new T.OctahedronGeometry(.22), e * 7.3, 82.2, z0 + e * 3.95);
    s.add(S.glut, B(3.4, .1, 1.6), -2.7, 79.9, z0).add(S.glut, B(3.4, .1, 1.6), 2.7, 79.9, z0); }
  return s.fertig();
}
function kaefig(S) { // Sternkäfig: neun Panzerblätter um die leere Mitte, Gürtelreif mit den Sitzen der Kupplungen, vorn die Bündelungsanlage, hinten der Reaktor. Verschwindet beim Ausbruch als Ganzes
  const b = baukasten(), R = saat(41), t = 24, G = S.graphit, N = S.nacht, ROT = S.rot, ME = S.messing, PI = Math.PI, A = 1.16, n = 14, R0 = 21.4, kl = a => 1 - .5 * (a / A) ** 2, wi = j => -A + 2 * A * j / n;
  const q = a => { const k = kl(a), w = 4.7 * k, h0 = 3.4 * (.55 + .45 * k), h1 = 1.1 * k; return [[w, -h0], [w, h1 * .3], [w * .62, h1], [-w * .62, h1], [-w, h1 * .3], [-w, -h0]]; }, kugel = (w, a, r) => [Math.cos(w) * r * Math.cos(a), Math.sin(w) * r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i < 9; i++) { const w = D + i * TAU / 9, c = Math.cos(w), s = Math.sin(w), f = (x, y, a) => { const r = (R0 + y) * Math.cos(a); return [c * r - s * x, s * r + c * x, (R0 + y) * Math.sin(a)]; };
    b.add(G, loft(Array.from({ length: n + 1 }, (_, j) => [wi(j), q(wi(j))]), t, f));
    for (const e of [-1, 1]) b.add(S.glut, loft(Array.from({ length: n + 1 }, (_, j) => { const a = wi(j), k = kl(a), x = e * 4.7 * k, h = 3.4 * (.55 + .45 * k); return [a, [[x + .06, -h * .62], [x + .06, -h * .36], [x - .06, -h * .36], [x - .06, -h * .62]]]; }), t, f)); // glühende Kanten zu den Spalten hin
    for (let j = 0; j < n; j++) { if (j === 6 || j === 7) continue; const a0 = wi(j + .07), a1 = wi(j + .93), p = (a, e) => f(e * 4.7 * kl(a) * .56, 1.1 * kl(a), a); b.add(j % 2 ? ROT : G, flicken([p(a0, 1), p(a0, -1), p(a1, -1), p(a1, 1)], [c, s, Math.sin((a0 + a1) / 2) * 2], .3, R, .1, 30, .05)); }
    for (const a of [-.86, -.56, -.27, .27, .56, .86]) { const wg = w + TAU / 18, ca = Math.cos(a), sa = Math.sin(a), rr = [Math.cos(wg) * ca, Math.sin(wg) * ca, sa], aa = [-Math.cos(wg) * sa, -Math.sin(wg) * sa, ca], ph = [-Math.sin(wg), Math.cos(wg), 0], k = .6 * (a < 0 ? -1 : 1), L = TAU * 20.2 * ca / 9 - 9.4 * kl(a) + 1.2; // Lamellen in den Spalten
      b.add(N, quader(kugel(wg, a, 20.2), aa.map((v, m) => v * Math.cos(k) + rr[m] * Math.sin(k)), aa.map((v, m) => -v * Math.sin(k) + rr[m] * Math.cos(k)), ph, 1.7, .3, L, t)); }
  }
  // Gürtelreif mit drei Kupplungssitzen
  b.add(G, glatt(drehteil([[25, -1.6], [25, 1.6], [24.2, 2.4], [22.2, 2.4], [21.6, 1.6], [21.6, -1.6], [22.2, -2.4], [24.2, -2.4]], 72, t), 25)).add(ROT, drehteil([[25, -1.1], [25.24, -1], [25.24, 1], [25, 1.1]], 72, t, { zu: false })); for (const e of [-1, 1]) { b.add(ME, drehteil([[25, e * 1.4 - .12], [25.14, e * 1.4 - .08], [25.14, e * 1.4 + .08], [25, e * 1.4 + .12]], 72, t, { zu: false })); b.add(S.licht, lauf(new T.RingGeometry(22.9, 23.5, 72), (x, y) => (Math.atan2(y, x) / TAU + 1) % 1), 0, 0, e * 2.43, 0, e < 0 ? PI : 0); }
  for (let i = 0; i < 3; i++) { const w = D + i * TAU / 3, c = Math.cos(w), s = Math.sin(w); b.add(G, BU(6.6, 1.9, 6.6, t), c * 25.6, s * 25.6, 0, 0, 0, w - D).add(ME, drehteil([[2.8, 26.5], [3.3, 26.5], [3.3, 26.9], [2.8, 26.9]], 8, t, { hart: true, w0: D / 4, w1: D / 4 + TAU }), 0, 0, 0, -D, 0, w - D); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(S.glut, new T.OctahedronGeometry(.3), c * 26.7 - s * x * 2.5, s * 26.7 + c * x * 2.5, z * 2.5); }
  // Gabelarme: drei schwere Bügel greifen vom Reaktor über den Käfig nach vorn und laufen dort in die Zinken der Bündelungsanlage aus
  for (let i = 0; i < 3; i++) { const w = D + TAU / 6 + i * TAU / 3, c = Math.cos(w), s = Math.sin(w), RA = 27.4, m = 16, AA = 1.05, f = (x, y, a) => { const r = (RA + y) * Math.cos(a); return [c * r - s * x, s * r + c * x, (RA + y) * Math.sin(a)]; }, q = [[2.2, 0], [2.2, 2], [1.4, 3], [-1.4, 3], [-2.2, 2], [-2.2, 0]], al = j => -AA + 2 * AA * j / m;
    b.add(G, loft(Array.from({ length: m + 1 }, (_, j) => [al(j), q]), t, f)); for (const e of [-1, 1]) b.add(S.licht, lauf(loft(Array.from({ length: m + 1 }, (_, j) => [al(j), [[e * 2.2 + .05, .9], [e * 2.2 + .05, 1.12], [e * 2.2 - .05, 1.12], [e * 2.2 - .05, .9]]]), t, f, 0), (x, y, z) => .5 + Math.atan2(z, Math.hypot(x, y)) / (2 * AA), 0, 7));
    for (let j = 0; j < m; j++) { const a0 = al(j + .06), a1 = al(j + .94); if (j === 7 || j === 8) continue; b.add(j % 3 ? G : ROT, flicken([f(1.3, 3, a0), f(-1.3, 3, a0), f(-1.3, 3, a1), f(1.3, 3, a1)], [c, s, Math.sin((a0 + a1) / 2) * 3], .3, R, .1, 30, .05)); }
    b.add(G, BU(5.6, 3.4, 4.6, t), c * 26, s * 26, 0, 0, 0, w - D).add(ME, B(5.9, .4, 4.9), c * 30.5, s * 30.5, 0, 0, 0, w - D).add(ROT, BU(4.6, 1.2, 3.6, t), c * 30.9, s * 30.9, 0, 0, 0, w - D).add(S.blink, new T.OctahedronGeometry(.4), c * 31.9, s * 31.9, 0); for (const e of [-1, 1]) b.add(G, BU(3, 2.6, 2.4, t), ...f(0, 1.2, e * .62), 0, 0, w - D); }
  // Linsenring vorn, dahinter die Blenden
  b.add(G, glatt(drehteil([[13.4, -24], [13.4, -20.6], [12.2, -19.4], [8.6, -19.4], [7.6, -20.4], [7.6, -23.6], [8.2, -24.4], [12.6, -24.4]], 48, t), 25)).add(ROT, drehteil([[13.4, -23.4], [13.66, -23.2], [13.66, -21.4], [13.4, -21.2]], 48, t, { zu: false })).add(S.glut, drehteil([[7.56, -21], [7.56, -23]], 48, t, { zu: false })).add(ME, drehteil([[8.2, -24.42], [7.6, -23.62], [7.44, -23.7], [8.1, -24.6]], 48, t));
  for (let i = 0; i < 12; i++) { const w = i * TAU / 12; b.add(G, BU(2.4, .4, 1.6, t), Math.cos(w) * 6.6, Math.sin(w) * 6.6, -22, 0, 0, w).add(ME, B(.5, .5, 1.7), Math.cos(w) * 5.5, Math.sin(w) * 5.5, -22, 0, 0, w).add(N, BU(.6, .4, 2.6, t), Math.cos(w + .26) * 13.5, Math.sin(w + .26) * 13.5, -22.2, 0, 0, w + .26); }
  // Bündelungsanlage: drei Zinken tragen fünf Reife, durch die der Strahl nach -z läuft; die Ladung springt von Reif zu Reif zur Mündung
  const rt = z => 12.6 - (-22 - z) * .0935, v = (d, h) => [[d, 0], [d, h * .6], [d * .5, h], [-d * .5, h], [-d, h * .6], [-d, 0]];
  for (let i = 0; i < 3; i++) { const w = D + TAU / 6 + i * TAU / 3, c = Math.cos(w), s = Math.sin(w), f = (x, y, z) => { const r = rt(z) + y; return [c * r - s * x, s * r + c * x, z]; }, dk = z => .35 + (z + 99) * .0156, hh = z => .6 + (z + 99) * .034;
    b.add(G, loft([[-99, v(dk(-99), hh(-99))], [-92, v(dk(-92), hh(-92))], [-60, v(dk(-60), hh(-60))], [-21, v(dk(-21), hh(-21))]], t, f)).add(ME, loft([[-99.6, v(.42, .68)], [-95, v(dk(-95) + .07, hh(-95) + .07)]], t, f)).add(S.licht, lauf(loft([[-94, [[.12, -.06], [.12, .12], [-.12, .12], [-.12, -.06]]], [-24, [[.12, -.06], [.12, .12], [-.12, .12], [-.12, -.06]]]], t, f), (x, y, z) => (z + 99) / 77, 0, 7));
    for (let j = 0; j < 6; j++) { const z0 = -25 - j * 11.6, z1 = z0 - 10.8, p = (z, e) => f(e * dk(z) * .48, hh(z), z); b.add(j % 2 ? G : ROT, flicken([p(z0, 1), p(z0, -1), p(z1, -1), p(z1, 1)], [c, s, 0], .24, R, .08, 30, .05)); }
    const u = D + i * TAU / 3; b.add(N, Z(.45, .45, 1, 6), ...lage([Math.cos(u) * 12.6, Math.sin(u) * 12.6, -23], [Math.cos(u) * 10.4, Math.sin(u) * 10.4, -59])).add(ME, K(.8, 8), Math.cos(u) * 12.6, Math.sin(u) * 12.6, -23.2); }
  [-33, -46, -59, -72, -85].forEach((z, i) => { const ro = rt(z) + .45, ri = ro - 2.5 + i * .12, k = (z + 99) / 77;
    b.add(G, glatt(drehteil([[ro, z - .9], [ro, z + .9], [ro - .6, z + 1.4], [ri + .5, z + 1.4], [ri, z + .9], [ri, z - .9], [ri + .5, z - 1.4], [ro - .6, z - 1.4]], 48, t), 25)).add(S.licht, lauf(drehteil([[ri - .03, z + .4], [ri - .03, z - .4]], 48, t, { zu: false }), () => k, 0, 7)).add(ME, drehteil([[ri + .5, z - 1.42], [ri, z - .92], [ri - .1, z - 1], [ri + .44, z - 1.56]], 48, t)).add(ROT, drehteil([[ro, z - .6], [ro + .16, z - .5], [ro + .16, z + .5], [ro, z + .6]], 48, t, { zu: false }));
    for (let j = 0; j < 3; j++) { const w = D + j * TAU / 3; b.add(N, BU(2.6, 1.1, 2.2, t), Math.cos(w) * (ro + .3), Math.sin(w) * (ro + .3), z, 0, 0, w - D).add(ME, B(2.8, .3, .5), Math.cos(w) * (ro + .8), Math.sin(w) * (ro + .8), z, 0, 0, w - D); } });
  b.add(G, glatt(drehteil([[5.9, -96.6], [5.9, -95.2], [5.3, -94.6], [4.2, -94.6], [3.7, -95.2], [3.7, -96.6], [4.2, -97.2], [5.3, -97.2]], 32, t), 25)).add(S.licht, lauf(drehteil([[3.67, -95.4], [3.67, -96.4]], 32, t, { zu: false }), () => .02, 0, 7));
  // Reaktor: zwölfeckige Trommel als Gegengewicht, mit Kühlrippen und glühendem Schlot
  const zw = { hart: true, zu: false }; b.add(G, drehteil([[0, 19], [9.6, 19], [9.6, 21], [12.6, 22.6], [12.6, 36], [10.4, 38.6], [10.4, 42], [7.4, 45.4], [5.6, 45.4], [5.2, 44], [0, 44]], 12, t, zw)).add(ROT, drehteil([[10.4, 39.2], [10.66, 39.4], [10.66, 41.2], [10.4, 41.4]], 12, t, zw)).add(ME, drehteil([[12.6, 22.8], [12.78, 22.9], [12.78, 23.5], [12.6, 23.6]], 12, t, zw)).add(S.stadt, drehteil([[12.64, 24.4], [12.64, 34.4]], 12, 40, zw)).add(S.licht, scheibe(5.2, 12, .3), 0, 0, 44.1).add(S.glut, drehteil([[9.66, 19.6], [9.66, 20.4]], 12, t, zw));
  for (let i = 0; i < 12; i++) { const w = (i + .5) * TAU / 12, c = Math.cos(w), s = Math.sin(w); b.add(G, BU(.6, 4.8, 12.4, t), c * 14.6, s * 14.6, 29.4, 0, 0, w - D).add(ROT, B(.74, .6, 12.6), c * 16.8, s * 16.8, 29.4, 0, 0, w - D); if (i % 3 === 0) b.add(N, Z(.12, .2, 9, 5), c * 8.6, s * 8.6, 48.4, D).add(S.blink, new T.OctahedronGeometry(.26), c * 8.6, s * 8.6, 53); }
  return b.fertig();
}
function sternfessel(S, orte, M, fern) { // Der Ring dreht sich, die drei Speichen stehen still und greifen mit Laufwerken unter seine Schienen. Der Käfig hängt allein an den Kupplungen
  const SP = [D, D + TAU / 3, D + 2 * TAU / 3], sp = speiche(S);
  M.sternfessel_dreh = [{ teile: ring(S, fern), p: [0, 0, 0], a: [0, 0, 1], w: .012 }]; M.sternfessel_kaefig = kaefig(S);
  orte.sternfessel = { kupplungen: SP.map(w => [Math.cos(w) * 31, Math.sin(w) * 31, 0, 0, 0, w - D]), strahl: [0, 0, -1], muendung: [0, 0, -100], kaefig: 27, kaefigAussen: 32.2, ring: { R: 100, hb: 19, hd: 21 }, speichen: { winkel: [90, 210, 330], r0: 36, r1: 82, r: 11 },
    buchten: { ...BUCHT, start: [], lande: [] } }; // Großhangars: Winkel der Mündungen im Rahmen des drehenden Rings (Bogenmaß); die Bucht führt längs +z in den Ring
  for (let k = 0; k < 24; k++) { const a = FOLGE[k % 6]; if (a > 3) orte.sternfessel.buchten[a === 4 ? 'start' : 'lande'].push(D + k * TAU / 24); }
  return rundum(SP.map(w => [sp, w - D]));
}
function kupplung(S) { // Kupplung: schwere Klammer zwischen Speiche (+y) und Käfig (-y), in der Mitte der glühende Kern
  const b = baukasten(), R = saat(51), t = 8, G = S.graphit, N = S.nacht, o = { hart: true, zu: false, w0: D / 4, w1: D / 4 + TAU };
  b.add(S.glut, K(2.35, 24)).add(S.messing, new T.TorusGeometry(2.62, .16, 6, 28)).add(G, rahmen(achteck(5.2, 4.6, 1.7), achteck(3.5, 3.1, 1.2), 3.4, t)).add(S.messing, rahmen(achteck(5.3, 4.7, 1.74), achteck(4.9, 4.3, 1.6), .26, t), 0, 0, 1.5).add(S.messing, rahmen(achteck(5.3, 4.7, 1.74), achteck(4.9, 4.3, 1.6), .26, t), 0, 0, -1.5);
  b.add(G, drehteil([[2.1, 3.8], [3, 3.8], [3, 5.2], [4.3, 5.4], [4.3, 6], [0, 6]], 8, t, o), 0, 0, 0, -D).add(G, drehteil([[0, -6], [2.7, -6], [2.7, -5], [3.1, -4.8], [3.1, -3.8], [2.1, -3.8]], 8, t, o), 0, 0, 0, -D).add(S.rot, drehteil([[3, 4], [3.2, 4.1], [3.2, 5], [3, 5.1]], 8, t, o), 0, 0, 0, -D).add(S.messing, drehteil([[4.3, 5.5], [4.45, 5.56], [4.45, 5.84], [4.3, 5.9]], 8, t, o), 0, 0, 0, -D);
  for (const s of [-1, 1]) { for (const d of [-1, 1]) b.add(S.rot, flicken([[s * 3.7, -2.6, d * 1.7], [s * 5, -2.6, d * 1.7], [s * 5, 2.6, d * 1.7], [s * 3.7, 2.6, d * 1.7]], [0, 0, d], .22, R, .08, 16)).add(N, Z(.3, .3, 1, 8), ...lage([s * 4.3, d * 3.9, 0], [s * 2.2, d * 5.3, 0])).add(S.messing, Z(.42, .42, .5, 8), s * 3.4, d * 4.5, 0, 0, 0, -s * d * .98);
    b.add(G, Z(1.15, 1.15, 4.4, 12), s * 5.3, 0, 0, D).add(S.messing, Z(.7, .7, 4.7, 10), s * 5.3, 0, 0, D).add(S.glut, FLECK, s * 6.47, 0, 0, 0, s * D, 0, [1.6, .2, 1]).add(G, B(.5, .5, 3), s * 3.1, 0, 0).add(G, B(.5, 1.2, .5), 0, s * 3.0, 1.3).add(G, B(.5, 1.2, .5), 0, s * 3.0, -1.3); }
  b.add(S.licht, lauf(new T.TorusGeometry(2.9, .07, 4, 36), (x, y) => (Math.atan2(y, x) / TAU + 1) % 1), 0, 0, 0, 0, D).add(S.licht, lauf(new T.TorusGeometry(2.9, .07, 4, 36), (x, y) => (Math.atan2(y, x) / TAU + 1) % 1, .5), 0, 0, 0, D);
  for (const s of [-1, 1]) { for (const d of [-1, 1]) { for (let k = 0; k < 4; k++) b.add(N, B(.16, .5, 3.2), s * (3.72 + k * .34), d * 3.05, 0); b.add(S.blink, new T.OctahedronGeometry(.16), s * 4.4, d * 3.8, 1.8).add(G, BU(1.1, .9, .5, t), s * 4.35, d * 1.6, 1.9).add(G, BU(1.1, .9, .5, t), s * 4.35, d * 1.6, -1.9).add(S.fenster, FLECK, s * 4.35, d * 1.6, 2.16, 0, 0, 0, [.5, .06, 1]).add(S.fenster, FLECK, s * 4.35, d * 1.6, -2.16, 0, Math.PI, 0, [.5, .06, 1]); }
    b.add(S.licht, lauf(B(.1, 1.6, .1), (x, y) => y / 1.6 + .5, 0, 7), s * 3.05, 4.6, 0).add(S.licht, lauf(B(.1, 1.6, .1), (x, y) => .5 - y / 1.6, 0, 7), s * 3.15, -4.4, 0).add(N, Z(.12, .12, 2.4, 6), s * 1.5, 4.6, 1.9); }
  return b.fertig();
}

// ---------- Flaggschiff ----------
function amboss(S, orte, M) { // Amboss: Kommandoschiff mit dem Querschnitt eines Ambosses: oben die breite Bahn, darunter die schmale Taille, unten der breite Fuß. Vorn läuft die Bahn in die Gabel um die schwere Lanze aus, mittschiffs dreht sich der Schwungreif, am Heck sitzt der achteckige Panzerreif um die Triebwerksbank
  const b = baukasten(), R = saat(2311), t = 34, G = S.graphit, N = S.nacht, ROT = S.rot, ME = S.messing, PI = Math.PI, OKT = (r = .45) => new T.OctahedronGeometry(r), sp = s => (x, y, z) => [s * x, y, z];
  const lb = (x, y, z, rx, rz, a, c, o) => setze(b, belag(S, R, a, c, { tt: 44, gross: 10, klein: 3.6, dick: .55, hoch: 2.4, fuge: .1, lose: .13, ...o }), x, y, z, rx, 0, rz);
  const fl = (E, aus, h, m = G, n = 1) => { for (const q of streifen(E, n)) b.add(m, flicken(q, aus, h * (.7 + R() * .6), R, .16, 44, .1)); }, fe = (E, aus, n = 1) => { for (const q of streifen(E, n)) b.add(S.stadt, flicken(q, aus, .14, R, .07, 56, .1)); };
  const bat = (x, y, z, k = 2, rz = 0, e = .35) => setze(b, batterie(S, k, e), x, y, z, 0, 0, rz), mast = (x, y, z, h, licht, d = 1) => { b.add(N, Z(.1, .26, h, 4), x, y + d * h / 2, z, d < 0 ? PI : 0); if (h > 5) b.add(N, B(2.2, .12, .12), x, y + d * h * .6, z).add(N, B(.12, .12, 1.6), x, y + d * h * .8, z); if (licht) b.add(licht, OKT(), x, y + d * (h + .3), z); };
  const band = (x, y, z0, z1, a, h) => { for (let z = z0; z < z1 - 1; z += 46) { const l = Math.min(46, z1 - z); b.add(S.licht, lauf(B(a, h, l), (u, v, w) => w / l + .5, z * .013), x, y, z + l / 2); } }; // Lauflicht längs z in Stücken
  // Bahn mit den beiden Zinken
  const OB = w => [[w, 15.5], [w, 21], [w - 3, 24], [3 - w, 24], [-w, 21], [-w, 15.5], [2 - w, 14], [w - 2, 14]]; b.add(G, loft([[-56, OB(34)], [-30, OB(38)], [62, OB(38)], [112, OB(31)]], t));
  const Z0 = achteck(2.2, 1.6, .7).map(([x, y]) => [x + 24, y + 17.4]), Z1 = achteck(6, 3.9, 1.8).map(([x, y]) => [x + 25.4, y + 18.6]), Z2 = achteck(9, 5, 2.4).map(([x, y]) => [x + 26, y + 19]), zq = z => z < -122 ? mische(Z0, Z1, (z + 150) / 28) : mische(Z1, Z2, (z + 122) / 66);
  for (const s of [-1, 1]) { const f = sp(s), P = (z, i) => { const q = zq(z)[i]; return [s * q[0], q[1], z]; };
    b.add(G, loft([[-150, Z0], [-122, Z1], [-56, Z2], [-48, Z2]], t, f)).add(ME, loft([[-151, weite(Z0, .25)], [-143, weite(zq(-143), .25)]], t, f)).add(S.blitz, OKT(.55), s * 24, 19.4, -151);
    fl([P(-122, 2), P(-122, 3), P(-142, 3), P(-142, 2)], [0, 1, 0], .4, ROT, 2); fl([P(-122, 1), P(-122, 2), P(-142, 2), P(-142, 1)], [s, 1, 0], .3, G, 2); fl([P(-122, 0), P(-122, 1), P(-142, 1), P(-142, 0)], [s, 0, 0], .3, G, 2);
    lb(s * 25.7, 23.3, -89, -.0227, 0, 8, 61, { gross: 7 }); fe([P(-120, 0), P(-120, 1), P(-58, 1), P(-58, 0)], [s, 0, 0], 6); fl([P(-120, 1), P(-120, 2), P(-58, 2), P(-58, 1)], [s, 1, 0], .4, ROT, 6); fl([P(-120, 7), P(-120, 0), P(-58, 0), P(-58, 7)], [s, -1, 0], .3, G, 6); fl([P(-120, 6), P(-120, 7), P(-58, 7), P(-58, 6)], [0, -1, 0], .3, G, 5); fl([P(-120, 3), P(-120, 4), P(-58, 4), P(-58, 3)], [-s, 1, 0], .3, G, 6);
    for (let z = -116; z < -58; z += 7) { const q = zq(z); b.add(G, BU(1, q[4][1] - q[5][1] + .8, 1.5, t), s * (q[4][0] - .3), (q[4][1] + q[5][1]) / 2, z); } { const m = z => { const q = zq(z); return [s * (q[4][0] - .06), (q[4][1] + q[5][1]) / 2, z]; }; b.add(S.licht, lauf(B(.2, 1, .5), (x, y) => y + .5), ...lage(m(-120), m(-58))); }
    for (const z of [-100, -72]) { const Q = zq(z).map(([x, y]) => [s * x, y]); if (s < 0) Q.reverse(); b.add(ROT, reif(Q, [[-.1, -2.2], [1, -1.8], [1, 1.8], [-.1, 2.2]], t, false), 0, 0, z).add(ME, reif(Q, [[1, -1.9], [1.2, -1.84], [1.2, -1.5], [1, -1.44]], t, false), 0, 0, z).add(ME, reif(Q, [[1, 1.44], [1.2, 1.5], [1.2, 1.84], [1, 1.9]], t, false), 0, 0, z); }
    for (const z of [-112, -86, -62]) bat(s * 25.7, zq(z)[2][1] + .2, z, 1.5);
    // Taille: Fensterbänder, Graben mit Lauflicht, Batteriereihe, drei Hangars
    fl([[s * .7, 2, -100], [s * .7, 14.5, -100], [s * 15, 14.5, -74], [s * 15, 2, -74]], [s, 0, -1], .5, ROT, 3); fl([[s * .7, -16.5, -100], [s * .7, 1.6, -100], [s * 15, 1.6, -74], [s * 15, -16.5, -74]], [s, 0, -1], .5, G, 3);
    fe([[s * 15, 8.6, -72], [s * 15, 13, -72], [s * 15, 13, 116], [s * 15, 8.6, 116]], [s, 0, 0], 14); fe([[s * 15, -15.2, -72], [s * 15, -10.6, -72], [s * 15, -10.6, 116], [s * 15, -15.2, 116]], [s, 0, 0], 14);
    b.add(G, BU(1, .9, 188, t), s * 15.4, 7.6, 22).add(G, BU(1, .9, 188, t), s * 15.4, 4.9, 22).add(N, B(.3, 1.8, 187), s * 15.1, 6.25, 22); band(s * 15.32, 6.25, -71, 115, .12, .3);
    fl([[s * 15, -.6, -72], [s * 15, 3.8, -72], [s * 15, 3.8, 116], [s * 15, -.6, 116]], [s, 0, 0], .4, ROT, 15); for (let z = -64; z < 112; z += 12.5) if (Math.abs(z - 40) > 8) bat(s * 15.3, 1.6, z, 1.7, -s * D);
    for (const z of [-40, 20, 84]) setze(b, hangar(S, R, 7, 24, 3, 56), s * 15, -5.6, z, 0, 0, -s * D); for (const [z0, z1] of [[-72, -53], [-27, 7], [33, 71], [97, 116]]) lb(s * 15, -5.6, (z0 + z1) / 2, 0, -s * D, 7.4, z1 - z0, { gross: 6 });
    // Fuß: Flanken, Stadt in der Schlucht zwischen Fuß und Bahn
    fe([[s * 30, -24.4, -18], [s * 30, -19.6, -18], [s * 30, -19.6, 90], [s * 30, -24.4, 90]], [s, 0, 0], 10); fl([[s * 30, -19, -19], [s * 27, -16, -19], [s * 27, -16, 91], [s * 30, -19, 91]], [s, 1, 0], .5, ROT, 10); fl([[s * 30, -25, -19], [s * 26, -29, -19], [s * 26, -29, 91], [s * 30, -25, 91]], [s, -1, 0], .4, G, 9);
    fe([[s * 25.2, -24.4, -60], [s * 25.2, -19.6, -60], [s * 30, -19.6, -21], [s * 30, -24.4, -21]], [s, 0, -.2], 4); fl([[s * 25, -19, -61], [s * 22, -16, -61], [s * 27, -16, -21], [s * 30, -19, -21]], [s, 1, 0], .5, ROT, 4);
    lb(s * 21, -16, 36, 0, 0, 11.4, 110, { gross: 8, lose: .2 }); for (const z of [-6, 22, 58, 80]) setze(b, stadtfeld(S, R, 10.5, 25, { zahl: 13, hoch: 7.5, dicke: 3.2, tt: 56, lang: 5 }), s * 21.3, -16, z);
    for (const z of [-30, 14, 84]) setze(b, stadtfeld(S, R, 17, 38, { zahl: 13, hoch: 6, dicke: 3.4, tt: 56, mast: .2 }), s * 25.5, 14, z, 0, 0, PI); lb(s * 18, -29, 36, 0, PI, 15.4, 110, { gross: 9 }); for (const z of [-12, 16, 62, 88]) bat(s * 21, -29.3, z, 1.8, PI);
    // Panzerdecks beiderseits des Mittelgrabens
    const DQ = [[30, 24], [28.5, 27], [5, 27], [4, 24]], DF = [[30, 24], [29.6, 24.5], [4.4, 24.5], [4, 24]]; b.add(G, loft([[-50, DF], [-44, DQ], [56, DQ], [62, DF]], t, f)); lb(s * 16.75, 27, 6, 0, 0, 23, 99);
    fe([[s * 4.15, 24.3, -43], [s * 4.9, 26.8, -43], [s * 4.9, 26.8, 55], [s * 4.15, 24.3, 55]], [-s, .3, 0], 8); fl([[s * 30, 24, -44], [s * 28.5, 27, -44], [s * 28.5, 27, 56], [s * 30, 24, 56]], [s, .5, 0], .3, ROT, 9);
    fe([[s * 38, 16, -29], [s * 38, 20.6, -29], [s * 38, 20.6, 61], [s * 38, 16, 61]], [s, 0, 0], 9); fe([[s * 34, 16, -55], [s * 34, 20.6, -55], [s * 38, 20.6, -31], [s * 38, 16, -31]], [s, 0, -.2], 3); fe([[s * 38, 16, 63], [s * 38, 20.6, 63], [s * 31, 20.6, 111], [s * 31, 16, 111]], [s, 0, .2], 5);
    fl([[s * 38, 21, -29], [s * 35, 24, -29], [s * 35, 24, 61], [s * 38, 21, 61]], [s, 1, 0], .4, G, 9); for (let z = -40; z < 60; z += 18) bat(s * 32.6, 24.1, z, 1.5);
    for (const z of [-34, -12, 10, 51]) bat(s * 24, 27.2, z, 2.6); for (const z of [-38, -20, -2, 14]) bat(s * 8.6, 27.2, z, 1.7);
    for (const [z0, z1, h, n] of [[-28, -18, 3, 0], [-8, 4, 4.4, 1], [18, 29, 6, 2]]) { const w = 4.4, xm = s * 16, q = [[w, 0], [w, h - .8], [w - .8, h], [.8 - w, h], [-w, h - .8], [-w, 0]];
      b.add(S.stadt, loft([[z0, q], [z1, q]], 56, (x, y, z) => [xm + x, 27 + y, z])); setze(b, belag(S, R, w * 2 - 1.8, z1 - z0 - .4, { tt: 44, gross: 4, klein: 2, dick: .4, hoch: 1.6 }), xm, 27 + h, (z0 + z1) / 2); b.add(ME, B(w * 2 + .2, .2, .2), xm, 27 + h - .8, z0 - .08).add(ROT, B(w * 2 + .3, .9, .16), xm, 27 + h * .36, z0 - .06);
      if (n) { bat(xm, 27.3 + h, z0 + 3, 1.3); mast(xm - s * 3, 27.3 + h, z1 - 1.4, 3 + n * 2.5, n > 1 ? S.blitz : S.blink); } }
    setze(b, stadtfeld(S, R, 10, 12, { zahl: 11, hoch: 6, dicke: 3, tt: 56 }), s * 17, 27, 40); lb(s * 15, 24, 87, 0, 0, 23, 47, { gross: 8 }); setze(b, stadtfeld(S, R, 13, 20, { zahl: 15, hoch: 8.5, dicke: 3.4, tt: 56, mast: .7, lang: 9 }), s * 11.5, 24, 98); bat(s * 28, 24.1, 68, 1.8); bat(s * 26, 24.1, 100, 1.8);
  }
  { // Lanze: Lauf, vier Schienen, sechs Spanten mit Streben zu den Zinken, dazwischen die Spulen; die Ladung läuft zur Mündung
    b.add(N, glatt(Z(4, 4, 98, 16), 40), 0, 19, -98, D).add(S.glut, K(5, 20), 0, 19, -58).add(ME, new T.TorusGeometry(5.3, .45, 6, 24), 0, 19, -60.6).add(G, rahmen(vieleck(8, 11.5, D / 4), vieleck(8, 5.4, D / 4), 3, t), 0, 19, -56.5);
    for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(G, BU(1.5, 1.5, 92, t), x * 5, 19 + y * 5, -101, 0, 0, D / 2);
    for (let i = 0; i < 6; i++) { const z = -66 - i * 14, xi = zq(z)[4][0]; b.add(G, rahmen(vieleck(8, 9.6, D / 4), vieleck(8, 4.3, D / 4), 2.2, t), 0, 19, z).add(ME, rahmen(vieleck(8, 9.9, D / 4), vieleck(8, 9, D / 4), .7, t), 0, 19, z);
      for (const s of [-1, 1]) b.add(G, BU(xi - 8.4, 1.8, 2.6, t), s * (xi + 8.4) / 2, 19, z).add(ROT, B(xi - 12, 2, 1.5), s * (xi + 8.4) / 2, 19, z);
      for (let k = 0; k < 5; k++) { const zz = z - 3.2 - k * 2; if (zz < -143) break; b.add(S.licht, lauf(drehteil([[6.2, 0], [5.7, .5], [5.2, 0], [5.7, -.5]], 16, t), () => (zz + 146) / 92, 0, 7), 0, 19, zz); } }
    b.add(ME, glatt(drehteil([[4.2, -150.4], [5.4, -149.4], [5.4, -145.4], [4.2, -144.6]], 16, t, { zu: false }), 40), 0, 19, 0).add(S.licht, scheibe(3.7, 16, .2), 0, 19, -147.3, 0, PI);
  }
  { // Taille und Fuß
    const TA = [[15, -18], [15, 15], [-15, 15], [-15, -18]], TS = [[.7, -17], [.7, 15], [-.7, 15], [-.7, -17]], FU = w => [[w, -25], [w, -19], [w - 3, -16], [3 - w, -16], [-w, -19], [-w, -25], [4 - w, -29], [w - 4, -29]], F0 = [[5, -24], [5, -21], [4, -20], [-4, -20], [-5, -21], [-5, -24], [-3, -26], [3, -26]];
    b.add(G, loft([[-100, TS], [-74, TA], [118, TA]], t)).add(ME, B(2, 32.4, 1.6), 0, -1, -100.3).add(G, loft([[-94, F0], [-62, FU(25)], [-20, FU(30)], [92, FU(30)], [118, FU(23)]], t)).add(ME, loft([[-95.5, weite(F0, .3)], [-88, weite(mische(F0, FU(25), 6 / 32), .3)]], t));
    setze(b, hangar(S, R, 18, 40, 3, 56), 0, -29, 25, 0, 0, PI); for (const x of [-6.4, 0, 6.4]) b.add(x ? S.bern : S.fenster, B(.3, .1, 35), x, -29.14, 25); for (let i = 0; i < 6; i++) for (const x of [-3.4, 3.4]) { const z = 9 + i * 6.4; b.add(G, BU(2.4, .7, 3.6, t), x, -29.8, z).add(ROT, B(1.1, .2, 1.5), x, -30.2, z + .4).add(N, new T.TorusGeometry(1.3, .12, 4, 10), x, -29.8, z + .8); } lb(0, -29, -8.5, 0, PI, 19, 22); lb(0, -29, 69, 0, PI, 19, 46); for (let i = 0; i < 9; i++) mast((R() - .5) * 30, -29, 96 + R() * 16, 3 + R() * 9, i % 3 ? null : S.blink, -1);
    b.add(N, B(7.6, .2, 104), 0, 24.1, 4); band(0, 24.26, -47, 57, .5, .1); for (const z of [-40, -20, 0, 20, 52]) b.add(G, BU(9.4, 1, 3, t), 0, 26.5, z).add(ROT, B(4, 1.1, 3.2), 0, 26.5, z);
  }
  { // Kommandobogen: flacher Achteckbogen quer über der Bahn, das Kommandoband liegt auf dem Scheitel
    const AQ = [[24, 18], [24, 31], [15, 39], [-15, 39], [-24, 31], [-24, 18]], va = versatz(AQ, -.9), vi = versatz(AQ, -3.1), w = Math.atan2(2.5, 4.4), pr = [[75, 38.6], [86.5, 38.6], [85, 43], [77.5, 43]], kl = [[76.2, 38.6], [85.6, 38.6], [84.6, 41.4], [78, 41.4]];
    b.add(G, reif(AQ, [[0, -2.5], [0, 2.5], [-.8, 3.3], [-3.2, 3.3], [-4, 2.5], [-4, -2.5], [-3.2, -3.3], [-.8, -3.3]], t), 0, 0, 80).add(ROT, reif(AQ, [[0, -1.6], [.3, -1.4], [.3, 1.4], [0, 1.6]], t, false), 0, 0, 80).add(S.glut, reif(AQ, [[-4.05, .3], [-4.05, -.3]], t, false), 0, 0, 80);
    for (let i = 0; i < 5; i++) for (const [z, d] of [[76.7, -1], [83.3, 1]]) fe([[...va[i], z], [...vi[i], z], [...vi[i + 1], z], [...va[i + 1], z]], [0, 0, d], i === 2 ? 2 : 1);
    b.add(G, loft([[-14, kl], [-12.5, pr], [12.5, pr], [14, kl]], t, (z, y, x) => [x, y, z])).add(S.fenster, FLECK, 0, 40.83, 76.2, w - PI, 0, 0, [23.6, .55, 1]).add(ME, B(25.2, .24, .3), 0, 43.06, 77.5).add(ROT, platte(23, 6.4, .34, .16, 44, R), 0, 43, 81.3);
    for (let x = -11.5; x <= 11.51; x += 1.15) b.add(N, B(.16, 1, .2), x, 40.8, 76.24, w); for (const x of [-10, 10]) { mast(x, 43, 84, 10, S.blitz); mast(x * .55, 43, 85, 6, S.blink); } b.add(S.blitz, OKT(.5), 24.6, 31, 80).add(S.blitz, OKT(.5), -24.6, 31, 80);
  }
  const y0 = -2.5, DU = [[-19, 0, 8.6], [0, 0, 8.6], [19, 0, 8.6], [-9.5, 15, 4.6], [9.5, 15, 4.6], [-9.5, -15, 4.6], [9.5, -15, 4.6], [-23.5, 15.5, 2.6], [23.5, 15.5, 2.6], [-23.5, -15.5, 2.6], [23.5, -15.5, 2.6]];
  { // Heck: Triebwerksblock im achteckigen Panzerreif, elf Düsen
    const hoch = Q => Q.map(([x, y]) => [x, y + y0]), ST = hoch(achteck(31, 26.5, 9)), HQ = hoch(achteck(46, 38, 15)), zz = pr => pr.map(([u, z]) => [u, z + 125]), va = versatz(HQ, -1.9), vi = versatz(HQ, -5.3);
    b.add(G, loft([[104, hoch(achteck(22, 20, 6))], [110, ST], [142, ST], [145, hoch(achteck(28.5, 24, 8))]], t)); for (const k of seiten(ST)) lb(k.x, k.y, 138.6, 0, k.w - D, k.l - 1, 6.4, { gross: 7 });
    b.add(G, reif(HQ, zz([[0, -8.2], [0, -1.4], [-1.4, -1.4], [-1.4, 1.4], [0, 1.4], [0, 8.2], [-1.8, 10], [-5.4, 10], [-7, 8.4], [-7, -8.4], [-5.4, -10], [-1.8, -10]]), t)).add(N, reif(HQ, zz([[-1.3, -1.42], [-1.3, 1.42]]), t, false)).add(S.glut, reif(HQ, zz([[-1.2, -.2], [-1.2, .2]]), t, false)).add(ROT, reif(HQ, zz([[0, -7.2], [.5, -6.9], [.5, -2.7], [0, -2.4]]), t, false));
    for (const z of [-1.7, 1.7]) b.add(ME, reif(HQ, zz([[0, z - .3], [.26, z - .2], [.26, z + .2], [0, z + .3]]), t, false));
    seiten(HQ).forEach((k, i) => { const j = (i + 1) % 8, c = Math.cos(k.w), s = Math.sin(k.w), n = Math.max(1, Math.round(k.l / 13)); if (i === 2) setze(b, stadtfeld(S, R, k.l - 4, 6, { zahl: 18, hoch: 6.5, dicke: 3, tt: 56, lang: 7 }), k.x, k.y, 129.9); else lb(k.x, k.y, 129.9, 0, k.w - D, k.l - 1.2, 6.2, { gross: 7 });
      for (let q = 0; q < n; q++) { const v = ((q + .5) / n - .5) * k.l * .8; bat(k.x + s * v + c * .5, k.y - c * v + s * .5, 120.6, 1.7, k.w - D); }
      for (const [z, d] of [[115, -1], [135, 1]]) fe([[...va[i], z], [...vi[i], z], [...vi[j], z], [...va[j], z]], [0, 0, d], Math.max(1, Math.round(k.l / 15))); b.add(i % 2 ? S.blink : S.blitz, OKT(.5), HQ[i][0] * 1.012, y0 + (HQ[i][1] - y0) * 1.012, 115); });
    for (const s of [-1, 1]) { b.add(G, BU(9, 9, 11, t), s * 35, y0, 125).add(ROT, B(4, 9.4, 7), s * 35, y0, 125); for (const x of [-13, 13]) b.add(G, BU(11, 6, 11, t), x, y0 + s * 29, 125).add(ROT, B(7, 6.3, 5), x, y0 + s * 29, 125); }
    for (const [x, yy, r] of DU) { const y = yy + y0, n = r > 6 ? 32 : r > 3 ? 24 : 16;
      b.add(N, glatt(drehteil([[r * .7, 142], [r * .8, 144.4], [r, 149.2], [r * .98, 150], [r * .9, 150], [r * .84, 146.6], [r * .58, 143]], n, t), 40), x, y, 0).add(ME, drehteil([[r, 148.4], [r * 1.05, 148.6], [r * 1.05, 149.3], [r, 149.5]], n, t, { zu: false }), x, y, 0).add(S.licht, scheibe(r * .86, n, x * .03 + yy * .05 + .5), x, y, 146.4).add(S.glut, drehteil([[r * .9, 149.9], [r * .845, 146.8]], n, t, { zu: false }), x, y, 0);
      if (r > 3) for (let i = 0; i < 12; i++) { const w = i * TAU / 12 + .26; b.add(G, B(r * .14, .4, 5.5), x + Math.cos(w) * r * .9, y + Math.sin(w) * r * .9, 145.6, 0, 0, w); } }
  }
  { // Schwungreif: das Lager steht fest an sechs Stützen, der Reif mit sechzehn Feldern dreht sich darum
    b.add(G, glatt(drehteil([[47.4, 35], [47.4, 45], [46.6, 46], [44.6, 46], [44, 45], [44, 35], [44.6, 34], [46.6, 34]], 64, t), 25)).add(S.glut, drehteil([[47.44, 39.5], [47.44, 40.5]], 64, t, { zu: false })); for (const z of [34.6, 45.4]) b.add(ME, drehteil([[47.4, z - .3], [47.56, z - .24], [47.56, z + .24], [47.4, z + .3]], 64, t, { zu: false }));
    for (const s of [-1, 1]) { b.add(G, BU(30, 6, 10, t), s * 29.6, 0, 40).add(ROT, B(12, 6.3, 6.4), s * 30, 0, 40).add(G, BU(5, 17, 10, t), s * 12, 35, 40).add(G, BU(5, 15, 10, t), s * 12, -36, 40).add(ME, B(5.3, .5, 10.3), s * 12, 38, 40).add(ME, B(5.3, .5, 10.3), s * 12, -38, 40); for (const y of [-3.5, 3.5]) b.add(N, Z(.8, .8, 28, 6), s * 29.6, y, 40, 0, 0, D); band(s * 29.6, 3.06, 35.4, 44.6, 24, .08); }
    const r = baukasten(); r.add(G, glatt(drehteil([[59, 32], [59, 48], [57, 50], [49.5, 50], [48, 48.5], [48, 31.5], [49.5, 30], [57, 30]], 64, t), 25)); for (const e of [-1, 1]) r.add(S.licht, lauf(new T.RingGeometry(52.9, 53.5, 64), (x, y) => (Math.atan2(y, x) / TAU + 1) % 1), 0, 0, 40 + e * 10.06, 0, e < 0 ? PI : 0);
    const feld = art => { const m = baukasten(), Q = saat(2400 + art), fm = (E, aus, st, h = .14, tt = 56) => m.add(st, flicken(E, aus, h, Q, .07, tt, .1)); m.add(G, BU(20.2, 1.7, 15.6, t), 0, 58.6, 40).add(S.licht, lauf(B(.3, .12, 14.6), (x, y, z) => z / 14.6 + .5, art * .25), 11.52, 57.9, 40, 0, 0, -.196);
      if (art === 0) { setze(m, belag(S, Q, 19.6, 15, { tt: 44, gross: 5, klein: 2.2, dick: .45, hoch: 1.8 }), 0, 59.45, 40); for (const [x, z] of [[-5, 37.5], [5, 37.5], [0, 44.5]]) setze(m, batterie(S, 1.8), x, 59.6, z); }
      else if (art === 1) setze(m, stadtfeld(S, Q, 19.2, 14.6, { zahl: 18, hoch: 6, dicke: 3.2, tt: 56 }), 0, 59.45, 40);
      else if (art === 2) { setze(m, hangar(S, Q, 15, 12, 2.6, 56), 0, 59.45, 40); for (const x of [-8.8, 8.8]) m.add(G, BU(1.6, 1.4, 14, t), x, 60.1, 40).add(S.blink, OKT(.3), x, 61.1, 34); }
      else { m.add(G, BU(15, 3.8, 13, t), 0, 61.3, 40).add(ROT, B(11, 4, 9), 0, 61.4, 40).add(ME, B(15.3, .3, 13.3), 0, 62.9, 40); for (const x of [-6.6, 6.6]) m.add(S.glut, B(.5, 1.6, 13.1), x, 61.2, 40); setze(m, belag(S, Q, 14, 12, { tt: 44, gross: 4, klein: 2, dick: .4, hoch: 1.4 }), 0, 63.2, 40); }
      for (const d of [-1, 1]) { const z = 40 + d * 10.02; if ((art + (d > 0)) % 2) fm([[-9.5, 50.2, z], [9.5, 50.2, z], [10.6, 56.5, z], [-10.6, 56.5, z]], [0, 0, d], S.stadt); else { fm([[-9.5, 50.2, z], [9.5, 50.2, z], [10, 53.2, z], [-10, 53.2, z]], [0, 0, d], G, .3, 44); fm([[-10, 53.5, z], [10, 53.5, z], [10.6, 56.5, z], [-10.6, 56.5, z]], [0, 0, d], ROT, .36, 44); } }
      return m.fertig(); }, felder = [0, 1, 2, 3].map(feld);
    M.amboss_dreh = [{ teile: rundum([...Array.from({ length: 16 }, (_, i) => [felder[i % 4], i * TAU / 16]), [r.fertig(), 0]]), p: [0, 0, 40], a: [0, 0, 1], w: .035 }];
  }
  orte.amboss = { boxen: [[-26, 19, -103, 9.6, 5.6, 47.5], [26, 19, -103, 9.6, 5.6, 47.5], [0, 19, -100, 10.2, 10.2, 51], [0, 21, 28, 38.5, 7.6, 84], [0, -1, 9, 18.2, 16, 109], [0, -22.5, 13, 30.5, 7, 106], [0, 33.5, 80, 25, 10, 4.2], [0, y0, 125, 46.6, 38.6, 10.2], [0, y0, 128, 31.5, 27, 22],
    [55, 0, 40, 9, 21, 10.5], [-55, 0, 40, 9, 21, 10.5], [0, 55, 40, 21, 9, 10.5], [0, -55, 40, 21, 9, 10.5], [39, 39, 40, 9, 9, 10.5], [-39, 39, 40, 9, 9, 10.5], [39, -39, 40, 9, 9, 10.5], [-39, -39, 40, 9, 9, 10.5]], duesen: DU.map(([x, y]) => [x, y + y0, 150]), hangar: [0, -32, 25] };
  return b.fertig();
}

// M: Typ -> [[Geometrie, Werkstoff], ...]. 'sternfessel_dreh' und 'amboss_dreh' sind drehende Teile ({ teile, p, a, w }), 'sternfessel_kaefig' ist der Käfig samt Bündelungsanlage und Reaktor als eigenes Modell.
// orte: Anbaupunkte und Trefferkörper im Maß der Modelle (brecher, amboss, sternfessel)
export function baueEisern(env) {
  const S = stoffe(env), M = {}, orte = {}, fern = orte.eisernFern = { reifjaeger: reifjaegerFern(S), hammer: hammerFern(S) }; // Fernmodelle stehen nicht in M: Sie sind keine eigene Schiffsart
  M.reifjaeger = reifjaeger(S); M.hammer = hammer(S); M.brecher = brecher(S, orte); M.eisern_turm = turm(S); M.eisern_generator = generator(S); M.sternfessel = sternfessel(S, orte, M, fern); M.kupplung = kupplung(S); M.amboss = amboss(S, orte, M);
  return { M, orte };
}
