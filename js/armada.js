// Die Armada der Sternfessel: Flotten des Eisernen Imperiums ziehen in geordneter Aufstellung um die Station. Staffeln starten aus den Großhangars, sammeln sich, fliegen Streife oder Geleit, kehren heim, reihen sich ein und landen.
// Alles ist Kulisse im freien Flug. Große Schiffe sind eigene Modelle und lassen das eigene Schiff nicht durch; kleine Schiffe laufen als wenige gemeinsame Netze (InstancedMesh), aus der Ferne mit einfachen Modellen und einem Triebwerksschein.
// Gerechnet wird im ruhenden Rahmen der Station: x rechts, y oben, -z nach vorn (zu Liora), +z nach hinten (zu Karn), Maße in Welteinheiten. Dreht sich die Station beim Zielen, bleiben die Flotten auf ihren Bahnen; nur die Hangars wandern mit, ihre Lage wird in jedem Bild aus dem drehenden Ring gelesen.
import * as T from '../lib/three-r187.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (x, a, b) => Math.max(a, Math.min(b, x)), NULL = V(), OBEN = V(0, 1, 0), RECHTS = V(1, 0, 0);

// Bahnen der Flotten: drei schräg liegende Ellipsen um die Station. n steht senkrecht auf der Bahnebene, m ist die Mitte, a und b sind die Halbachsen, psi dreht die Ellipse in ihrer Ebene.
// Sie sind mit werkzeug/pruefen/armada-bahnen.mjs so gewählt, dass große Schiffe Abstand halten: zu Ring, Käfig und Reaktor, zu den Flugstraßen vor den Hangars, zu Karn und seiner Flotte, zu den Haltepunkten,
// zum Übungsfeld der Hauptwaffe und zu jeder Schusslinie dorthin. Vom Haltepunkt aus zieht jede Bahn links an der Station vorbei durchs Bild.
const BAHNEN = [
  { n: [.147, .57, .808], m: [0, 0, -200], a: 1000, b: 700, psi: 0 }, // für die breiten Verbände mit Amboss
  { n: [.321, .723, .612], m: [0, 0, -90], a: 1000, b: 700, psi: 2.618 }, // steiler gekippt, zieht näher am Haltepunkt vorbei
  { n: [.021, -.877, .479], m: [0, 140, -200], a: 700, b: 560, psi: 0 }, // innen, anders herum gekippt, gegenläufig
];
// Alle Flotten brauchen für eine Runde gleich lang. So bleibt ihr Abstand zueinander für immer derselbe: Wo sich zwei Bahnen nahe kommen, ist nie zur selben Zeit auf beiden ein Verband, und vom Haltepunkt aus ist immer mindestens ein Verband gut im Bild, meist zwei.
const UMLAUF = 480;
// Flotten. bahn: welche Bahn; u: Platz auf der Bahn beim Start (0 bis 1); sinn: Umlaufsinn; breit: halbe Breite des Verbands (für das Ausweichen vor der Hauptwaffe).
// gross: [Art, zurück, seitlich, hoch] hinter dem Spitzenschiff. geleit: [Art, Zahl, Muster] kleine Schiffe, die fest bei der Flotte bleiben: 'vor' Keil vor dem Bug, 'nach' Reihe hinter dem Heck, 'flanke' zwei Reihen längsseits.
const FLOTTEN = [
  { bahn: 0, u: 0, sinn: 1, breit: 160, gross: [['amboss', 0, 0, 0], ['brecher', 235, 130, -8], ['brecher', 235, -130, -8]], geleit: [['reifjaeger', 6, 'vor'], ['hammer', 3, 'nach']] }, // Keil: Amboss an der Spitze, zwei Brecher dahinter
  { bahn: 1, u: .2361, sinn: 1, breit: 70, gross: [['brecher', 0, 0, 0], ['brecher', 230, 0, 0]], geleit: [['reifjaeger', 4, 'flanke'], ['hammer', 2, 'nach']] }, // Linie: zwei Brecher hintereinander
  { bahn: 0, u: .5, sinn: 1, breit: 160, gross: [['amboss', 0, 0, 0], ['brecher', 255, 125, 30]], geleit: [['reifjaeger', 6, 'flanke']] }, // Staffelung: schräg versetzt
  { bahn: 2, u: .0972, sinn: -1, breit: 70, gross: [['brecher', 0, 0, 0]], geleit: [['hammer', 6, 'nach'], ['reifjaeger', 2, 'vor']] }, // Bomberverband
  { bahn: 1, u: .7361, sinn: 1, breit: 70, gross: [['brecher', 0, 0, 0]], geleit: [['reifjaeger', 8, 'vor'], ['hammer', 2, 'nach']] }, // Jagdverband
  { bahn: 2, u: .5972, sinn: -1, breit: 70, gross: [['brecher', 0, 0, 0]], geleit: [['reifjaeger', 4, 'flanke']] }, // Wachverband
];
// Staffeln, die zwischen Hangar und Streife wechseln. auftrag: ['ring', Halbmesser, z, Kippwinkel, Umlaufsinn] Streife um die Station oder ['geleit', Flotte] Geleit um das Spitzenschiff einer Flotte. dauer: Sekunden auf Streife
const STAFFELN = [
  { typ: 'reifjaeger', n: 5, hangar: 0, auftrag: ['ring', 425, -150, .3, 1], dauer: 44 },
  { typ: 'reifjaeger', n: 5, hangar: 1, auftrag: ['geleit', 0], dauer: 50 },
  { typ: 'hammer', n: 3, hangar: 2, auftrag: ['ring', 445, -60, -.2, -1], dauer: 52 },
  { typ: 'reifjaeger', n: 5, hangar: 3, auftrag: ['geleit', 1], dauer: 46 },
  { typ: 'reifjaeger', n: 5, hangar: 0, auftrag: ['geleit', 3], dauer: 48 },
  { typ: 'hammer', n: 3, hangar: 1, auftrag: ['geleit', 0], dauer: 56 },
  { typ: 'reifjaeger', n: 5, hangar: 2, auftrag: ['ring', 410, -230, -.42, -1], dauer: 42 },
  { typ: 'reifjaeger', n: 5, hangar: 3, auftrag: ['ring', 440, 30, .15, 1], dauer: 46 },
  { typ: 'hammer', n: 3, hangar: 0, auftrag: ['geleit', 1], dauer: 54 },
  { typ: 'reifjaeger', n: 5, hangar: 2, auftrag: ['geleit', 4], dauer: 48 },
];
// Tempo der kleinen Schiffe: Leitpunkt der Staffel, einzelnes Schiff, auf der Schiene im Hangar; dazu Beschleunigung, Abstand in der Formation, Sekunden zwischen zwei Starts und zwei Landungen, Größe des Triebwerksscheins
const ART = { reifjaeger: { nr: 0, vl: 50, vs: 66, vh: 56, a: 60, ab: 12, ts: 1.25, tl: 2.6, gl: .8, heck: .8 }, hammer: { nr: 1, vl: 34, vs: 46, vh: 40, a: 40, ab: 18, ts: 1.9, tl: 3.4, gl: 1.15, heck: 1.45 } };
// Was die kleinen Schiffe im freien Flug meiden: eine Kugel um die ganze Station (Ring, Bündelungsanlage und Reaktor liegen darin, gleich wie die Station gerade gedreht ist) und Karn. [Mitte, Halbachsen]
const STATION = [V(0, 0, 0), V(360, 360, 360)], KARN = [V(0, 0, 700), V(375, 375, 375)];
const NAH = 170, RAUS = 150, REIHE = 34, KEGEL = Math.tan(13 * Math.PI / 180); // ab hier das genaue Modell; Ende der Startschiene; Abstand in der Warteschlange vor der Landebucht; Kegel, den die Hauptwaffe frei haben will

