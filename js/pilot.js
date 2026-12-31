// Der Pilot im Cockpit: Handschuhe und Unterarme an Steuerhorn und Schubhebeln, Oberkörper mit Gurten, Beine bis zu den Pedalen.
// Alles hier gebaut (eigener Entwurf, keine fremden Vorlagen). Die Kamera sitzt im Kopf, darum gibt es keinen Helm.
import * as T from '../lib/three-r187.js';
import { saat } from './welt.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), OBEN = V(0, 1, 0), EINS = V(1, 1, 1), M = 1.42; // das Cockpit ist rund 1,4-mal größer gebaut als ein Mensch, der Pilot wächst mit
// Farben (linear): Anzug, Handschuh, Griffflächen, Metall, Gurt, Stiefel
const BLAU = [.030, .041, .072], HELL = [.330, .325, .300], DUNKEL = [.016, .016, .018], METALL = [.33, .36, .40], GURT = [.012, .012, .013], NAHT = [.42, .40, .34], ORANGE = [.75, .19, .03], STIEFEL = [.011, .011, .012];

// ---------- Bausteine: Teile sammeln und zu einem Netz zusammenfügen ----------
const lage = (p, q = new T.Quaternion(), s = EINS) => new T.Matrix4().compose(p, q, s), nach = (a, b) => new T.Quaternion().setFromUnitVectors(OBEN, b.clone().sub(a).normalize());
const glied = (L, a, b, r, f, rauh = .86, n = 7) => L.push([new T.CapsuleGeometry(r, a.distanceTo(b), 2, n), lage(a.clone().add(b).multiplyScalar(.5), nach(a, b)), f, rauh]);
const kegel = (L, a, b, ra, rb, f, rauh = .9, n = 16, falten = 0) => { const l = a.distanceTo(b), pr = []; for (let i = 0; i <= 20; i++) { const k = i / 20, e = Math.max(0, 1 - Math.min(k, 1 - k) * 3.4); pr.push(new T.Vector2((ra + (rb - ra) * k) * (1 + falten * (Math.sin(k * 54) * .5 + Math.sin(k * 23 + 1) * .5) * (.25 + .75 * e)), k * l)); } L.push([new T.LatheGeometry(pr, n), lage(a.clone(), nach(a, b)), f, rauh]); L.push([new T.SphereGeometry(ra, n, 6), lage(a), f, rauh]); L.push([new T.SphereGeometry(rb, n, 6), lage(b), f, rauh]); };
const kugel = (L, p, r, f, rauh = .86, s = EINS, q) => L.push([new T.SphereGeometry(r, 10, 7), lage(p, q, s), f, rauh]);
const dreh = (L, punkte, f, rauh = .9, metall = 0, n = 18, m = new T.Matrix4()) => L.push([new T.LatheGeometry(punkte.map(([r, y]) => new T.Vector2(r, y)), n), m, f, rauh, metall]);
function fuege(L, spiegeln) {
  let n = 0, ni = 0; for (const [q] of L) { n += q.attributes.position.count; ni += q.index.count; } const P = new Float32Array(n * 3), O = new Float32Array(n * 3), F = new Float32Array(n * 3), R = new Float32Array(n * 2), W = new Float32Array(n * 2), I = new (n > 65535 ? Uint32Array : Uint16Array)(ni), v = V(), nm = new T.Matrix3(), sx = spiegeln ? -1 : 1; let o = 0, oi = 0;
  for (const [q, m, f, rauh = .86, metall = 0] of L) { const p = q.attributes.position, w = q.attributes.normal, ix = q.index.array; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { const k = o + i; v.fromBufferAttribute(p, i).applyMatrix4(m); P[k * 3] = v.x * sx; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z; W[k * 2] = (v.x + v.z * .8) * 14; W[k * 2 + 1] = (v.y + v.z * .45) * 14; v.fromBufferAttribute(w, i).applyMatrix3(nm).normalize(); O[k * 3] = v.x * sx; O[k * 3 + 1] = v.y; O[k * 3 + 2] = v.z; F.set(f, k * 3); R[k * 2] = rauh; R[k * 2 + 1] = metall; }
    for (let i = 0; i < ix.length; i += 3) { I[oi + i] = o + ix[i]; I[oi + i + 1] = o + ix[i + (spiegeln ? 2 : 1)]; I[oi + i + 2] = o + ix[i + (spiegeln ? 1 : 2)]; } o += p.count; oi += ix.length; q.dispose(); }
  const g = new T.BufferGeometry(), a = (k, w, j) => g.setAttribute(k, new T.BufferAttribute(w, j)); a('position', P, 3); a('normal', O, 3); a('color', F, 3); a('aR', R, 2); a('uv', W, 2); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
// Band, das einer Reihe von Punkten folgt (Gurte): Punkte und ihre Flächennormalen
const band = (L, pt, no, breite, f, dick = .007) => { const n = pt.length, P = [], O = [], I = [], t = V(), s = V(); for (let i = 0; i < n; i++) { t.copy(pt[Math.min(n - 1, i + 1)]).sub(pt[Math.max(0, i - 1)]).normalize(); s.crossVectors(t, no[i]).normalize().multiplyScalar(breite / 2); for (const k of [-1, 1]) { P.push(pt[i].x + s.x * k + no[i].x * dick, pt[i].y + s.y * k + no[i].y * dick, pt[i].z + s.z * k + no[i].z * dick); O.push(no[i].x, no[i].y, no[i].z); } if (i) { const e = i * 2; I.push(e - 2, e - 1, e, e - 1, e + 1, e, e - 2, e, e - 1, e - 1, e, e + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(O, 3)); g.setIndex(I); L.push([g, new T.Matrix4(), f, .8]); };

// ---------- Rechte Hand, die einen Griff umfasst ----------
// Der Griff steht entlang Y und hat die Halbachsen ax (zur Handfläche, +X) und az. Die Handwurzel zeigt nach +Z (zum Piloten), die Finger laufen über -Z herum, der Daumen über +Z.
function hand(ax, az) {
  const L = [], rf = .0105 * M, ab = .0218 * M, pk = (w, y, mehr = 0) => V(Math.cos(w) * (ax + rf * .92 + mehr), y, -Math.sin(w) * (az + rf * .92 + mehr)), um = (ax + az) / 2 + rf;
  for (let i = 0; i < 4; i++) { const y = (1.5 - i) * ab, r = rf * [1, 1.05, .98, .86][i], lang = [.96, 1.05, .98, .80][i], w = [.50]; for (const l of [.042, .027, .023]) w.push(w[w.length - 1] + l * M * lang / um); const p = w.map((a, j) => pk(a, y + (j === 3 ? -.002 : 0), j === 0 ? .004 * M : 0));
    glied(L, V(ax + .0125 * M, y * .52, .050 * M), p[0], r * 1.16, HELL); glied(L, p[0], p[1], r, HELL); glied(L, p[1], p[2], r * .95, HELL); glied(L, p[2], p[3], r * .90, DUNKEL, .7); kugel(L, p[0], r * 1.22, HELL); kugel(L, p[1], r * 1.08, HELL); }
  // Handrücken und Ballen
  kugel(L, V(ax + .0105 * M, 0, .013 * M), 1, HELL, .86, V(.0125 * M, .044 * M, .042 * M)); kugel(L, V(ax + .003 * M, -.010 * M, .040 * M), 1, DUNKEL, .7, V(.013 * M, .034 * M, .022 * M)); kugel(L, V(ax + .013 * M, -.004 * M, .054 * M), 1, HELL, .86, V(.021 * M, .030 * M, .022 * M));
  // Daumen: liegt vorn am Griff und zeigt schräg nach oben
  const d = [V(ax * .55 + .012 * M, .008 * M, az + .020 * M), V(-ax * .10, .030 * M, az + .017 * M), V(-ax * .62, .046 * M, az * .78 + .012 * M)]; glied(L, V(ax + .008 * M, -.006 * M, az * .55 + .020 * M), d[0], .0135 * M, HELL); glied(L, d[0], d[1], .0125 * M, HELL); glied(L, d[1], d[2], .0115 * M, DUNKEL, .7); kugel(L, d[0], .0150 * M, HELL);
  return { L, wurzel: V(ax + .013 * M, -.004 * M, .060 * M) };
}
// Unterarm entlang +Y: Stulpe des Handschuhs, Metallring des Anzugs, Ärmel mit Falten. Beginnt am Handgelenk.
function unterarm(l, uhr) {
  const L = [], m = M; dreh(L, [[.026, -.010], [.030, .004], [.0335, .030], [.036, .058], [.0375, .066]].map(([r, y]) => [r * m, y * m]), HELL, .86); dreh(L, [[.0375, .064], [.041, .066], [.042, .070], [.042, .080], [.041, .084], [.038, .086]].map(([r, y]) => [r * m, y * m]), METALL, .34, .9, 24); dreh(L, [[.039, .074], [.0395, .078]].map(([r, y]) => [r * m * 1.085, y * m]), ORANGE, .5, 0, 24);
  const a = [[.036, .084], [.0385, .092]], n = 16; for (let i = 0; i <= n; i++) { const k = i / n, y = .095 * m + (l - .095 * m) * k; a.push([(.0375 + k * .0135 + .0022 * Math.sin(k * 21) * (1 - k * .5) + (k > .9 ? (k - .9) * .04 : 0)), y / m]); } dreh(L, a.map(([r, y]) => [r * m, y * m]), BLAU, .92);
  if (uhr) { const q = new T.Quaternion().setFromUnitVectors(OBEN, V(-.86, 0, -.5).normalize()), p = V(-.86, 0, -.5).normalize().multiplyScalar(.0445 * m); p.y = .128 * m; L.push([new T.CylinderGeometry(.017 * m, .0185 * m, .009 * m, 20), lage(p, q), METALL, .3, .9]); L.push([new T.CylinderGeometry(.0145 * m, .0145 * m, .0095 * m, 20), lage(p, q), DUNKEL, .25]); dreh(L, [[.0425, .118], [.0440, .121], [.0440, .135], [.0425, .138]].map(([r, y]) => [r * m, y * m]), GURT, .7); }
  return fuege(L);
}
function oberarm(l) { const L = [], a = []; for (let i = 0; i <= 12; i++) { const k = i / 12; a.push([(.058 - k * .010 + .002 * Math.sin(k * 17)) * M, k * l]); } dreh(L, a, BLAU, .92); kugel(L, V(0, 0, 0), .062 * M, BLAU, .92); kugel(L, V(0, l, 0), .052 * M, BLAU, .92); return fuege(L); }

// ---------- Rumpf, Gurte, Beine ----------
function koerper() {
  const L = [], zm = .115, tief = .70, prof = [[.02, -1.00], [.19, -.99], [.235, -.92], [.232, -.80], [.222, -.68], [.232, -.58], [.246, -.50], [.236, -.455], [.19, -.425], [.142, -.405], [.10, -.392], [.05, -.386], [.0, -.384]], rad = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const a = prof[i - 1], b = prof[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return .10; }, auf = (y, w) => { const r = rad(y); return V(r * Math.sin(w), y, zm - r * tief * Math.cos(w)); }, nor = w => V(Math.sin(w) * tief, .05, -Math.cos(w)).normalize();
  dreh(L, prof, BLAU, .92, 0, 28, lage(V(0, 0, zm), undefined, V(1, 1, tief)));
  // Halsring des Anzugs und der dunkle Kragen darin
  L.push([new T.TorusGeometry(.118, .013, 8, 28), lage(V(0, -.398, zm - .004), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), V(1, .78, 1)), [.020, .027, .048], .9]);
  // Gurte: zwei über die Schultern, zwei über das Becken, alle ins Drehschloss vor dem Bauch
  const schloss = [-.795, 0], gurt = (y0, w0, b) => { const pt = [], no = []; for (let i = 0; i <= 12; i++) { const k = i / 12, y = y0 + (schloss[0] - y0) * k, w = w0 * (1 - k) ** 1.25; pt.push(auf(y, w)); no.push(nor(w)); } band(L, pt, no, b, GURT); band(L, pt.slice(2, 5), no.slice(2, 5), b * .62, METALL, .0095); };
  for (const s of [-1, 1]) { gurt(-.415, s * .62, .058); gurt(-.90, s * 1.50, .060); }
  { const p = auf(schloss[0], 0), q = new T.Quaternion().setFromUnitVectors(OBEN, V(0, .05, -1).normalize()); L.push([new T.CylinderGeometry(.046, .050, .022, 24), lage(p.clone().add(V(0, 0, -.012)), q), METALL, .30, .9]); L.push([new T.CylinderGeometry(.027, .030, .020, 6), lage(p.clone().add(V(0, 0, -.030)), q), ORANGE, .45]); }
  // Anschluss für Atemluft links an der Brust, der Schlauch läuft neben den Sitz
  { const p = auf(-.63, -.62), n = nor(-.62), q = new T.Quaternion().setFromUnitVectors(OBEN, n); L.push([new T.CylinderGeometry(.030, .034, .026, 18), lage(p.clone().addScaledVector(n, .012), q), METALL, .32, .9]); L.push([new T.CylinderGeometry(.021, .021, .05, 14), lage(p.clone().addScaledVector(n, .036), q), DUNKEL, .5]);
    const k = new T.CatmullRomCurve3([p.clone().addScaledVector(n, .05), p.clone().addScaledVector(n, .12).add(V(-.03, -.03, 0)), V(-.33, -.80, -.06), V(-.40, -.98, .06), V(-.42, -1.20, .16)]); L.push([new T.TubeGeometry(k, 28, .019, 8), new T.Matrix4(), [.10, .10, .105], .55]); for (let i = 1; i < 18; i++) { const a = k.getPoint(i / 18), b = k.getPoint(i / 18 + .004); L.push([new T.TorusGeometry(.020, .0035, 4, 10), lage(a, new T.Quaternion().setFromUnitVectors(V(0, 0, 1), b.sub(a).normalize())), [.06, .06, .065], .5]); } }
  // Namensschild und Abzeichen auf der Brust, schlicht und ohne Schrift
  band(L, [auf(-.535, .30), auf(-.535, .52)], [nor(.41), nor(.41)], .034, NAHT, .004); band(L, [auf(-.585, .30), auf(-.585, .44)], [nor(.37), nor(.37)], .046, ORANGE, .004);
  // Beine: Oberschenkel auf dem Sitz, Knie, Unterschenkel zu den Pedalen, Stiefel
  for (const s of [-1, 1]) { const hu = V(s * .125, -.845, .13), kn = V(s * .195, -.775, -.47), fu = V(s * .19, -1.185, -.925), ze = V(s * .19, -1.115, -1.045);
    kegel(L, hu, kn, .124, .090, BLAU, .92, 18, .030); kugel(L, kn.clone().add(V(0, .006, -.008)), .089, BLAU, .92); kegel(L, kn, fu, .084, .058, BLAU, .92, 16, .028); if (s < 0) { const q = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .115); L.push([new T.BoxGeometry(.105, .020, .150), lage(V(-.178, -.700, -.16), q), BLAU, .92]); L.push([new T.BoxGeometry(.109, .024, .042), lage(V(-.178, -.694, -.105), q), [.022, .030, .054], .9]); } // Beintasche links kugel(L, kn.clone().add(V(0, .040, -.050)), 1, GURT, .7, V(.062, .050, .060));
    kegel(L, fu.clone().add(V(0, .05, .03)), fu.clone().add(V(0, -.075, .035)), .062, .060, STIEFEL, .55); kegel(L, fu.clone().add(V(0, -.085, .03)), ze.clone().add(V(0, -.045, 0)), .058, .050, STIEFEL, .55); L.push([new T.BoxGeometry(.118, .022, .30), lage(fu.clone().add(V(0, -.135, -.06)), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .52)), [.02, .02, .021], .8]);
    dreh(L, [[.064, 0], [.068, .01], [.068, .03], [.064, .04]], METALL, .34, .9, 18, lage(fu.clone().add(V(0, .045, .028)), nach(fu, kn))); }
  // Kniebrett auf dem rechten Oberschenkel, mit Band ums Bein
  const brett = V(.172, -.682, -.215), neig = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .115).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), .10)); L.push([new T.BoxGeometry(.176, .012, .250), lage(brett, neig), [.035, .035, .037], .6]); L.push([new T.BoxGeometry(.10, .016, .028), lage(brett.clone().add(V(0, .010, -.108)), neig), METALL, .32, .9]);
  dreh(L, [[.112, -.02], [.116, -.014], [.116, .014], [.112, .02]], GURT, .75, 0, 18, lage(V(.160, -.812, -.17), nach(V(.125, -.845, .13), V(.195, -.775, -.47))));
  return { geo: fuege(L), brett, neig };
}
// Karte auf dem Kniebrett: Prüfliste für den Anflug
function karte() { const c = document.createElement('canvas'); c.width = 384; c.height = 512; const x = c.getContext('2d'), R = saat(5); x.fillStyle = '#d9d6cb'; x.fillRect(0, 0, 384, 512); x.fillStyle = '#23272b'; x.fillRect(0, 0, 384, 54); x.fillStyle = '#e9e6da'; x.font = '700 30px "B612","Arial Narrow",sans-serif'; x.fillText('PRÜFLISTE ANFLUG', 18, 38); x.font = '400 21px "B612","Arial Narrow",sans-serif';
  ['Schub', 'Schild', 'Fahrwerk', 'Landelicht', 'Gurte', 'Luke', 'Funk Basis', 'Kurs halten', 'Tempo', 'Höhe', 'Bremsdüsen', 'Meldung'].forEach((s, i) => { const y = 92 + i * 34; x.fillStyle = '#1d2226'; x.fillText(s, 52, y); x.strokeStyle = '#1d2226'; x.lineWidth = 2; x.strokeRect(18, y - 18, 20, 20); x.fillStyle = '#5c6066'; for (let k = 190; k < 300; k += 9) x.fillRect(k, y - 4, 3, 2); x.fillStyle = '#1d2226'; x.fillText(['15 %', 'EIN', 'AUS', 'EIN', 'FEST', 'ZU', '259,70', 'EIN', '< 200', 'PRÜFEN', 'BEREIT', 'AB'][i], 306, y, 70); if (i < 3) { x.strokeStyle = '#1b3f8a'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, y - 9); x.lineTo(27, y - 1); x.lineTo(41, y - 21); x.stroke(); } });
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(60,50,30,${R() * .05})`; x.fillRect(R() * 384, R() * 512, 1 + R() * 3, 1 + R() * 3); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
// Gewebe für die Oberfläche: feine Bindung und weiche Falten, als Höhenbild
function gewebe() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = saat(23); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { const a = R() * 256, b = R() * 256, r = 30 + R() * 60, v = x.createRadialGradient(a, b, 0, a, b, r), h = R() < .5 ? 255 : 0; v.addColorStop(0, `rgba(${h},${h},${h},.30)`); v.addColorStop(1, `rgba(${h},${h},${h},0)`); x.fillStyle = v; for (const e of [-256, 0, 256]) for (const f of [-256, 0, 256]) { x.setTransform(1, 0, 0, 1, e, f); x.fillRect(a - r, b - r, 2 * r, 2 * r); } } x.setTransform(1, 0, 0, 1, 0, 0); for (let j = 0; j < 256; j += 8) for (let i = 0; i < 256; i += 8) { const h = (i + j) / 8 % 2 ? 150 + R() * 50 : 60 + R() * 50; x.fillStyle = `rgba(${h},${h},${h},.30)`; x.fillRect(i, j, 7, 7); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }

export function bauePilot(g, teile, spiegel, U) {
  const stoff = new T.MeshStandardMaterial({ vertexColors: true, envMap: spiegel, envMapIntensity: .2, bumpMap: gewebe(), bumpScale: 2.2 }); stoff.defines = { STANDARD: '', PILOT: '' };
  stoff.onBeforeCompile = q => { Object.assign(q.uniforms, { hF: U.hF, kF: U.kF, sF: U.sF });
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aR; varying vec2 vR; varying vec3 vWn, vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR; vWn = normalize(mat3(modelMatrix) * normal); vWp = (modelMatrix * vec4(position, 1.)).xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 hF, kF, sF; varying vec2 vR; varying vec3 vWn, vWp;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vR.y;')
      // Licht wie im übrigen Cockpit: Himmel durch die Scheiben von vorn oben, Kabinenlampen von oben, Schein der Bildschirme von der Tafel her
      .replace('#include <lights_fragment_maps>', `{ vec3 wn = normalize(vWn), zs = vec3(0., -.62, -1.2) - vWp; float sch = max(dot(wn, normalize(zs)), 0.) / (1. + dot(zs, zs) * 4.);
        irradiance += (hF * (.18 + .82 * max(dot(wn, vec3(0., .5, -.866)), 0.)) * .55 + kF * (.10 + .50 * max(wn.y, 0.) + .25 * max(-wn.z, 0.)) * .34 + sF * sch * 1.3) * PI; }
      #include <lights_fragment_maps>`); }; stoff.customProgramCacheKey = () => 'pilot';
  const netz = (geo, eltern, wirft = true) => { const m = new T.Mesh(geo, stoff); m.castShadow = wirft; m.receiveShadow = true; m.frustumCulled = false; eltern.add(m); return m; }, wurzel = new T.Group(); g.add(wurzel);
  // Körper
  const K = koerper(); netz(K.geo, wurzel, false); const blatt = new T.Mesh(new T.PlaneGeometry(.150, .200), new T.MeshStandardMaterial({ map: karte(), roughness: .9, metalness: 0, envMap: spiegel, envMapIntensity: .1 })); blatt.material.onBeforeCompile = q => { Object.assign(q.uniforms, { hF: U.hF, kF: U.kF }); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 hF, kF;').replace('#include <lights_fragment_maps>', 'irradiance += (hF * .40 + kF * .26) * PI;\n#include <lights_fragment_maps>'); };
  blatt.quaternion.copy(K.neig).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2)); blatt.position.copy(K.brett).add(V(0, .0075, .012).applyQuaternion(K.neig)); blatt.receiveShadow = true; wurzel.add(blatt);
  // Linke Hand am Steuerhorn (gespiegelte rechte Hand), rechte Hand auf den beiden Schubhebeln
  const hl = hand(.031, .045), linke = netz(fuege(hl.L, true), teile.horn); linke.position.set(-.235, .128, -.004); const wl = hl.wurzel.clone(); wl.x *= -1;
  const hr = hand(.026, .036), rechte = netz(fuege(hr.L), teile.hebel0); rechte.position.set(.034, 0, .118); rechte.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0, 0, 1), V(-1, 0, 0), V(0, -1, 0))); const wr = hr.wurzel.clone();
  const la = .298 * M, lf = .262 * M, arme = [{ s: -1, S: V(-.255, -.560, .02), hand: linke, w: wl, ober: netz(oberarm(la), wurzel, false), unter: netz(unterarm(lf, true), wurzel) }, { s: 1, S: V(.255, -.560, .02), hand: rechte, w: wr, ober: netz(oberarm(la), wurzel, false), unter: netz(unterarm(lf), wurzel) }];
  const a = V(), b = V(), pol = V(), E = V(), W = V(), inv = new T.Matrix4(), setze = (m, von, zu, l0) => { m.position.copy(von); b.copy(zu).sub(von); const l = b.length(); m.quaternion.setFromUnitVectors(OBEN, b.divideScalar(l)); m.scale.set(1, l / l0, 1); };
  return { wurzel, stoff, schritt(hell) {
    stoff.envMapIntensity = .06 + hell * .16; blatt.material.envMapIntensity = .04 + hell * .08; g.updateWorldMatrix(true, false); inv.copy(g.matrixWorld).invert();
    for (const o of arme) { o.hand.updateWorldMatrix(true, false); W.copy(o.w).applyMatrix4(o.hand.matrixWorld).applyMatrix4(inv); a.copy(W).sub(o.S); const l = a.length(), d = Math.min(l, (la + lf) * .995), k = (la * la - lf * lf + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - k * k)); a.divideScalar(l); pol.set(o.s * .58, -.80, .10); pol.addScaledVector(a, -pol.dot(a)).normalize(); E.copy(o.S).addScaledVector(a, k).addScaledVector(pol, h); setze(o.ober, o.S, E, la); setze(o.unter, W, E, lf); }
  } };
}
