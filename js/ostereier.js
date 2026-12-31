// Geheimnisse: neun versteckte Orte, Taten und Handgriffe. Jedes schenkt der Aurora ein neues Aussehen (aussehen() in js/schiff.js).
// Nichts davon ist in der Spielwelt markiert. Gesucht wird nur im freien Flug, nie in einer Mission. Nachsehen kann man in der Werkstatt (js/logbuch.js).
// Gespeichert in st.eier: { kennung: 1 } = gefunden und eingeschaltet, 2 = gefunden und ausgeschaltet. Gefundenes geht beim Zusammenführen nie verloren (js/speicher.js).
import * as T from '../lib/three-r187.js';
import { GLANZ } from './welt.js';
import { TEXTE } from './daten.js';

// Kennung, Name des Aussehens, was man am Schiff sieht, Rätselspruch für die Werkstatt, Schalter in schiff.aussehen()
export const EIER = [
  { id: 'ringe', name: 'Ringstreifen', text: 'Streifen in den Farben von Saturns Ringen.', spruch: 'Breite Ringe und mittendrin ein dunkler Spalt. Wer ist schmal genug?', teil: 'streifen' },
  { id: 'sonne', name: 'Glühfarben', text: 'Die Düsen sind in der Hitze bunt angelaufen.', spruch: 'Wo es am heißesten ist, braucht man Mut und Geduld.', teil: 'duesen' },
  { id: 'komet', name: 'Kometenstrahl', text: 'Das Triebwerk leuchtet grün wie ein Kometenschweif.', spruch: 'Einer zieht einen langen Schweif hinter sich her. Wie ist es wohl mittendrin?', teil: 'strahl' },
  { id: 'sonde', name: 'Weltraumantenne', text: 'Eine große Schüssel wie bei der alten Raumsonde.', spruch: 'Etwas sehr Altes fliegt seit vielen Jahren allein weiter. Noch hinter dem letzten kleinen Planeten.', teil: 'antenne' },
  { id: 'ring', name: 'Flottenlichter', text: 'Viele Lichter an Flügeln, Rumpf und Leitwerk.', spruch: 'Ein riesiges Rad dreht sich um einen gefangenen Stern. Was ist zwischen den Speichen?', teil: 'lichter' },
  { id: 'nox', name: 'Nachtschwarz', text: 'Ein Rumpf, so dunkel wie das Schwarze Loch.', spruch: 'Es zieht und zieht. Wie nah traust du dich und kommst trotzdem wieder weg?', teil: 'dunkel' },
  { id: 'zwei', name: 'Spiegelglanz', text: 'Blank poliert, damit sich die Sonnen spiegeln.', spruch: 'Zwei Sonnen und ein Platz genau dazwischen. Den findet nur, wer selbst steuert.', teil: 'glanz' },
  { id: 'titel', name: 'Prüfmuster', text: 'Schwarz-weiße Felder wie bei den ersten Raketen.', spruch: 'Ganz am Anfang steht groß ein Name. Namen mögen es, wenn man anklopft.', teil: 'karo' },
  { id: 'werkstatt', name: 'Abzeichen', text: 'Dein eigenes Wappen auf den Flügeln und der Nase.', spruch: 'Dein Schiff steht hier in der Werkstatt. Hast du es schon gestreichelt?', teil: 'wappen' },
];
// Maße der Verstecke. LUECKE: dunkler Spalt in den Ringen in Planetenradien; HITZE: so nah am Stern (Radien) und so lange (Sekunden); SCHWEIF: Sekunden im Gasschweif; SONDE: Abstand hinter Pluto und Fundabstand;
// RAD: lichte Weite im Ring der Sternfessel (Abstand zur Achse); NOX: so tief hinein und so weit wieder heraus (Abstand zur Mitte); ZWEI: halbe Größe des Platzes zwischen den Sonnen und Sekunden von Hand
export const MASS = { LUECKE: [1.925, 2.012], HITZE: [1.17, 8], SCHWEIF: 4, SONDE: [5200, 5], RAD: [40, 226], NOX: [500, 2150], ZWEI: [3500, 3], KLOPF: { titel: 5, werkstatt: 7 } };
export const gefunden = st => EIER.filter(e => st.eier?.[e.id]).length;

