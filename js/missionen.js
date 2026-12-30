// Drehbücher der Missionen. Jede läuft als Generator: "yield Zahl" wartet Sekunden, "yield Funktion" wartet, bis sie wahr ist.
// E.p(rechts, hoch, vor) ist ein Punkt am Einsatzort, "vor" zeigt zum Planeten. Das Schiff startet bei vor = -46.
import * as T from '../lib/three-r187.js';
import { zufall } from './welt.js';
const s = (a, b) => zufall(b, a), pm = () => Math.random() < .5 ? -1 : 1;

// Schutzring der Erde: drei Abwehrstationen, die selbst mitschießen. Sind alle zerstört, ist die Mission verloren
function erdwacht(E, hp = 34) {
  E.schutz = [[-25, 7, 8], [25, -6, 12], [0, 15, 26]].map(q => { const d = E.neu('abwehr', E.p(...q), { extra: { still: true } }); E.K.richte(d, E.p(s(-.4, .4), 0, -1)); return { lebt: true, p: d.p, r: 3.1, hp, max: hp, d, uhr: s(1, 3) }; });
  const alle = hp * 3; E.ring = () => E.schutz.reduce((a, x) => a + Math.max(0, x.hp), 0) / alle; E.immer = dt => { for (const x of E.schutz) { if (!x.lebt) continue; if (x.hp <= 0) { x.lebt = false; E.K.knall(x.p.clone(), 3.2); E.K.weg(x.d); if (!E.schutz.some(y => y.lebt)) E.verloren('erde_verloren'); else E.sag('erde_ring'); continue; }
      if ((x.uhr -= dt) < 0) { x.uhr = s(1.1, 2.2); let z = null, w = 62; for (const d of E.K.dinge) if (d.feind && !d.sicher) { const l = d.p.distanceTo(x.p); if (l < w) { w = l; z = d; } } if (z) { const v = z.p.clone().addScaledVector(z.v, w / 70).sub(x.p).normalize(); E.K.helferSchuss(x.p.clone().addScaledVector(v, 3.4), v); } } } };
  E.auftrag('Verteidige die Erde', 'Schutzring', () => Math.round(E.ring() * 100) + ' %');
}
const wache = E => { const l = E.schutz.filter(x => x.lebt); return l[Math.floor(Math.random() * l.length)]; }, ruhe = E => () => !E.feinde(), RING = ['Schutzring der Erde über 60 Prozent', E => E.ring() >= .6];

// ---------- Triga-System: Freibund gegen das Eiserne Imperium ----------
// ziel: Angreifer haben es auf x abgesehen. anflug: Angreifer kommen von weit her. staffel: Schwalben des Freibunds fliegen als Helfer mit.
const ziel = x => ({ get lebt() { return x.lebt !== false; }, p: x.p }),
  anflug = (E, typ, n, opfer, seite = pm(), weit = 84, mehr = {}) => { E.ton.spiel('alarm'); for (let i = 0; i < n; i++) E.neu(typ, E.p(seite * (weit + i * 8), s(-6, 14), s(6, 30)), { extra: { opfer: opfer ? ziel(opfer) : null, ...mehr } }); },
  staffel = (E, n, wo, platz) => Array.from({ length: n }, (_, i) => { const d = E.neu('schwalbe', wo.clone().add(E.p((i - (n - 1) / 2) * 3.4, i % 2 * 1.5, 0)), { v: E.p(0, 0, -13), extra: { still: true, platz } }); E.K.richte(d, E.p(0, 0, -1)); return d; });