const GLUT_V = `attribute vec3 ort, schweif; attribute vec2 gh; varying vec3 q; varying float h;
void main() { vec4 mv = modelViewMatrix * vec4(ort, 1.); float d = length(mv.xyz), s = max(gh.x, d * .0013); h = gh.y * min(1., gh.x / s); // aus der Ferne nur ein kleiner, schwacher Punkt: nichts blendet
  if (position.z < .5) mv.xy += position.xy * s * 2.4;
  else { vec3 e = (modelViewMatrix * vec4(ort + schweif, 1.)).xyz - mv.xyz; vec3 seit = cross(e, mv.xyz); mv.xyz += e * (position.x * .5 + .5) + seit / max(length(seit), 1e-6) * position.y * s * .6; }
  q = position; gl_Position = projectionMatrix * mv; }`;
const GLUT_F = `varying vec3 q; varying float h;
void main() { float k; if (q.z < .5) { float r = length(q.xy); k = pow(max(0., 1. - r), 3.) * .8 + pow(max(0., 1. - r * 2.8), 2.) * 1.1; } else { k = pow(1. - (q.x * .5 + .5), 1.7) * pow(max(0., 1. - abs(q.y)), 2.) * .5; }
  gl_FragColor = vec4(mix(vec3(1.9, .5, .14), vec3(2.4, 1.6, .95), clamp(k - .8, 0., 1.)) * k * h, 1.); }`;