// Der eine Stand der Geheimnisse. baueOstereier() füllt ihn; js/logbuch.js liest ihn für die Werkstatt.
export const eier = { bereit: false, hat: () => false, an: () => false, schalte() { }, finde: () => false, zeig() { }, schritt() { }, klopf: () => false, frisch: () => null };

// c: st, z, pos, flug, um, szene, env, schiff, ton, merke, hinweis, rede; als Abfragen: W() = Welt, sog(), film(), kampf(), logbuch(), ruhig(), mission() = es läuft eine Mission oder das Schiff ist auf dem Weg dorthin
export function baueOstereier(c) {
  const { st, z, pos, flug, um, ton } = c, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const a = V(), b = V(), alt = V(), nach = id => c.W().nach[id], fliegbar = () => ['frei', 'halt', 'anflug'].includes(z.art);
  let gesehen, blick = null, funkNr = 0, zuletzt = null; const m = { ring: {}, rad: null, hitze: 0, schweif: 0, tief: false, zwei: 0, klopf: {}, sonde: 1e9 }; // was gerade mitgezählt wird
  const vergiss = () => { m.ring = {}; m.rad = null; m.hitze = m.schweif = m.zwei = 0; m.tief = false; };

  // ---------- die alte Raumsonde: fliegt weit hinter Pluto von der Sonne weg ----------
  const SONDE = V(), sonde = new T.Group(), glanz = new T.Sprite(new T.SpriteMaterial({ map: GLANZ.t, color: new T.Color(1.5, 1.35, 1.05), transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  { const mat = o => new T.MeshStandardMaterial({ envMap: c.env, envMapIntensity: .7, ...o }), weiss = mat({ color: 0xdfe1e3, roughness: .6, metalness: .1, side: T.DoubleSide }), gold = mat({ color: 0xcf9a3a, roughness: .42, metalness: 1, envMapIntensity: 1.2, side: T.DoubleSide }), dunkel = mat({ color: 0x24262a, roughness: .6, metalness: .5 }), alu = mat({ color: 0x9da1a6, roughness: .4, metalness: .9 });
    const teil = (geo, w, x = 0, y = 0, zz = 0, wo = sonde) => { const q = new T.Mesh(geo, w); q.position.set(x, y, zz); wo.add(q); return q; }, stab = (p, q, r, w) => { const d = q.clone().sub(p), s = teil(new T.CylinderGeometry(r, r, d.length(), 6), w); s.position.copy(p).add(q).multiplyScalar(.5); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return s; };
    const pr = [], R = .52, A = .62; for (let i = 0; i <= 16; i++) { const r = i / 16 * R; pr.push(new T.Vector2(r, r * r * A)); } teil(new T.LatheGeometry(pr, 48), weiss, 0, .10, 0); teil(new T.TorusGeometry(R, .008, 6, 48), alu, 0, .10 + R * R * A, 0).rotation.x = Math.PI / 2; // Schüssel, zeigt immer noch heim
    for (let i = 0; i < 3; i++) { const w = i * 2.094; stab(V(Math.cos(w) * R * .9, .10 + R * R * A * .8, Math.sin(w) * R * .9), V(0, .10 + 1 / (4 * A), 0), .006, alu); } teil(new T.CylinderGeometry(.045, .03, .08, 12), alu, 0, .10 + 1 / (4 * A), 0);
    teil(new T.CylinderGeometry(.27, .27, .16, 10), gold, 0, 0, 0); teil(new T.CylinderGeometry(.20, .24, .05, 10), dunkel, 0, -.10, 0); const platte = teil(new T.CylinderGeometry(.085, .085, .012, 24), gold, .262, .0, .0); platte.rotation.z = Math.PI / 2; platte.material = mat({ color: 0xe2b548, roughness: .25, metalness: 1, envMapIntensity: 1.6 }); // die goldene Platte mit Grüßen von der Erde
    for (const s of [-1, 1]) { stab(V(s * .25, .04, .03), V(s * 1.05, -.16, .0), .008, alu); stab(V(s * .25, -.04, -.03), V(s * 1.05, -.16, .0), .008, alu); } for (let i = 0; i < 3; i++) teil(new T.CylinderGeometry(.045, .045, .15, 10), dunkel, -.72 - i * .17, -.125 - i * .016, 0).rotation.z = Math.PI / 2 - .2; // Stromquelle am linken Ausleger
    teil(new T.BoxGeometry(.16, .12, .14), weiss, 1.07, -.16, 0); teil(new T.BoxGeometry(.07, .07, .16), dunkel, 1.10, -.06, .04); teil(new T.CylinderGeometry(.03, .03, .1, 10), alu, 1.04, -.25, -.03); // Messgeräte am rechten Ausleger
    stab(V(0, -.12, -.2), V(.15, -.9, -2.3), .006, alu); for (let i = 1; i < 9; i++) { const k = i / 9; stab(V(.15 * k - .03, -.12 - .78 * k, -.2 - 2.1 * k), V(.15 * k + .03, -.12 - .78 * k, -.2 - 2.1 * k), .004, alu); } // langer Gittermast für den Magnetfühler
    stab(V(.1, -.1, .15), V(.9, -.5, 1.5), .004, alu); stab(V(-.1, -.1, .15), V(-.9, -.5, 1.5), .004, alu); // zwei Stabantennen
    sonde.scale.setScalar(.3); sonde.visible = glanz.visible = false; c.szene.add(sonde, glanz); }
  const stelleSonde = () => { const p = nach('pluto'); if (!p || SONDE.lengthSq()) return; SONDE.copy(p.pos).setLength(p.pos.length() + MASS.SONDE[0]); SONDE.y += 420; sonde.position.copy(SONDE); glanz.position.copy(SONDE); sonde.lookAt(0, 0, 0); sonde.rotateX(Math.PI / 2); }; // die Schüssel schaut zur Sonne zurück

  // ---------- Stand und Aussehen ----------
  const hat = id => !!st.eier?.[id], an = id => st.eier?.[id] === 1;
  function zeig() { gesehen = st.eier; const A = {}; for (const e of EIER) if (an(e.id)) A[e.teil] = 1; c.schiff.aussehen(A); }
  function schalte(id, ein = !an(id)) { if (!hat(id)) return; st.eier[id] = ein ? 1 : 2; zeig(); c.merke(); ton.spiel('schalter'); }
  function finde(id) { // der Fund: Klang, eine Zeile, ein kurzer Blick aufs Schiff. Dann geht es weiter
    const e = EIER.find(e => e.id === id); if (!e || hat(id)) return false; (st.eier ||= {})[id] = 1; zuletzt = { e, t: performance.now() }; zeig(); c.merke(); ton.spiel('geheim'); c.hinweis(`Geheimnis entdeckt: ${e.name}. Schau dir dein Schiff an.`);
    if (fliegbar() && !c.film().an && !document.querySelector('dialog[open]')) { if (!z.ansicht && !um.zieht && !c.ruhig() && !z.karte) blick = { t: 0, g: um.g, n: um.n, s: funkNr % 2 ? -1 : 1 }; const k = 'ei_fund' + (1 + funkNr++ % 2); if (TEXTE[k]) c.rede(k); } // die Funkzeile gibt es erst, wenn der Satz aufgenommen ist
    c.logbuch()?.neu(); return true; }
  // Anklopfen: mehrmals kurz hintereinander auf dieselbe Stelle tippen (Titel, Schiffsbild in der Werkstatt)
  function klopf(id) { const k = m.klopf[id] ||= { n: 0, t: 0 }, t = performance.now(); k.n = t - k.t < 1500 ? k.n + 1 : 1; k.t = t; if (hat(id) || k.n < MASS.KLOPF[id]) return false; k.n = 0; return finde(id); }
  { const h = document.querySelector('#titel h1'); if (h) { h.style.pointerEvents = 'auto'; h.style.touchAction = 'manipulation'; h.style.webkitTapHighlightColor = 'transparent'; h.style.userSelect = h.style.webkitUserSelect = 'none'; h.addEventListener('click', () => { /* click und nicht pointerdown: Nur so darf auf dem iPad der Ton angehen */ if (z.art !== 'titel' || hat('titel')) return; if ((m.klopf.titel?.n || 0) + 1 >= MASS.KLOPF.titel) ton.start(); klopf('titel'); }); } }

  // ---------- jeden Schritt: zählen, was im freien Flug geschieht ----------
  function schritt(dt, t) {
    if (st.eier !== gesehen) zeig(); // ein anderer Stand kam vom Konto oder der Fortschritt wurde gelöscht
    if (blick) { if (um.zieht || z.ansicht || !fliegbar() || c.film().an || z.karte) blick = null; else { blick.t += dt; const k = weich(0, .9, blick.t) * (1 - weich(3.1, 4.3, blick.t)); um.g = blick.g + (blick.s * 2.3 - blick.g) * k; um.n = blick.n + (-.42 - blick.n) * k; um.t = 0; if (blick.t > 4.3) { um.g = blick.g; um.n = blick.n; blick = null; } } }
    const W = c.W(), da = W.welt.visible, sol = z.sys === 0;
    // die Sonde ist immer da, auch wenn sie längst gefunden ist. Aus der Ferne blinkt nur ihre goldene Folie in der Sonne
    if (sol) stelleSonde(); m.sonde = sol && da && SONDE.lengthSq() ? pos.distanceTo(SONDE) : 1e9; sonde.visible = m.sonde < 900 && ['frei', 'halt', 'anflug', 'einsatz'].includes(z.art); glanz.visible = m.sonde < 60000 && m.sonde > 8;
    if (sonde.visible) sonde.rotateY(dt * .05); if (glanz.visible) { const bl = Math.max(0, Math.sin(t * .9)) ** 24; glanz.scale.setScalar(m.sonde * (.004 + .016 * bl) * weich(8, 150, m.sonde)); }
    if (z.art !== 'frei' || !da || c.mission() || c.film().an || c.kampf().an || z.karte || pos.distanceToSquared(alt) > 40000) { vergiss(); alt.copy(pos); return; } alt.copy(pos); // ein Satz von mehr als 200 in einem Schritt ist kein Flug (Sprung, Ortswechsel)
    // 1 Ringlücke: quer durch den dunklen Spalt in den Ringen (Saturn, im Triga-System Orun)
    for (const o of [nach(sol ? 'saturn' : 'orun')]) { if (!o?.u?.ringN || o.kaputt || pos.distanceToSquared(o.pos) > (o.r * 3) ** 2) { if (o) delete m.ring[o.id]; continue; } a.copy(pos).sub(o.pos); const s = a.dot(o.u.ringN.value), r = Math.sqrt(Math.max(0, a.lengthSq() - s * s)) / o.r, v = m.ring[o.id];
      if (v && v.s * s < 0) { const k = v.s / (v.s - s), q = v.r + (r - v.r) * k; if (q > MASS.LUECKE[0] && q < MASS.LUECKE[1]) finde('ringe'); } m.ring[o.id] = { s, r }; }
    // 2 Sonnenglut: ganz dicht an einem Stern aushalten
    { let heiss = false; for (const id of sol ? ['sonne'] : ['alba', 'fero']) { const o = nach(id); if (o && pos.distanceToSquared(o.pos) < (o.r * MASS.HITZE[0]) ** 2) heiss = true; } m.hitze = heiss ? m.hitze + dt : Math.max(0, m.hitze - dt * 2); if (m.hitze > MASS.HITZE[1]) { m.hitze = 0; finde('sonne'); } }
    if (sol) {
      // 3 Kometenschweif: im blauen Gasschweif mitfliegen. Er zeigt von der Sonne weg, 620 lang, vorn 3 und hinten 34 breit (js/welt.js)
      const K = nach('komet'); let drin = false; if (K && !K.kaputt) { a.copy(pos).sub(K.pos); const l = a.dot(b.copy(K.pos).normalize()), q = Math.sqrt(Math.max(0, a.lengthSq() - l * l)); drin = l > 20 && l < 610 && q < 5 + 36 * l / 620; } m.schweif = drin ? m.schweif + dt : Math.max(0, m.schweif - dt); if (m.schweif > MASS.SCHWEIF) { m.schweif = 0; finde('komet'); }
      // 4 die alte Raumsonde: nah heranfliegen. In ihrer Nähe bremst das Schiff wie vor einem kleinen Himmelskörper, sonst rauschte es vorbei
      if (m.sonde < 3000) { const max = Math.max(2.5, (m.sonde - 2) * .28); if (z.tempo > max) { z.tempo = max; if (flug.lengthSq() > max * max) flug.setLength(max); } if (m.sonde < 1.1) pos.sub(SONDE).setLength(1.1).add(SONDE); if (m.sonde < MASS.SONDE[1]) finde('sonde'); }
    } else {
      // 5 durch den Ring der Sternfessel, zwischen den Speichen hindurch
      const F = nach('fessel'); if (F?.g && pos.distanceToSquared(F.pos) < 640000) { a.copy(pos).sub(F.pos); const s = a.dot(b.set(0, 0, 1).transformDirection(F.g.matrixWorld)), r = Math.sqrt(Math.max(0, a.lengthSq() - s * s)), v = m.rad; if (v && v.s * s < 0) { const q = v.r + (r - v.r) * v.s / (v.s - s); if (q > MASS.RAD[0] && q < MASS.RAD[1]) finde('ring'); } m.rad = { s, r }; } else m.rad = null;
      // 6 dem Schwarzen Loch im letzten Moment entkommen: tief in den Sog und ohne Sturz wieder hinaus. Während der Kapselrettung zählt es nicht
      const N = nach('nox'); if (N) { const d = pos.distanceTo(N.pos); if (c.sog().ph) m.tief = false; else if (d < MASS.NOX[0]) m.tief = true; else if (m.tief && d > MASS.NOX[1]) { m.tief = false; finde('nox'); } }
      // 7 genau zwischen den zwei Sonnen, von Hand gesteuert
      const A = nach('alba'), B = nach('fero'); if (A && B) { b.copy(B.pos).sub(A.pos); const D = b.length(); b.divideScalar(D); a.copy(pos).sub(A.pos); const l = a.dot(b), q = Math.sqrt(Math.max(0, a.lengthSq() - l * l)), drin = Math.abs(l - (A.r + D - B.r) / 2) < MASS.ZWEI[0] && q < MASS.ZWEI[0] && !(z.auto && (z.wunsch || c.sog().an)); m.zwei = drin ? m.zwei + dt : Math.max(0, m.zwei - dt); if (m.zwei > MASS.ZWEI[1]) { m.zwei = 0; finde('zwei'); } }
    }
  }
  const frisch = () => zuletzt && performance.now() - zuletzt.t < 20000 && hat(zuletzt.e.id) ? zuletzt.e : null; // der Fund der letzten Sekunden, für die Zeile in der Werkstatt
  Object.assign(eier, { bereit: true, hat, an, schalte, finde, zeig, schritt, klopf, frisch, SONDE, sonde, m }); zeig(); return eier;
}