// Die Lanze des Brechers: ein Strahl vom Kern zwischen den beiden Rümpfen nach vorn. Erst glüht er nur, dann trifft er alles, was vor dem Bug steht
function lanzenstrahl(E, M, O) {
  const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 18, 1, true), new T.ShaderMaterial({ uniforms: { k: { value: 0 }, zeit: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 q;varying vec3 n,e;uniform float k,zeit;void main(){float r=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(3.4,.9,.35)*pow(r,1.5)*(.7+.3*sin(q.y*60.-zeit*34.))*k,1.);}' }));
  m.geometry.rotateX(Math.PI / 2); m.geometry.translate(0, 0, -.5); m.position.set(...O.kern); m.visible = false; m.renderOrder = 5; M.m.add(m); const p = new T.Vector3(), L = 240;
  return { laden(k) { m.visible = true; m.scale.set(.5 + k * .7, .5 + k * .7, L); m.material.uniforms.k.value = k * .16; m.material.uniforms.zeit.value = E.t; }, feuer(k) { m.visible = k > .01; m.scale.set(.6 + 2.3 * k, .6 + 2.3 * k, L); m.material.uniforms.k.value = k; m.material.uniforms.zeit.value = E.t; },
    trifft() { M.m.worldToLocal(p.copy(E.pos)); return p.z < O.kern[2] - 2 && p.z > O.kern[2] - L && Math.hypot(p.x - O.kern[0], p.y - O.kern[1]) < 3.8; }, aus() { m.visible = false; } };
}

export const MISSIONEN = [
  { id: 'm1', ort: 'mond', name: 'Zielübung', kurz: 'Lerne Kanone und Raketen kennen.', zeit: 120, ohneDrohnen: true,
    *lauf(E) {
      E.sag('m1_1'); E.auftrag('Triff die Bojen', 'Bojen', 8, 'boje'); E.ruf('kanone'); for (let i = 0; i < 8; i++) E.neu('boje', E.p(Math.sin(i * 1.05) * 20, Math.cos(i * 1.7) * 8, -16 + i * 7));
      yield 5; if (E.hat < 3) E.sag('ziel_tipp'); yield () => E.hat >= 3; E.sag('m1_2'); E.ruf('rakete'); yield () => E.hat >= 8; yield .8;
      E.auftrag('Triff die fliegenden Bojen', 'Bojen', 8, 'boje'); E.sag('m1_3'); for (let i = 0; i < 8; i++) { const w = i * .785, r = 15 + i % 2 * 8; E.neu('boje', E.p(Math.cos(w) * r, Math.sin(w) * r * .6, 14 + i % 3 * 5), { extra: { kreis: [r, w, i % 2 ? .28 : -.22, 14 + i % 3 * 5] } }); } E.immer = dt => { for (const d of E.alle('boje')) if (d.kreis) { const k = d.kreis; k[1] += k[2] * dt; d.p.copy(E.p(Math.cos(k[1]) * k[0], Math.sin(k[1]) * k[0] * .6, k[3])); } }; yield () => E.hat >= 8;
    } },
  { id: 'm2', ort: 'erde', name: 'Schutz für die Erde', kurz: 'Halte Felsbrocken auf, die auf die Erde zufliegen.', dritte: ['Kein Brocken verpasst', E => !E.verpasst],
    *lauf(E) {
      const P = E.planet; E.verpasst = 0; E.immer = () => { for (const d of E.alle('fels')) if (d.p.distanceTo(P.p) < P.r + .8) { E.K.knall(d.p.clone(), .7); E.K.weg(d); if (++E.verpasst === 1) E.sag('m2_2'); if (E.verpasst > 19) E.verloren('m2_3'); } };
      E.sag('m2_1'); for (const [n, v] of [[3, 1.4], [4, 1.6], [5, 1.75], [6, 1.9], [7, 2.05]]) { for (let i = 0; i < n; i++) { const p = E.p((i - (n - 1) / 2) * 11 + s(-3, 3), s(-10, 10), s(-24, -4)); E.neu('fels', p, { gr: s(1.7, 2.4), hp: 5, v: P.p.clone().sub(p).normalize().multiplyScalar(v), extra: { teilt: true } }); } E.auftrag('Zerstöre die Felsbrocken', 'Übrig', () => E.alle('fels').length); yield () => !E.alle('fels').length; yield 1.2; }
    } },
  // Weltraumspaziergang: läuft in gang.js
  { id: 'm17', ort: 'erde', name: 'Der Satellit', kurz: 'Steig aus und repariere einen Satelliten.', nach: 'm2', gang: true, zeit: 210 },
  { id: 'm3', ort: 'mars', name: 'Fremde am Mars', kurz: 'Unbekannte Schiffe stören die Marssatelliten. Finde heraus, wer sie sind.', zeit: 190,
    *lauf(E) {
      E.neu('satellit', E.p(-12, -4, 8), { extra: { still: true } }); E.neu('satellit', E.p(14, 6, 16), { extra: { still: true } }); E.auftrag('Vertreibe die Stecher', 'Stecher', 15, 'stecher'); E.sag('m3_1'); yield 2.5;
      E.welle({ stecher: 2 }); yield () => E.hat >= 2; yield 1; E.sag('x_zirr_1', 'd_tipp'); E.ruf('drohne'); yield 7; E.welle({ stecher: 3 }); yield () => E.hat >= 5; yield 1; E.ruf(''); E.sag('m3_2'); E.welle({ stecher: 3 }); yield () => E.hat >= 8; yield 1; E.welle({ stecher: 3 }); yield () => E.hat >= 11; yield 1; E.sag('m3_3'); E.welle({ stecher: 4 }); yield () => E.hat >= 15;
    } },
  // Roboter-Mission: läuft am Boden, siehe rover.js
  { id: 'm13', ort: 'mars', name: 'Sturm auf dem Mars', kurz: 'Lande, setze den Rover aus und repariere die Wetterstation.', nach: 'm3', rover: true, zeit: 150 },
  { id: 'm4', ort: 'asteroiden', name: 'Rettung im Gürtel', kurz: 'Sammle fünf Rettungskapseln ein.', zeit: 180,
    *lauf(E) {
      const k = [[-18, 6, -14], [16, -8, 2], [30, 10, 24], [-8, -12, 34], [-32, 4, 14]]; for (const q of k) { E.neu('kapsel', E.p(...q)); E.neu('mine', E.p(q[0] + pm() * 5, q[1] + pm() * 3, q[2] - 4)); }
      for (let i = 0; i < 26; i++) { const q = [s(-52, 52), s(-26, 26), s(-28, 52)]; if ([...k, [0, 3, -46], [0, 3, -34]].some(a => Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]) < 11)) continue; E.neu('fels', E.p(...q), { gr: s(1.2, 4.6), hp: 6, extra: { neben: true } }); }
      E.auftrag('Sammle die Kapseln ein', 'Kapseln', 5, 'kapsel'); E.sag('m4_1'); yield () => E.hat >= 1; yield 1; if (!E.flotte.aussen) { E.sag('d_kapsel'); E.ruf('drohne'); } yield () => E.hat >= 3; E.ruf(''); E.sag('m4_2'); E.welle({ stecher: 2 }); yield () => E.hat >= 5; E.welle({ stecher: 3 }); E.auftrag('Vertreibe die Stecher', 'Übrig', () => E.feinde()); yield ruhe(E);
    } },
  { id: 'm14', ort: 'erde', name: 'Der Schwarm', kurz: 'Die Zirr greifen die Erde an. Verteidige den Schutzring.', radius: 135, dritte: RING,
    *lauf(E) {
      erdwacht(E); E.sag('x_zirr_2', 'm14_1'); yield 6; E.welle({ stecher: 3 }, wache(E)); yield ruhe(E); yield 1.5; E.welle({ stecher: 3 }, wache(E)); yield 5; E.welle({ stecher: 2 }, wache(E)); yield ruhe(E); yield 1.5;
      E.sag('m14_2'); E.welle({ brutschiff: 1, stecher: 2 }, wache(E)); yield () => !E.alle('brutschiff').length; E.sag('m14_3'); yield ruhe(E); yield 1.6; E.sag('x_zirr_3'); yield 5.5;
    } },
  { id: 'm5', ort: 'komet', name: 'Kometenkristalle', kurz: 'Fliege die Kristallspur ab, so schnell du kannst.', zeit: 75, radius: 130,
    *lauf(E) {
      const f = i => [Math.sin(i * .62) * 24, Math.sin(i * .9 + 1) * 12, -30 + i * 6.4]; for (let i = 0; i < 14; i++) E.neu('kristall', E.p(...f(i)), { extra: { nr: i } });
      for (let i = 0; i < 24; i++) { const j = s(0, 13), q = f(j), w = s(0, 6.28), a = s(8, 26); E.neu('fels', E.p(q[0] + Math.cos(w) * a, q[1] + Math.sin(w) * a, q[2]), { gr: s(1, 3.2), hp: 4, extra: { neben: true } }); }
      E.auftrag('Sammle alle Kristalle', 'Kristalle', 14, 'kristall'); E.sag('m5_1'); yield () => E.hat >= 7; E.sag('m5_2'); yield () => E.hat >= 14;
    } },
  { id: 'm11', ort: 'venus', name: 'Gemeinsam stark', kurz: 'Beschütze mit deinen Drohnen drei Wetterstationen vor den Zirr.', nach: 'm5', radius: 115, dritte: ['Alle drei Stationen heil', E => E.schutz.every(s => s.lebt)],
    *lauf(E) {
      E.schutz = [[-20, 5, 2], [20, -3, 6], [0, 9, 28]].map(q => { const d = E.neu('satellit', E.p(...q), { gr: 2.1, extra: { still: true } }); return { lebt: true, p: d.p, r: 2.4, hp: 14, d }; });
      const steht = () => E.schutz.filter(s => s.lebt); E.auftrag('Beschütze die Wetterstationen', 'Stationen', () => `${steht().length} von 3`); E.immer = () => { for (const s of E.schutz) if (s.lebt && s.hp <= 0) { s.lebt = false; E.K.knall(s.p.clone(), 2); E.K.weg(s.d); if (steht().length < 2) E.verloren('m11_3'); } };
      E.sag('m11_1'); E.ruf('drohne'); yield 3.5; const wer = i => { const l = steht(); return l[i % l.length]; };
      E.welle({ stecher: 2 }, wer(0)); yield 4; E.welle({ stecher: 2 }, wer(1)); yield ruhe(E); yield 1.5; E.sag('m11_2'); E.welle({ stecher: 2 }, wer(1)); E.welle({ stecher: 2 }, wer(2)); yield ruhe(E); yield 1.5;
      E.welle({ stecher: 2 }, wer(0)); E.welle({ stecher: 2 }, wer(2)); yield ruhe(E); yield 1.5; E.sag('m11_4'); E.welle({ brutschiff: 1 }, wer(0)); E.welle({ stecher: 3 }, wer(1)); yield ruhe(E);
    } },
  { id: 'm18', ort: 'io', name: 'Feuer auf Io', kurz: 'Sammle Asche aus den Vulkanwolken und weiche den glühenden Brocken aus.', nach: 'm11', radius: 125, plus: 80, dritte: ['Keinen glühenden Brocken berührt', E => !E.bomben],
    *lauf(E) {
      const P = E.planet, vor = E.p(0, 0, 1), raus = vor.clone().negate(), hier = () => E.pos.clone().sub(E.K.g.position); E.bomben = 0; let an = null, uhr = 2, probe = 0;
      const schlot = [[.92, -.16], [-1.02, .22], [.12, .98]].map(([r, h]) => { const d = E.p(r, h, 0).addScaledVector(raus, 1).normalize(); return { p: P.p.clone().addScaledVector(d, P.r * 1.002), d }; });
      E.immer = dt => { // Fontäne aus Glut und Asche, dazu Brocken, die in weitem Bogen vorbeifliegen
        if (!an) return; const { p, d } = an; for (let i = 0; i < dt * 95; i++) { const heiss = Math.random() < .55, v = d.clone().multiplyScalar(s(16, 30)).add(E.v(s(-5, 5), s(-5, 5), s(-5, 5))); E.K.funken.neu(p.clone().add(E.v(s(-1.5, 1.5), s(-1.5, 1.5), s(-1.5, 1.5))), v, heiss ? [3, .85, .16] : [.34, .29, .20], heiss ? s(1.2, 3) : s(4, 8), heiss ? s(1.6, 3) : s(3, 5), heiss ? .05 : .30, heiss ? 0 : 3, .32); }
        if ((uhr -= dt) < 0) { uhr = s(1.1, 2.0); const z = hier().addScaledVector(vor, s(6, 30)).add(E.p(pm() * s(5, 20), s(-13, 13), 0)), v = z.sub(p).normalize().multiplyScalar(s(19, 27)); E.neu('bombe', p.clone(), { gr: s(.9, 2.1), v, extra: { neben: true, ende: 13 } }); } };
      const orte = [[-14, 4, -20], [6, -7, -8], [24, 6, 4], [-20, -9, 14], [2, 12, 22], [28, -8, 32], [-26, 8, 38], [4, -3, 48]]; for (const [i, q] of orte.entries()) E.neu('asche', E.p(...q), { extra: { nr: i } });
      an = schlot[0]; E.ton.spiel('vulkan'); E.auftrag('Sammle Asche aus der Wolke', 'Proben', 8, 'asche'); E.sag('m18_1'); yield () => E.hat >= 3; E.sag('m18_2'); yield 4; an = schlot[1]; E.ton.spiel('vulkan'); yield () => E.hat >= 6; an = schlot[2]; E.ton.spiel('vulkan'); yield () => E.hat >= 8; an = null;
      E.sag('m18_3'); E.auftrag('Hole den fremden Sender', 'Sender', 1, 'sender'); E.neu('sender', hier().add(E.p(pm() * 12, 5, 26))); yield () => E.hat >= 1; yield .6; E.auftrag('Vertreibe die Zirr', 'Übrig', () => E.feinde()); E.sag('m18_4'); E.welle({ stecher: 3 }); yield ruhe(E); yield 1.2; E.welle({ stecher: 4 }); yield ruhe(E);
    } },
  { id: 'm6', ort: 'jupiter', name: 'Geleitschutz', kurz: 'Bringe einen Frachter sicher an den Borruk vorbei.', radius: 120, dritte: ['Frachter fast unbeschädigt', E => E.schutz.hp >= 40],
    *lauf(E) {
      const v = E.p(1, 0, 0).multiplyScalar(1.1), F = E.neu('frachter', E.p(-46, -3, -8), { v, extra: { still: true, schutz: true } }); F.hp = 0; E.schutz = { lebt: true, p: F.p, r: 3.4, hp: 64 }; E.K.richte(F, v); const zeig = () => E.auftrag('Beschütze den Frachter', 'Frachter', () => Math.max(0, Math.round(E.schutz.hp / 64 * 100)) + ' %'); zeig(); E.immer = () => { if (E.schutz.hp <= 0) E.verloren('m6_3'); };
      E.sag('m6_1'); yield 6; for (const [i, w] of [{ keiler: 1 }, { keiler: 2 }, { keiler: 2 }, { keiler: 3 }, { keiler: 4 }].entries()) { E.welle(w, F); if (i === 1) E.sag('x_borruk_1'); else if (i) E.sag('m6_2'); yield () => !E.feinde(); yield 2; } F.v.multiplyScalar(5); yield 3.5;
    } },
  { id: 'm19', ort: 'europa', name: 'Das Lied unter dem Eis', kurz: 'Lande auf dem Eismond, stelle drei Horchgeräte auf und höre in den Ozean hinein.', nach: 'm6', rover: true, zeit: 170 },
  { id: 'm7', ort: 'saturn', name: 'Die Ringräuber', kurz: 'Hole die Container zurück, die die Borruk gestohlen haben.', zeit: 170,
    *lauf(E) {
      E.auftrag('Hole die Container zurück', 'Container', 5, 'fracht'); E.sag('m7_1'); yield 2; for (const [n, j] of [[2, 0], [3, 1]]) { const soll = E.hat + n; for (let i = 0; i < n; i++) E.K.haenge(E.neu('keiler', E.p(-22 + i * 22, s(-8, 12), 18 + s(0, 12)), { schnell: .85, extra: { last: true } }), 'fracht'); if (j) { E.welle({ keiler: j }); E.sag('m7_3'); } yield () => E.alle('fracht').length || E.hat; if (!j) E.sag('m7_2'); yield () => E.hat >= soll; } E.welle({ keiler: 3 }); E.auftrag('Vertreibe die Ringräuber', 'Übrig', () => E.feinde()); yield ruhe(E);
    } },
  { id: 'm20', ort: 'titan', name: 'Funkstille am Titan', kurz: 'Steig aus und bring die Funkstation wieder in Gang.', nach: 'm7', gang: true, zeit: 260 },
  { id: 'm15', ort: 'erde', name: 'Eisen gegen Erde', kurz: 'Die Borruk kommen mit einem Kreuzer zur Erde. Halte ihn auf.', radius: 140, dritte: RING,
    *lauf(E) {
      erdwacht(E, 40); E.sag('x_borruk_2', 'm15_1'); yield 7; E.welle({ keiler: 2 }, wache(E)); yield 6; E.welle({ keiler: 2 }, wache(E)); yield ruhe(E); yield 1.5;
      E.sag('m15_2'); E.welle({ kreuzer: 1 }, wache(E)); yield 8; E.welle({ keiler: 2 }, wache(E)); yield () => !E.alle('kreuzer').length; E.sag('m15_3'); yield 2; E.welle({ keiler: 2 }, wache(E)); yield ruhe(E); yield 1.6; E.sag('x_borruk_3'); yield 5;
    } },
  { id: 'm12', ort: 'merkur', name: 'Sonnensturm', kurz: 'Rette neun Datenkapseln und versteck dich vor dem Sturm.', nach: 'm7', radius: 120, dritte: ['Vor jedem Sturm versteckt', E => E.sturmZeit < 1.5],
    *lauf(E) {
      const sonne = E.K.g.position.clone().negate().normalize(), quer = E.v(0, 1, 0).cross(sonne).normalize(), hoch = sonne.clone().cross(quer), felsen = [], k = []; E.sturmZeit = 0;
      for (const q of [[-26, 5, -12], [22, -8, -4], [-6, 10, 14], [30, 8, 26], [-30, -6, 30], [4, -12, 40]]) felsen.push(E.neu('fels', E.p(...q), { gr: s(4.2, 5.4), hp: 9999, dw: .04, extra: { neben: true, fest: true } }));
      for (let i = 0; i < 9; i++) { let q, n = 0; do q = E.p(s(-36, 36), s(-14, 14), s(-22, 46)); while (n++ < 60 && [...felsen, ...k].some(f => f.p.distanceTo(q) < 9)); k.push(E.neu('kapsel', q)); } for (let i = 0; i < 12; i++) E.neu('fels', E.p(s(-46, 46), s(-24, 24), s(-20, 52)), { gr: s(.6, 1.6), hp: 4, extra: { neben: true } });
      const schatten = E.K.schattenzonen(felsen, sonne); let sturm = 0; const hier = () => E.pos.clone().sub(E.K.g.position), geschuetzt = p => felsen.some(f => { const d = p.clone().sub(f.p), t = -d.dot(sonne); return t > 0 && t < 17 && d.addScaledVector(sonne, t).length() < f.r * .95; });
      const auftrag = () => { const n = E.hat; E.auftrag('Sammle die Datenkapseln ein', 'Kapseln', 9, 'kapsel'); E.hat = n; };
      E.immer = dt => {
        if (E.leit) { let b = 1e9, z = null; const p = hier(); for (const f of felsen) { const q = f.p.clone().addScaledVector(sonne, -f.r - 2.6), l = q.distanceTo(p); if (l < b) { b = l; z = q; } } E.leit.p.copy(z); } if (!sturm) return; schatten.kraft(1);
        for (let i = 0; i < dt * 190; i++) { const p = hier().addScaledVector(sonne, s(6, 34)).addScaledVector(quer, s(-26, 26)).addScaledVector(hoch, s(-18, 18)); E.K.funken.neu(p, sonne.clone().multiplyScalar(-s(46, 70)), Math.random() < .3 ? [2.6, 1.7, .7] : [1.7, .75, .25], s(.12, .4), s(.4, .9), 0, 0, 0); }
        if (!geschuetzt(hier())) { E.sturmZeit += dt; E.brand(dt * 5.5); } };
      auftrag(); E.sag('m12_1');
      for (const n of [3, 6]) { yield 3; yield () => E.hat >= n; yield 1; E.sag('m12_2'); const bis = E.t + 13; E.auftrag('Versteck dich hinter einem Felsen', 'Sturm in', () => Math.max(0, Math.ceil(bis - E.t)) + ' s'); for (const f of felsen) f.schatten = true; schatten.kraft(.55); E.leit = E.K.leitpunkt(); yield () => E.t >= bis; E.ton.spiel('sturm'); E.name = 'Sturm noch'; const ende = E.t + 9; E.soll = () => Math.max(0, Math.ceil(ende - E.t)) + ' s'; sturm = 1; yield () => E.t >= ende; sturm = 0; E.leit = null; schatten.kraft(0); for (const f of felsen) f.schatten = false; E.hat = 9 - E.alle('kapsel').length; auftrag(); E.sag('m12_3'); }
      yield () => E.hat >= 9;
    } },
  { id: 'm8', ort: 'uranus', name: 'Das stumme Signal', kurz: 'Wecke vier ausgefallene Forschungssonden auf.', zeit: 190, radius: 130,
    *lauf(E) {
      for (const q of [[-26, 6, -10], [24, -10, 6], [34, 14, 38], [-22, -6, 44]]) E.neu('satellit', E.p(...q), { extra: { pflege: .001 } }); for (let i = 0; i < 6; i++) E.neu('mine', E.p(s(-34, 34), s(-14, 14), s(-14, 40)));
      E.auftrag('Fliege nah an die Sonden', 'Sonden', 4, 'satellit'); E.sag('m8_1'); yield () => E.hat >= 1; E.sag('m8_2'); yield () => E.hat >= 2; E.sag('x_quarin_1', 'm8_3'); yield 5; E.welle({ splitter: 3 }); yield () => E.hat >= 4; E.welle({ splitter: 3 }); E.auftrag('Vertreibe die Splitter', 'Übrig', () => E.feinde()); yield ruhe(E);
    } },
  { id: 'm9', ort: 'neptun', name: 'Das Mutterschiff', kurz: 'Schalte das größte Schiff der Borruk aus.', zeit: 280, radius: 135, ab: 2.2, plus: 70,
    *lauf(E) {
      const M = E.neu('mutter', E.p(0, -3, 34), { extra: { still: true } }); M.hp = 0; E.K.richte(M, E.p(1, 0, 0)); E.K.huelle = { m: M.m, boxen: [[0, -.6, 0, 12.6, 3.4, 33], [0, 4.6, 8, 5.4, 2.8, 17.5], [0, 0, -40, 6, 2.6, 11]] };
      for (const q of [[10, 1.1, -11], [10, 1.1, 23], [5, 3.6, -22], [-10, 1.1, 8]]) E.neu('geschuetz', E.v(...q), { an: M.m }); const G = [[9.5, 1.2, 6], [2.5, 7.8, 2], [4, 3.7, -27]].map(q => E.neu('generator', E.v(...q), { an: M.m })), C = E.neu('kern', E.v(0, -7.2, -14), { an: M.m }); C.sicher = true;
      let n = 5; E.immer = dt => { n -= dt; if (n < 0 && E.feinde() < 3) { n = 17; E.neu(Math.random() < .5 ? 'keiler' : 'splitter', E.K.punkt(M.m, 16, -1, 10)); } }; E.auftrag('Zerstöre die drei Schildgeneratoren', 'Generatoren', 3, 'generator'); E.sag('m9_1'); yield () => E.hat >= 1; E.sag('m9_2'); yield () => E.hat >= 3;
      C.sicher = false; E.auftrag('Triff den Kern unter dem Rumpf', 'Kern', () => C.lebt ? Math.ceil(C.hp / C.max * 100) + ' %' : 'aus'); E.sag('m9_3'); yield () => !C.lebt; E.immer = null; E.unverwundbar = true; E.zeig(M.p, 34); for (const d of [...E.K.dinge.filter(d => d.feind), ...E.alle('geschuetz')]) { E.K.knall(E.K.ort(d, E.v()).clone(), 1); E.K.weg(d); }
      for (let i = 0; i < 13; i++) { E.K.knall(E.K.punkt(M.m, s(-10, 12), s(-2, 6), s(-34, 30)), s(1.2, 2.6)); yield .22; } E.K.knall(M.p.clone(), 7); E.K.knall(E.K.punkt(M.m, 0, 0, 22), 5); E.K.knall(E.K.punkt(M.m, 0, 0, -24), 5); E.K.huelle = null; E.K.weg(M); yield 2.5;
    } },
  { id: 'm16', ort: 'erde', name: 'Die Schlacht um die Erde', haerte: .84, kurz: 'Zirr, Borruk und Quarin greifen gemeinsam an. Jetzt zählt es.', radius: 150, dritte: ['Schutzring der Erde über 50 Prozent', E => E.ring() >= .5],
    *lauf(E) {
      const atem = () => { for (const x of E.schutz) if (x.lebt) x.hp = Math.min(x.max, x.hp + 8); E.waffe.schild = Math.min(E.waffe.max, E.waffe.schild + 35); };
      erdwacht(E, 52); E.sag('x_quarin_2', 'm16_1'); yield 8; E.welle({ stecher: 3 }, wache(E)); yield 6; E.welle({ stecher: 2 }, wache(E)); yield ruhe(E); yield 1.2; E.welle({ brutschiff: 1, stecher: 2 }, wache(E)); yield ruhe(E); atem(); yield 2;
      E.sag('m16_2'); E.welle({ keiler: 2 }, wache(E)); yield 4; E.welle({ kreuzer: 1 }, wache(E)); yield ruhe(E); atem(); yield 2;
      E.sag('m16_3'); E.welle({ splitter: 2 }, wache(E)); yield 4; E.welle({ prisma: 1 }, wache(E)); yield ruhe(E); atem(); yield 2;
      E.sag('m16_4'); E.welle({ prisma: 1, brutschiff: 1 }, wache(E)); yield 6; E.welle({ keiler: 1, splitter: 1 }, wache(E)); yield ruhe(E); E.unverwundbar = true; yield 1.6; E.sag('x_quarin_3'); yield 7;
    } },
  { id: 'm10', ort: 'erde', name: 'Heimkehr', haerte: .6, kurz: 'Vertreibe die letzten Nachzügler und lande auf der Erde.', zeit: 190, landen: true,
    *lauf(E) {
      E.auftrag('Vertreibe die Nachzügler', 'Übrig', () => E.feinde()); E.sag('m10_1'); yield 1.5; E.welle({ stecher: 3 }); yield ruhe(E); yield 1; E.welle({ keiler: 2, stecher: 1 }); yield ruhe(E); yield 1; E.sag('m10_2'); E.welle({ splitter: 2, stecher: 2 }); yield ruhe(E);
    } },
  // Sonderkapitel im Triga-System. Es steht von Anfang an offen (frei) und zählt nicht zur Hauptgeschichte (sonder)
  { id: 'm21', ort: 'liora', name: 'Geleit für den Freibund', kurz: 'Zwei Transporter der Rebellen werden verfolgt. Bring sie in Sicherheit.', sonder: true, frei: true, haerte: .5, zeit: 200, radius: 125, kulisse: ['wachturm', 'sturmvogel'], danach: ['x_sena_2'], dritte: ['Beide Transporter fast unbeschädigt', E => E.schutz.every(x => x.hp >= 26)],
    *lauf(E) {
      const v = E.p(1, 0, 0).multiplyScalar(1.15), Tr = [[-44, -3, -6], [-53, 4, 7]].map(q => { const F = E.neu('kahn', E.p(...q), { v, extra: { still: true } }); E.K.richte(F, v); return { lebt: true, p: F.p, r: 3.3, hp: 40, d: F }; }); E.schutz = Tr; let getroffen = false;
      E.auftrag('Beschütze die Transporter', 'Transporter', () => Tr.map(x => Math.max(0, Math.round(x.hp / 40 * 100)) + ' %').join(' und ')); E.immer = () => { if (Tr.some(x => x.hp <= 0)) E.verloren('m21_verloren'); else if (!getroffen && Tr.some(x => x.hp < 33)) { getroffen = true; E.sag('m21_3'); } };
      E.sag('x_sena_1', 'm21_1'); yield 12; for (const [i, n] of [2, 2, 4, 4].entries()) { E.welle({ reifjaeger: n }, Tr[i % 2]); if (i === 1) E.sag('m21_2'); if (i === 2) E.sag('x_varn_1'); yield ruhe(E); yield 2; } for (const x of Tr) x.d.v.multiplyScalar(5); yield 3.5;
    } },
  { id: 'm22', ort: 'orun', name: 'Bomber über der Arche', kurz: 'Hammer-Bomber greifen das große Schiff der Rebellen an. Fang sie ab.', sonder: true, haerte: .6, zeit: 230, radius: 140, kulisse: ['sturmvogel'], danach: ['x_sena_4'], dritte: ['Arche über 60 Prozent', E => E.schutz.hp >= 54],
    *lauf(E) {
      const A = E.neu('arche', E.p(0, -6, 34), { extra: { still: true } }); E.K.richte(A, E.p(1, 0, 0)); E.K.huelle = { m: A.m, boxen: [...E.orte.arche.boxen, ...(E.orte.arche.hangarboxen || [])] }; E.schutz = { lebt: true, p: A.p, r: 13, hp: 90 }; let getroffen = false;
      E.auftrag('Fang die Bomber ab', 'Arche', () => Math.max(0, Math.round(E.schutz.hp / 90 * 100)) + ' %'); E.immer = () => { if (E.schutz.hp <= 0) E.verloren('m22_verloren'); else if (!getroffen && E.schutz.hp < 80) { getroffen = true; E.sag('m22_3'); } };
      E.sag('x_sena_3', 'm22_1'); yield 6; staffel(E, 4, E.K.punkt(A.m, E.orte.arche.hangar[0], E.orte.arche.hangar[1] - 3, E.orte.arche.hangar[2]), E.p(0, 16, 30)); yield 5;
      for (const [i, [h, r]] of [[2, 0], [2, 2], [3, 2], [4, 3]].entries()) { anflug(E, 'hammer', h, E.schutz, pm(), 104, { fern: 62, n: 9 }); /* Bomber schießen aus sicherer Entfernung auf die Arche */ if (r) E.welle({ reifjaeger: r }); if (i === 1) E.sag('m22_2'); yield ruhe(E); yield 2.5; }
    } },
  { id: 'm23', ort: 'karn', name: 'Der Brecher', kurz: 'Ein Schlachtschiff des Imperiums schickt die Bomber los. Schalte es aus.', sonder: true, haerte: .7, zeit: 300, radius: 150, plus: 150, kulisse: ['amboss'], danach: ['x_varn_3'],
    *lauf(E) {
      const O = E.orte.brecher, M = E.neu('brecher', E.p(0, -6, 60), { extra: { still: true } }); M.hp = 0; E.K.richte(M, E.p(1, 0, 0)); E.K.huelle = { m: M.m, boxen: O.boxen };
      for (const q of O.tuerme) E.neu('eisern_turm', E.v(q[0], q[1], q[2]), { an: M.m }); O.generatoren.map(q => E.neu('eisern_generator', E.v(q[0], q[1], q[2]), { an: M.m })); const C = E.neu('lanze', E.v(...O.kern), { an: M.m }); C.sicher = true;
      let n = 7; const nach = dt => { n -= dt; if (n < 0 && E.feinde() < 3) { n = 16; for (const x of [-1, 1]) E.neu('reifjaeger', E.K.punkt(M.m, O.hangar[0] + x * 3, O.hangar[1] - 4, O.hangar[2]), { v: E.K.punkt(M.m, x * 8, -14, 0).sub(E.K.punkt(M.m, 0, 0, 0)) }); } };
      E.immer = nach; E.auftrag('Zerstöre die drei Schildgeneratoren', 'Generatoren', 3, 'eisern_generator'); E.sag('m23_1'); yield () => E.hat >= 1; E.sag('x_varn_2'); yield () => E.hat >= 3;
      C.sicher = false; E.auftrag('Triff die Lanze zwischen den Rümpfen', 'Lanze', () => C.lebt ? Math.ceil(C.hp / C.max * 100) + ' %' : 'aus'); E.sag('m23_2');
      const S = lanzenstrahl(E, M, O); let uhr = 11, gewarnt = false; E.immer = dt => { nach(dt); uhr -= dt; if (uhr < 3.2 && uhr > 0) { S.laden(1 - uhr / 3.2); if (!gewarnt) { gewarnt = true; E.sag('m23_3'); } } else if (uhr <= 0) { S.feuer(Math.min(1, -uhr * 5) * Math.min(1, (2.2 + uhr) * 3)); if (S.trifft()) E.brand(34 * dt); if (uhr < -2.2) { uhr = 12; S.aus(); } } };
      yield () => !C.lebt; E.immer = null; S.aus(); E.unverwundbar = true; E.zeig(M.p, 40); for (const d of [...E.K.dinge.filter(d => d.feind), ...E.alle('eisern_turm')]) { E.K.knall(E.K.ort(d, E.v()).clone(), 1); E.K.weg(d); }
      for (let i = 0; i < 9; i++) { E.K.knall(E.K.punkt(M.m, s(-13, 13), s(-3, 9), s(-34, 52)), s(1.2, 2.4)); if (i % 3 === 0) E.K._flucht(E.K.punkt(M.m, s(-10, 10), 9, s(0, 40)), 2); yield .3; } E.K.huelle = null; M.v.copy(E.p(.5, -.3, .35)); M.dw = .03; M.dreh.set(.3, .1, 1).normalize(); yield 3.5;
    } },
  { id: 'm24', ort: 'fessel', name: 'Die Sternfessel', kurz: 'Die Kampfstation zielt auf Liora. Zerstöre die Kupplungen und befreie den gefangenen Stern.', sonder: true, haerte: .78, zeit: 150, radius: 200, weit: 185, kulisse: ['amboss', 'brecher'], danach: ['x_sena_6'], dritte: ['Noch über eine Minute Zeit', E => E.rest >= 60],
    *lauf(E) {
      const W = E.triga, O = E.orte.sternfessel, KU = O.kupplungen.map(q => { const d = E.neu('kupplung', E.v(q[0], q[1], q[2]), { an: W.station, rk: W.SK }); d.m.rotation.set(q[3], q[4], q[5]); d.m.updateWorldMatrix(true, false); return d; }), weg = () => KU.filter(d => !d.lebt).length;
      W.stern(true); W.kupplungen(false); E.rest = 190; E.auftrag('Zerstöre die drei Kupplungen', 'Strahl feuert in', () => E.uhrzeit(Math.max(0, E.rest))); let n = 9;
      E.immer = dt => { E.rest -= dt; W.laden(Math.max(0, 1 - E.rest / 190) ** 2 * .5); E.text = `Zerstöre die Kupplungen: ${weg()} von 3`; if (E.rest <= 0) { W.laden(1); E.verloren('m24_verloren'); } n -= dt; if (n < 0 && E.feinde() < 3) { n = 15; E.welle({ reifjaeger: 2 }); } };
      E.sag('x_sena_5', 'm24_1'); staffel(E, 4, E.p(-12, 6, -58), E.p(0, 26, 40)); yield () => weg() >= 1; E.sag('m24_2'); yield () => weg() >= 2; E.sag('m24_3'); yield () => weg() >= 3;
      E.immer = null; E.unverwundbar = true; E.zeig(E.planet.p, E.o.r * 1.15); E.sag('m24_4', 'x_varn_4'); W.laden(0); for (const d of E.K.dinge.filter(d => d.feind)) { E.K.knall(d.p.clone(), 1); E.K.weg(d); }
      const mitte = E.K.punkt(W.station, 0, 0, 0); for (let i = 0; i < 26; i++) { W.ausbruch(i / 25); if (i % 2 === 0) E.K.knall(mitte.clone().add(E.p(s(-1, 1), s(-1, 1), s(-1, 1)).normalize().multiplyScalar(s(30, 80))), s(1.6, 3.4)); if (i % 6 === 0) E.K._flucht(mitte.clone().add(E.p(s(-60, 60), s(-60, 60), -20)), 2); yield .2; } yield 1.5;
    } },
];