export function baueArmada(W, bau, orte, hat = () => true) {
  const N = W.nach, fessel = N.fessel, SK = W.triga.SK, BU = orte.sternfessel?.buchten, FERN = orte.eisernFern;
  if (!BU || !FERN || !hat('amboss') || !hat('brecher') || !hat('reifjaeger') || !hat('hammer')) return null;
  const g = new T.Group(); g.position.copy(fessel.pos); W.triga.g.add(g); g.lookAt(N.liora.pos); g.rotateY(Math.PI); g.visible = false; g.updateMatrixWorld(true); // ruhender Rahmen: so steht die Station, wenn sie nicht zielt
  const inv = new T.Matrix4(), mr = new T.Matrix4(), m4 = new T.Matrix4(), qt = new T.Quaternion(), sv = V(), om = V(), ax = V(), ar = V(), aa = V(); let erst = true; // om: Drehgeschwindigkeit der Hangars im ruhenden Rahmen (Ring dreht sich, beim Zielen die ganze Station)
  const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), dW = V(), ps = V(), ds = V(), kamW = V(), kamL = V(1e9, 0, 0), rA = V(0, 0, -1);
  const TOR = -(BU.tief - 1) * SK, HOCH = 8; // Tiefe des Tors hinter der Mündung; Flughöhe über der Mitte der Bucht (zum Boden hin)
  let T0 = 0, raeumBis = -1, zufall = 4711; const rnd = () => (zufall = (zufall * 1664525 + 1013904223) % 4294967296) / 4294967296;

  // ---------- Hangars: je Hangar eine Startbucht und daneben eine Landebucht. Lage im ruhenden Rahmen: o Mitte der Mündung, x längs des Rings, r nach außen (dort ist der Boden), a hinaus ----------
  const NH = BU.start.length, buchten = [...BU.start, ...BU.lande].map(w => ({ w, o: V(), x: V(), r: V(), a: V(), wer: -1 }));
  function rahmen(dt = 0) {
    const st = W.triga.station; if (!st) return; const ring = st.userData.dreh?.[0] || st; ring.updateWorldMatrix(true, false); g.updateWorldMatrix(true, false);
    inv.copy(g.matrixWorld).invert(); mr.multiplyMatrices(inv, ring.matrixWorld);
    for (const b of buchten) { const c = Math.cos(b.w), s = Math.sin(b.w); b.o.set(c * BU.r, s * BU.r, BU.z).applyMatrix4(mr); b.x.set(s, -c, 0).transformDirection(mr); b.r.set(c, s, 0).transformDirection(mr); b.a.set(0, 0, -1).transformDirection(mr); }
    const b0 = buchten[0]; if (!erst && dt > 1e-4) om.crossVectors(ax, b0.x).add(sv.crossVectors(ar, b0.r)).add(sv.crossVectors(aa, b0.a)).multiplyScalar(.5 / dt).clampLength(0, .3); else om.set(0, 0, 0); ax.copy(b0.x); ar.copy(b0.r); aa.copy(b0.a); erst = false;
  }
  const mit = (P, Vz) => Vz.crossVectors(om, P); // so schnell wandert ein Punkt, der fest zur Station gehört
  const bp = (b, x, r, d, P) => P.copy(b.o).addScaledVector(b.x, x).addScaledVector(b.r, r).addScaledVector(b.a, d);

  // ---------- Flotten ----------
  const gross = [], klein = [];
  const NT = 512, bahnen = BAHNEN.map(B => { const n = V(...B.n).normalize(), e1 = V().crossVectors(n, Math.abs(n.y) < .9 ? OBEN : RECHTS).normalize(), e2 = V().crossVectors(n, e1), c = Math.cos(B.psi), s = Math.sin(B.psi), x = e1.clone().multiplyScalar(c).addScaledVector(e2, s), y = e1.clone().multiplyScalar(-s).addScaledVector(e2, c);
    const MS = 2048, weg = new Float64Array(MS + 1); for (let i = 1; i <= MS; i++) { const w = (i - .5) / MS * 2 * Math.PI; weg[i] = weg[i - 1] + Math.hypot(B.a * Math.sin(w), B.b * Math.cos(w)) * 2 * Math.PI / MS; } // Bogenlänge, damit das Tempo überall gleich ist
    const L = weg[MS], tab = new Float32Array(NT + 1); for (let i = 0, k = 0; i <= NT; i++) { const z = i / NT * L; while (k < MS - 1 && weg[k + 1] < z) k++; tab[i] = (k + (z - weg[k]) / (weg[k + 1] - weg[k])) / MS * 2 * Math.PI; } return { m: V(...B.m), x, y, n, auf: n.z < 0 ? n.clone() : n.clone().negate(), a: B.a, b: B.b, L, tab }; });
  const flotten = FLOTTEN.map(F => ({ ...bahnen[F.bahn], v: bahnen[F.bahn].L / UMLAUF, s: F.sinn, u0: F.u, u: F.u, breit: F.breit, aus: V(), ausV: V(), soll: V(), kopf: V(), tg: V(), nn: V(), gross: [], tief: 0 }));
  // Ort auf der Bahn: zur Einheiten hinter der Spitze, seit von der Station weg, hoch zur Vorderseite der Station hin. Schreibt den Ort nach P, die Flugrichtung nach Tg und "nach außen" nach Nn
  function bahnort(fl, zur, seit, hoch, P, Tg, Nn) {
    let u = fl.u - fl.s * zur / fl.L; u = (u - Math.floor(u)) * NT; const i = Math.min(NT - 1, Math.floor(u)), w = fl.tab[i] + (fl.tab[i + 1] - fl.tab[i]) * (u - i), c = Math.cos(w), s = Math.sin(w);
    P.copy(fl.m).addScaledVector(fl.x, fl.a * c).addScaledVector(fl.y, fl.b * s); Tg.copy(fl.x).multiplyScalar(-fl.a * s).addScaledVector(fl.y, fl.b * c).multiplyScalar(fl.s).normalize(); Nn.crossVectors(Tg, fl.n).multiplyScalar(fl.s);
    return P.addScaledVector(Nn, seit).addScaledVector(fl.auf, hoch).add(fl.aus);
  }
  const neuKlein = (typ, o) => { const A = ART[typ], x = { A, typ: A.nr, p: V(), v: V(), d: V(0, 0, -1), q: new T.Quaternion(), sk: 1, da: true, ...o }; klein.push(x); return x; };
  FLOTTEN.forEach((F, fi) => { const fl = flotten[fi], L = F.gross[0][0] === 'amboss' ? 150 : 58;
    for (const [typ, zur, seit, hoch] of F.gross) { const m = bau(typ), O = orte[typ] || {}; g.add(m); const x = { m, typ, fl, zur, seit, hoch, boxen: [...(O.boxen || []), ...(O.hangarboxen || [])], duesen: (O.duesen || []).slice(0, 5), gl: typ === 'amboss' ? 9 : 5.5, qi: new T.Quaternion(), halb: typ === 'amboss' ? V(108, 108, 195) : V(70, 62, 100), reich: typ === 'amboss' ? 420 : 300 }; fl.gross.push(x); gross.push(x); fl.tief = Math.max(fl.tief, zur + (typ === 'amboss' ? 150 : 58)); }
    for (const [typ, n, mu] of F.geleit) for (let j = 0; j < n; j++) { const h = j >> 1, e = j & 1 ? 1 : -1, k = j - (n - 1) / 2;
      const [zur, seit, hoch] = mu === 'vor' ? [-(L + 64) + 42 * h, e * (52 + 38 * h), 22] : mu === 'nach' ? [fl.tief + 80 + 26 * Math.abs(k), k * 42, -12] : [L * .1 + 56 * h, e * (L * .45 + 92), 10];
      neuKlein(typ, { fl, zur, seit, hoch, ph: rnd() * 6.28 }); } });

  // ---------- Staffeln ----------
  const staffeln = STAFFELN.map((S, i) => { const A = ART[S.typ], s = { ...S, A, i, ph: 0, t: 3 + i * 8.5, k: 0, tg: 0, tw: 0, an: false, naechst: 0, bucht: -1, lp: V(), lv: V(), lf: V(0, 0, -1), u: rnd() * 6.28, schiffe: [] };
    for (let j = 0; j < S.n; j++) s.schiffe.push(neuKlein(S.typ, { st: s, j, zu: 0, da: false, x: 0, r: 0, dd: 0, vd: 0, bu: null })); return s; });
  // Wohin der Leitpunkt auf Streife will: schreibt Ziel und Zielgeschwindigkeit
  function streife(s, dt, Z, VZ) {
    const A = s.auftrag;
    if (A[0] === 'ring') { const [, R, z, kipp, sinn] = A; s.u += sinn * s.A.vl * .92 / R * dt; const c = Math.cos(s.u), si = Math.sin(s.u), ck = Math.cos(kipp), sk = Math.sin(kipp); Z.set(R * c, R * si * ck, z + R * si * sk); VZ.set(-si, c * ck, c * sk).multiplyScalar(sinn * s.A.vl * .92); }
    else { const fl = flotten[A[1]], R = fl.gross[0].typ === 'amboss' ? 175 : 120; s.u += .21 * dt; const c = Math.cos(s.u), si = Math.sin(s.u); Z.copy(fl.kopf).addScaledVector(fl.nn, R * c).addScaledVector(fl.auf, R * si).addScaledVector(fl.tg, 30 * Math.sin(s.u * .5)); VZ.copy(fl.tg).multiplyScalar(fl.v).addScaledVector(fl.nn, -R * si * .21).addScaledVector(fl.auf, R * c * .21).add(fl.ausV); }
  }
  // Hindernis im Weg? p Ort, d Wunschrichtung (Länge 1), l Weg bis zum Ziel; c Mitte und h Halbachsen der gestauchten Kugel. Lenkt d am Hindernis vorbei
  function umgehe(p, d, l, c, h) {
    const px = (p.x - c.x) / h.x, py = (p.y - c.y) / h.y, pz = (p.z - c.z) / h.z, pp = px * px + py * py + pz * pz;
    if (pp < 1) { d.set(px / h.x, py / h.y, pz / h.z); if (d.lengthSq() < 1e-12) d.set(0, 1, 0); d.normalize(); return true; } // schon drin: auf kürzestem Weg hinaus
    let ux = d.x / h.x, uy = d.y / h.y, uz = d.z / h.z; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const b = -(px * ux + py * uy + pz * uz); if (b <= 0 || b > l * ul + .3) return false;
    let qx = px + ux * b, qy = py + uy * b, qz = pz + uz * b, ql = Math.hypot(qx, qy, qz); if (ql >= 1.1) return false;
    if (ql < 1e-3) { qx = uy; qy = -ux; qz = 0; ql = Math.hypot(qx, qy) || 1; } const k = 1.22 / ql; d.set((qx * k - px) * h.x, (qy * k - py) * h.y, (qz * k - pz) * h.z).normalize(); return true;
  }
  // Schiff oder Leitpunkt steuern: auf das Ziel zu (nahe am Ziel langsamer), dazu die Geschwindigkeit des Ziels; höchstens amax Beschleunigung
  function lenke(p, v, ziel, vz, vmax, amax, kp, dt, meiden) {
    dW.copy(ziel).sub(p); const l = dW.length(); if (l > 1e-6) dW.multiplyScalar(1 / l);
    if (meiden && l > 1) { // Hindernisse: Karn, die großen Schiffe und zuletzt die Station. Was zuletzt kommt, hat das letzte Wort
      umgehe(p, dW, l, KARN[0], KARN[1]);
      for (const x of gross) { ps.copy(p).sub(x.m.position); if (ps.lengthSq() > x.reich * x.reich) continue; ps.applyQuaternion(x.qi); ds.copy(dW).applyQuaternion(x.qi); if (umgehe(ps, ds, Math.min(l, x.reich), NULL, x.halb)) dW.copy(ds).applyQuaternion(x.m.quaternion); }
      umgehe(p, dW, l, STATION[0], STATION[1]); }
    dW.multiplyScalar(Math.min(vmax, l * kp)); if (vz) dW.add(vz); let wl = dW.length(); if (wl > vmax * 1.15) dW.multiplyScalar(vmax * 1.15 / wl);
    if (meiden && T0 < raeumBis) { const al = p.dot(rA); if (al > 0) { a5.copy(p).addScaledVector(rA, -al); const la = a5.length(); if (la < al * KEGEL + 50) dW.addScaledVector(la > 1e-3 ? a5.multiplyScalar(1 / la) : a5.set(0, 1, 0), vmax); } } // die Hauptwaffe feuert gleich: seitlich aus dem Kegel
    dW.sub(v); const dl = dW.length(), am = amax * dt; if (dl > am) dW.multiplyScalar(am / dl); v.add(dW); p.addScaledVector(v, dt);
  }
  const richte = (x, vor, oben, dt) => { m4.lookAt(NULL, vor, oben); qt.setFromRotationMatrix(m4); dt < 0 ? x.q.copy(qt) : x.q.slerp(qt, 1 - Math.exp(-7 * dt)); };

  function sim(dt) {
    T0 += dt; const rAn = T0 < raeumBis;
    for (const fl of flotten) { // große Schiffe ziehen ihre Bahn; soll die Hauptwaffe freie Bahn haben, rückt die ganze Flotte zur Seite
      fl.u = fl.u0 + fl.s * T0 / UMLAUF; fl.u -= Math.floor(fl.u); fl.soll.set(0, 0, 0);
      if (rAn) { // Die Hauptwaffe feuert gleich: Der ganze Verband rückt quer zu Schusslinie und Flugrichtung aus dem Kegel. Gemessen wird an mehreren Stellen (Geleit vorn, Spitze, Mitte, Heck, Geleit hinten); die Stelle, die am tiefsten im Kegel steckt, bestimmt, wie weit
        a1.copy(fl.aus); fl.aus.set(0, 0, 0); bahnort(fl, fl.tief * .4, 0, 0, a2, a3, a4); a5.crossVectors(rA, a3); a2.addScaledVector(rA, -a2.dot(rA)); if (a5.lengthSq() < .04) a5.copy(a2); if (a5.lengthSq() < 1e-6) a5.crossVectors(rA, Math.abs(rA.y) < .9 ? OBEN : RECHTS); a5.normalize(); if (a5.dot(a2) < 0) a5.negate();
        let weit = 0; for (const zur of [-240, 0, fl.tief * .5, fl.tief, fl.tief + 170]) { bahnort(fl, zur, 0, 0, a2, a3, a4); const al = a2.dot(rA); if (al <= 0) continue; const gr = al * KEGEL + fl.breit + 50, q = a2.dot(a5), senk = Math.sqrt(Math.max(0, a2.lengthSq() - al * al - q * q)); if (senk < gr) weit = Math.max(weit, Math.sqrt(gr * gr - senk * senk) - q); }
        if (weit > 0) fl.soll.copy(a5).multiplyScalar(weit + 20); fl.aus.copy(a1); }
      a1.copy(fl.soll).sub(fl.aus); const l = a1.length(); if (l > 1e-6) a1.multiplyScalar(Math.min(rAn ? 44 : 15, l * 1.1) / l); a1.sub(fl.ausV); const dl = a1.length(), am = 32 * dt; if (dl > am) a1.multiplyScalar(am / dl); fl.ausV.add(a1); fl.aus.addScaledVector(fl.ausV, dt);
      bahnort(fl, 0, 0, 0, fl.kopf, fl.tg, fl.nn);
      for (const x of fl.gross) { bahnort(fl, x.zur, x.seit, x.hoch, x.m.position, a1, a2); m4.lookAt(NULL, a1, fl.auf); x.m.quaternion.setFromRotationMatrix(m4); x.qi.copy(x.m.quaternion).invert(); }
    }
    for (const s of staffeln) {
      const A = s.A, n = s.n, sb = buchten[s.hangar], S = s.schiffe;
      if (s.ph === 0) { s.t -= dt; if (s.t <= 0 && sb.wer < 0) { sb.wer = s.i; s.ph = 1; s.k = 0; s.t = 0; s.tw = 0; bp(sb, 0, HOCH, 330, s.lp); s.lv.set(0, 0, 0); s.lf.copy(sb.a); } } // im Hangar: warten, bis die Startbucht frei ist
      else if (s.ph === 1) { // Start: eins nach dem anderen aus dem Tor, vor der Station sammeln
        s.t -= dt; s.tw += dt; if (s.k < n && s.t <= 0) { const x = S[s.k]; x.zu = 1; x.da = true; x.bu = sb; x.x = (s.k % 3 - 1) * 7; x.r = HOCH - (s.k % 2) * 4; x.dd = TOR + 2; x.vd = 7; s.k++; s.t = A.ts; }
        if (sb.wer === s.i && s.k === n && S[n - 1].dd > 60) sb.wer = -1;
        bp(sb, 0, HOCH, 330, a1); lenke(s.lp, s.lv, a1, mit(a1, a2), A.vl, A.a * .6, 1.2, dt, false);
        if (s.k === n && (s.tw > n * A.ts + 16 || S.every(x => x.zu === 2 && x.fern < 40))) { s.ph = 2; s.t = s.dauer; if (sb.wer === s.i) sb.wer = -1; }
      } else if (s.ph === 2) { // Streife; danach eine freie Landebucht suchen, am liebsten die eigene
        s.t -= dt; streife(s, dt, a1, a2); lenke(s.lp, s.lv, a1, a2, A.vl, A.a * .6, .9, dt, true);
        if (s.t <= 0) for (let k = 0; k < NH; k++) { const h = (s.hangar + k) % NH, b = buchten[NH + h]; if (b.wer < 0) { b.wer = s.i; s.bucht = NH + h; s.hangar = h; s.ph = 3; s.an = false; s.naechst = 0; s.tg = 0; s.tw = 0; break; } }
      } else { // Heimweg: hinter das Ende der Warteschlange fliegen, einreihen, einzeln landen
        const b = buchten[s.bucht]; bp(b, 0, HOCH, RAUS + REIHE * n + 50, a1); if (!s.an) { lenke(s.lp, s.lv, a1, mit(a1, a2), A.vl, A.a * .6, 1, dt, true); if (s.lp.distanceToSquared(a1) < 90 * 90) s.an = true; } else { s.lp.copy(a1); s.lv.set(0, 0, 0); }
        if (s.an && s.naechst < n) { s.tg -= dt; if (s.tg <= 0) { const x = S[s.naechst]; a2.copy(x.p).sub(b.o); const bx = a2.dot(b.x), br = a2.dot(b.r), bd = a2.dot(b.a), quer = Math.hypot(bx, br - HOCH); s.tw += dt;
          if (quer < 26 && bd > 70 && bd < RAUS + 60 || s.tw > 14 && quer < 60 && bd > 40) { x.zu = 3; x.bu = b; x.x = bx; x.r = br; x.dd = bd; x.vd = Math.max(12, -x.v.dot(b.a)); s.naechst++; s.tg = A.tl; s.tw = 0; } } }
        if (S.every(x => x.zu === 0)) { b.wer = -1; s.ph = 0; s.t = 7 + rnd() * 9; }
      }
      if (s.lv.lengthSq() > 9) s.lf.lerp(a1.copy(s.lv).normalize(), 1 - Math.exp(-3 * dt)).normalize();
      a3.crossVectors(s.lf, OBEN); if (a3.lengthSq() < 1e-4) a3.crossVectors(s.lf, RECHTS); a3.normalize(); // rechts vom Leitpunkt
      for (const x of S) {
        if (x.zu === 0) continue; const b = x.bu;
        if (x.zu === 1) { x.vd = Math.min(A.vh, x.vd + 22 * dt); x.dd += x.vd * dt; bp(b, x.x, x.r, x.dd, x.p); x.d.copy(b.a); x.v.copy(b.a).multiplyScalar(x.vd); x.sk = klemm((x.dd - TOR) / 9, 0, 1); richte(x, x.d, a4.copy(b.r).negate(), -1); x.fern = 1e9; if (x.dd >= RAUS) x.zu = 2; continue; }
        if (x.zu === 3) { const e = 1 - Math.exp(-1.8 * dt); x.x -= x.x * e; x.r += (HOCH - x.r) * e; x.vd += (klemm(11 + (x.dd - TOR) * .26, 11, A.vh * .85) - x.vd) * (1 - Math.exp(-3 * dt)); x.dd -= x.vd * dt; bp(b, x.x, x.r, x.dd, x.p); x.d.copy(b.a).negate(); x.v.copy(x.d).multiplyScalar(x.vd); x.sk = klemm((x.dd - TOR) / 9, 0, 1); richte(x, x.d, a4.copy(b.r).negate(), dt); if (x.dd <= TOR + .5) { x.zu = 0; x.da = false; } continue; }
        // frei: zum Platz in der Formation oder in der Warteschlange
        const h = (x.j + 1) >> 1, e = x.j & 1 ? 1 : -1;
        const reihe = s.ph === 3 && s.an; if (reihe) bp(buchten[s.bucht], 0, HOCH, RAUS + REIHE * (x.j - s.naechst), a2); else a2.copy(s.lp).addScaledVector(s.lf, -A.ab * h * 1.1).addScaledVector(a3, x.j ? e * A.ab * h : 0);
        const fern = x.p.distanceTo(a2); for (const y of S) if (y !== x && y.zu === 2) { const dq = x.p.distanceToSquared(y.p); if (dq < 49 && dq > 1e-6) { const d = Math.sqrt(dq); a2.addScaledVector(a4.copy(x.p).sub(y.p), (7 - d) / d * 1.6); } } // Kameraden nicht zu nahe kommen
        if (reihe) lenke(x.p, x.v, a2, mit(a2, a5), A.vs * .8, A.a, 1.1, dt, false); else lenke(x.p, x.v, a2, s.lv, A.vs, A.a, 1.5, dt, fern > 45); // wer weit von seinem Platz ist, fliegt wie der Leitpunkt um die Station herum statt hindurch
        x.fern = fern; x.sk = 1; if (x.v.lengthSq() > 4) x.d.copy(x.v).normalize(); richte(x, x.d, a4.copy(OBEN).addScaledVector(dW, .22 / Math.max(dt, 1e-3) / A.a), dt);
      }
    }
  }

  // ---------- Darstellung: je Art ein genaues und ein einfaches Modell, jedes Netz einmal für alle Schiffe ----------
  const NK = [0, 0]; for (const x of klein) NK[x.typ]++;
  const netze = ['reifjaeger', 'hammer'].map((typ, nr) => [bau(typ).children.filter(c => c.isMesh).map(c => [c.geometry, c.material]), FERN[typ]].map(teile => { const arr = new Float32Array(NK[nr] * 16), at = new T.InstancedBufferAttribute(arr, 16); at.setUsage(T.DynamicDrawUsage);
    const ms = teile.map(([geo, mat]) => { const im = new T.InstancedMesh(geo, mat, NK[nr]); im.instanceMatrix = at; im.boundingSphere = new T.Sphere(V(), 1700); im.count = 0; im.visible = false; g.add(im); return im; }); return { arr, at, ms, n: 0 }; }));
  const NG = klein.length + gross.length * 5, gOrt = new Float32Array(NG * 3), gSchweif = new Float32Array(NG * 3), gGH = new Float32Array(NG * 2), gg = new T.InstancedBufferGeometry();
  gg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)); gg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); // Kopf (z = 0) und Schweif (z = 1) des Triebwerksscheins
  const gA = [['ort', gOrt, 3], ['schweif', gSchweif, 3], ['gh', gGH, 2]].map(([n, a, k]) => { const at = new T.InstancedBufferAttribute(a, k); at.setUsage(T.DynamicDrawUsage); gg.setAttribute(n, at); return at; });
  const glut = new T.Mesh(gg, new T.ShaderMaterial({ vertexShader: GLUT_V, fragmentShader: GLUT_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glut.frustumCulled = false; glut.renderOrder = 4; g.add(glut);
  glut.onBeforeRender = (r, sz, kam) => { kamW.setFromMatrixPosition(kam.matrixWorld); }; // so erfährt die Armada, wo die Kamera steht (für die Wahl des Modells im nächsten Bild)
  let ng = 0; const schein = (p, d, lang, gr, hell) => { const i = ng++; gOrt[i * 3] = p.x; gOrt[i * 3 + 1] = p.y; gOrt[i * 3 + 2] = p.z; gSchweif[i * 3] = -d.x * lang; gSchweif[i * 3 + 1] = -d.y * lang; gSchweif[i * 3 + 2] = -d.z * lang; gGH[i * 2] = gr; gGH[i * 2 + 1] = hell; };
  function zeichne(t) {
    kamL.copy(kamW).applyMatrix4(inv); ng = 0; for (const L of netze) for (const l of L) l.n = 0;
    for (const x of gross) { a1.set(0, 0, -1).applyQuaternion(x.m.quaternion); for (const [dx, dy, dz] of x.duesen) schein(a3.set(dx, dy, dz + 1).applyQuaternion(x.m.quaternion).add(x.m.position), a1, x.gl * 2.6, x.gl, .7); }
    for (const x of klein) {
      if (x.fl) { const k = T0 * .3 + x.ph; bahnort(x.fl, x.zur + 5 * Math.sin(k * .6), x.seit + 6 * Math.sin(k), x.hoch + 4 * Math.sin(k * .77 + 1), x.p, x.d, a2); a3.copy(x.fl.auf).addScaledVector(a2, .12 * Math.cos(k)); m4.lookAt(NULL, x.d, a3); x.q.setFromRotationMatrix(m4); x.v.copy(x.d).multiplyScalar(x.fl.v); }
      if (!x.da) continue; const l = netze[x.typ][x.p.distanceToSquared(kamL) < NAH * NAH ? 0 : 1]; m4.compose(x.p, x.q, sv.setScalar(x.sk)).toArray(l.arr, l.n++ * 16);
      const tempo = x.v.length(); schein(a1.copy(x.p).addScaledVector(x.d, -x.A.heck * x.sk), x.d, 1.2 + tempo * .09, x.A.gl * (.4 + .6 * x.sk), .55 + .45 * Math.min(1, tempo / x.A.vl));
    }
    for (const L of netze) for (const l of L) { for (const im of l.ms) { im.count = l.n; im.visible = l.n > 0; } if (l.n) l.at.needsUpdate = true; }
    gg.instanceCount = ng; for (const at of gA) at.needsUpdate = true;
  }

  rahmen(); for (let i = 0; i < 2600; i++) sim(.07); // Vorlauf: Beim ersten Blick ist der Betrieb schon im Gang
  return {
    g, flotten, staffeln, klein, gross, buchten,
    schritt(dt, t, an) { g.visible = an; if (!an) { erst = true; return; } rahmen(dt); dt = Math.min(dt, 2); const n = Math.max(1, Math.ceil(dt / .06)); for (let i = 0; i < n; i++) sim(dt / n); zeichne(t); },
    // Große Schiffe halten das eigene Schiff draußen: schiebt pos aus ihren Rümpfen heraus
    stoss(pos, r = 1.2) { if (!g.visible) return; for (const H of gross) { if (pos.distanceToSquared(a1.setFromMatrixPosition(H.m.matrixWorld)) > 240 * 240) continue; a1.copy(pos).applyMatrix4(m4.copy(H.m.matrixWorld).invert());
      for (const [x, y, z, ha, hb, hl] of H.boxen) { const u = [a1.x - x, a1.y - y, a1.z - z], h = [ha + r, hb + r, hl + r]; if (u.every((v, i) => Math.abs(v) < h[i])) { let k = 0, w = 1e9; u.forEach((v, i) => { const e = h[i] - Math.abs(v); if (e < w) { w = e; k = i; } }); pos.add(a2.set(+(k === 0), +(k === 1), +(k === 2)).multiplyScalar(Math.sign(u[k] || 1)).transformDirection(H.m.matrixWorld).multiplyScalar(w)); return; } } } },
    // Die Hauptwaffe feuert gleich längs achseWelt (Richtung in der Welt, von der Mitte der Station aus): Wer im Kegel um diese Achse steht, weicht sek Sekunden lang zur Seite aus
    raeume(achseWelt, sek = 6) { g.updateWorldMatrix(true, false); rA.copy(achseWelt).transformDirection(inv.copy(g.matrixWorld).invert()); raeumBis = T0 + sek; },
    get zeit() { return T0; },
  };
}