// Dauerwache: endlose Wellen, es zählt der eigene Rekord
export const WACHE = { id: 'wache', ort: 'pluto', name: 'Dauerwache', kurz: 'Wie viele Wellen schaffst du?', endlos: true, radius: 120,
  *lauf(E) {
    E.welleNr = 0; E.auftrag('Halte durch', 'Welle', () => E.welleNr); E.sag('wache_1'); yield 2;
    while (true) { const w = ++E.welleNr; if (w > 1) { E.waffe.schild = Math.min(E.waffe.max, E.waffe.schild + 25); if (w % 3 === 1) E.sag('wache_2'); } E.K.schwer(Math.min(1.3, w * .075)); const art = ['stecher', 'keiler', 'splitter'][(w - 1) % 3], n = 2 + Math.floor(w * .45); E.welle(w % 5 === 0 ? { [['brutschiff', 'kreuzer', 'prisma'][(w / 5 - 1) % 3]]: 1 + (w > 15), stecher: Math.min(4, Math.floor(w / 4)) } : { [art]: Math.min(6, art === 'stecher' ? n + 1 : n - 1 || 1), ...(w > 5 && art !== 'stecher' ? { stecher: 2 } : {}) }); if (w % 4 === 0) for (let i = 0; i < 4; i++) E.neu('mine', E.p(s(-24, 24), s(-10, 10), s(-20, 24))); yield () => !E.feinde(); yield 2.5; }
  } };

// Funksprüche unterwegs
export const BEGEGNUNGEN = [
  { id: 'b1', begegnung: true, name: 'Notruf', ruf: 'b1_ruf', *lauf(E) { const v = E.p(1, 0, .2).normalize().multiplyScalar(1.2), F = E.neu('frachter', E.p(-10, -4, 12), { v, extra: { still: true } }); F.hp = 0; E.K.richte(F, v); E.schutz = { lebt: true, p: F.p, r: 3.4, hp: 99 }; E.auftrag('Hilf dem Frachter', 'Übrig', () => E.feinde()); yield .5; E.welle({ keiler: 1, stecher: 2 }, F); yield () => !E.feinde(); E.sag('b_danke'); yield 1.5; } },
  { id: 'b2', begegnung: true, name: 'Kapseln in Not', ruf: 'b2_ruf', *lauf(E) { for (const q of [[-14, 5, -8], [10, -6, 8], [22, 8, 26]]) E.neu('kapsel', E.p(...q)); E.auftrag('Sammle die Kapseln ein', 'Kapseln', 3, 'kapsel'); yield () => E.hat >= 2; E.welle({ stecher: 2 }); yield () => E.hat >= 3 && !E.feinde(); E.sag('b_danke'); yield 1.5; } },
  { id: 'b3', begegnung: true, name: 'Kristallfund', ruf: 'b3_ruf', *lauf(E) { for (let i = 0; i < 9; i++) E.neu('kristall', E.p(Math.sin(i * .7) * 14, Math.cos(i * .8) * 8, -22 + i * 6), { extra: { nr: i } }); for (let i = 0; i < 10; i++) E.neu('fels', E.p(s(-30, 30), pm() * s(12, 24), s(-20, 34)), { gr: s(1, 3), hp: 4, extra: { neben: true } }); E.auftrag('Sammle die Kristalle', 'Kristalle', 9, 'kristall'); yield () => E.hat >= 9; yield .8; } },
];
