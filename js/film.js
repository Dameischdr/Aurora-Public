// Kurze Filme vor und nach jeder Mission. Der Vorspann zeigt, worum es geht und wer angreift, der Abspann, was gerettet wurde oder verloren ging.
// Ein Film ist eine Liste von Einstellungen: { d: Sekunden, blick(k, t, P, B): setzt Kameraort P und Blickpunkt B im Weltraum und liefert den Bildwinkel, an(), lauf(dt, t, k), h, p: Schrift }.
// Das Spiel läuft dabei weiter, nur die Kamera gehört dem Film. Die normale Kamera wird davor gerechnet; am Ende des Vorspanns geht der Film weich in sie über.
import * as T from '../lib/three-r187.js';
import { zufall } from './welt.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); }, misch = (a, b, t) => a + (b - a) * t, $ = i => document.getElementById(i), OBEN = V(0, 1, 0);

// Je Mission: g = wer angreift (nur für den Film gebaut), zeig = welche Dinge im ersten Bild stehen, chef = großes Schiff, ja/nein = Zeile im Abspann. Ohne zeig: was beschützt wird, sonst der Planet.
const RING = 'Der Schutzring der Erde ist gefallen.', FILM = {
  m1: { zeig: 'boje', ja: 'Alle Bojen getroffen.' },
  m2: { g: [['fels', 4]], ja: 'Die Erde ist heil geblieben.', nein: 'Zu viele Brocken sind durchgekommen.', einschlag: true },
  m3: { zeig: 'satellit', g: [['stecher', 4]], ja: 'Die Marssatelliten senden wieder.' },
  m4: { zeig: 'kapsel', ja: 'Fünf Rettungskapseln sind an Bord.' },
  m14: { g: [['brutschiff', 1], ['stecher', 4]], ja: 'Der Schutzring der Erde steht.', nein: RING },
  m5: { zeig: 'kristall', ja: 'Alle 14 Kristalle sind an Bord.' },
  m11: { g: [['stecher', 4]], ja: 'Die Wetterstationen sind gerettet.', nein: 'Zu viele Stationen wurden zerstört.' },
  m18: { zeig: 'asche', g: [['stecher', 3]], ja: 'Die Asche und der fremde Sender sind an Bord.' },
  m6: { g: [['keiler', 3]], ja: 'Der Frachter fliegt sicher weiter.', nein: 'Der Frachter muss umkehren.' },
  m7: { g: [['keiler', 3]], ja: 'Alle Container sind zurück.' },
  m15: { g: [['kreuzer', 1], ['keiler', 2]], ja: 'Der Kreuzer ist besiegt, die Erde ist sicher.', nein: RING },
  m12: { zeig: 'kapsel', ja: 'Alle neun Datenkapseln sind gerettet.' },
  m8: { zeig: 'satellit', g: [['splitter', 3]], ja: 'Alle vier Sonden senden wieder.' },
  m9: { chef: 'mutter', ja: 'Das Mutterschiff ist zerstört.' },
  m16: { g: [['brutschiff', 1], ['kreuzer', 1], ['prisma', 1]], ja: 'Die Erde ist gerettet.', nein: RING },
  m10: { g: [['stecher', 3], ['keiler', 1]], ja: 'Der Weg nach Hause ist frei.' },
  m21: { g: [['reifjaeger', 4]], ja: 'Beide Transporter sind in Sicherheit.', nein: 'Die Transporter mussten umkehren.' },
  m22: { g: [['hammer', 4]], ja: 'Die Arche ist gerettet.', nein: 'Die Arche ist schwer beschädigt.' },
  m23: { chef: 'brecher', ja: 'Der Brecher treibt ohne Antrieb davon.' },
  m24: { station: true, g: [['reifjaeger', 3]], ja: 'Der Stern ist frei.', nein: 'Die Sternfessel hat ihren Strahl abgefeuert.' },
  wache: { g: [['stecher', 2], ['keiler', 2], ['splitter', 2]] },
};
const RAUCH = { stecher: [.35, 1.5, .4], brutschiff: [.35, 1.5, .4], keiler: [1.5, .5, .14], kreuzer: [1.5, .5, .14], splitter: [.8, .4, 1.7], prisma: [.8, .4, 1.7], reifjaeger: [1.7, .28, .22], hammer: [1.7, .28, .22] }, GROSS = { brutschiff: 7, kreuzer: 13, prisma: 6 };

export function baueFilm(c) { // c: K (Gefecht), ton, pos, lage, ruhig
  const { K, ton, pos, lage } = c, P = V(), B = V(), a = V(), b = V(), q = new T.Quaternion(), m4 = new T.Matrix4(), box = new T.Box3(), gesehen = new Set(); let l = [], i = 0, t = 0, wer = [], danach = null, s = null, zieh = false;
  const dran = () => window.pruefung && !window.mitFilm, welt = p => p.clone().add(K.g.position), eng = kam => 1 / Math.min(1, kam?.aspect || innerWidth / innerHeight);
  // Schauspieler: Schiffe, die nur im Film mitfliegen
  const spieler = (typ, p, v, gr = 1) => { const m = K.bau(typ); m.scale.setScalar(gr); m.position.copy(p); K.g.add(m); if (typ !== 'fels') K.richte({ m }, v); wer.push({ m, v, typ, s: zufall(6.28), y: p.clone() }); return m; };
  const leer = () => { for (const x of wer) K.g.remove(x.m); wer = []; };
  const mass = d => { box.setFromObject(d.m); const m = box.getCenter(V()); return { m, r: Math.max(1.2, box.getSize(a).length() / 2) }; }; // Mitte im Weltraum und Halbmesser
  // Kreisfahrt um einen Punkt. m darf eine Funktion sein, dann fährt die Kamera mit
  const kreis = (m, r, d, o = {}) => { const w0 = o.w ?? zufall(.7, .35) * (Math.random() < .5 ? -1 : 1), dw = o.dw ?? -Math.sign(w0) * .45, f = o.f || 40, vorn = o.vorn || V(0, 0, 1), re = V().crossVectors(OBEN, vorn).normalize(), D = r / Math.tan(f * Math.PI / 360) * (o.nah || 1.05) * Math.min(1.7, eng());
    return { d, h: o.h, p: o.p, an: o.an, lauf: o.lauf, blick(k, t, P, B) { const M = typeof m === 'function' ? m() : m, w = w0 + dw * k, n = o.n ?? .26, e = D * misch(1.12, .94, weich(0, 1, k)); P.copy(M).addScaledVector(vorn, Math.cos(w) * Math.cos(n) * e).addScaledVector(re, Math.sin(w) * Math.cos(n) * e); P.y += Math.sin(n) * e; B.copy(M); if (o.boden) P.y = Math.max(P.y, o.boden(P.x, P.z)); return f; } }; };
  // Einmal um die Aurora herum und hinter ihr ankommen
  const zumSchiff = (d, o = {}) => { let sg = 0; return { d, h: o.h, p: o.p, weich: true, blick(k, t, P, B) { if (!sg) { a.copy(pos).normalize(); const hell = x => -V(-Math.sin(x), 0, -Math.cos(x)).applyQuaternion(lage).dot(a); sg = hell(2.1) < hell(-2.1) ? 1 : -1; } /* auf der Seite herum, auf der die Sonne nicht blendet */ const w = sg * misch(2.5, 0, weich(0, .86, k)), R = misch(2.3, 3.6, k) * Math.min(1.5, eng()); P.set(Math.sin(w) * R, misch(.25, .75, k), Math.cos(w) * R).applyQuaternion(lage).add(pos); B.copy(pos); return 42; } }; };
  // Die Aurora kommt auf die Kamera zu, rollt einmal um sich selbst und zieht vorbei
  const vorbei = (d, o = {}) => { const ort = V(); return { d, h: o.h, p: o.p, an() { a.set(0, 0, -1).applyQuaternion(lage); b.crossVectors(a, OBEN).normalize(); ort.copy(pos).addScaledVector(a, 15).addScaledVector(b, 1.15); ort.y += .35; F.tempo = 10; ton.spiel('boost'); o.an?.(); }, lauf(dt, t, k) { F.roll = c.ruhig ? 0 : weich(.12, .62, k) * 6.28319; o.lauf?.(dt, t, k); }, blick(k, t, P, B) { P.copy(ort); B.copy(pos); return misch(17, 48, weich(.02, .52, k)); } }; };
  const funken = (p, n, f, gr, leben, wachs = 1) => { for (let i = 0; i < n; i++) K.funken.neu(p.clone().add(V(zufall(1, -1), zufall(1, -1), zufall(1, -1)).multiplyScalar(gr * .6)), V(zufall(2, -2), zufall(2, -2), zufall(2, -2)), f, gr * zufall(1, .4), leben * zufall(1.2, .6), f[0] > 1 ? .05 : .4, wachs, .6); };

  // Angreifer: fliegen in Formation dicht an der Kamera vorbei auf ihr Ziel zu
  function angriff(E, G, ziel, d, o = {}) {
    const s = Math.random() < .5 ? -1 : 1, start = E.p(s * 74, 13, 30), v = ziel.clone().sub(start).normalize(), quer = V().crossVectors(v, OBEN).normalize(), gross = G.some(([x]) => GROSS[x]), tempo = gross ? 10 : 19, ort = V(), kopf = V(); let erster = null;
    return { d, h: o.h, p: o.p, an() { let n = 0; for (const [typ, zahl] of G) for (let i = 0; i < zahl; i++, n++) { const R = GROSS[typ] || (typ === 'fels' ? 2.4 : 1.6), p = start.clone().addScaledVector(quer, (gross ? 4 - n * 14 : (i - (zahl - 1) / 2) * 4.2 + (n - i) * 1.4)).addScaledVector(v, -Math.abs(i - (zahl - 1) / 2) * 3.2 - (n - i) * 3.4 - (GROSS[typ] ? 5 : 0)); p.y += Math.sin(n * 2.4) * 1.6; const m = spieler(typ, p, v.clone().multiplyScalar(tempo), typ === 'fels' ? zufall(2.4, 1.5) : typ === 'stecher' ? .9 : typ === 'keiler' ? 1.1 : 1); erster ||= m; }
      ort.copy(start).addScaledVector(v, tempo * d * .5).addScaledVector(quer, gross ? 24 * Math.min(1.5, eng()) : 6.5).add(V(0, gross ? 4 : 1.6, 0)).add(K.g.position); kopf.copy(erster.position).add(K.g.position); ton.spiel('alarm'); },
      lauf(dt, t, k) { if (!this.zisch && k > .42) { this.zisch = true; ton.spiel('vorbei'); } }, blick(k, t, P, B) { P.copy(ort); kopf.lerp(a.copy(erster.position).add(K.g.position), .35); B.copy(kopf); return gross ? 50 : misch(34, 48, weich(.2, .55, k)); } };
  }
  // Langsam am Rumpf eines großen Schiffs entlang
  const rumpf = (M, r, d, o = {}) => ({ d, h: o.h, p: o.p, blick(k, t, P, B) { const e = Math.min(1.5, eng()); P.copy(K.punkt(M.m, r * .85 * e, r * misch(-.18, .34, k), r * misch(-1.45, -.35, weich(0, 1, k)) * e)).add(K.g.position); B.copy(K.punkt(M.m, 0, 0, r * misch(-.35, .1, k))).add(K.g.position); return 44; } });
  const weitblick = (E, d, o = {}) => ({ d, h: o.h, p: o.p, lauf: o.lauf, blick(k, t, P, B) { P.copy(E.p(misch(-22, -8, k), misch(15, 9, k), -64)).add(K.g.position); B.copy(E.p(6, 0, 60)).add(K.g.position); return 50; } });

  const F = {
    an: null, tempo: 6, roll: 0,
    spiele(art, liste, fertig) { if (dran() || !liste.length) { fertig?.(); return; } leer(); l = liste; i = -1; t = 0; danach = fertig || null; F.an = art; F.roll = 0; F.tempo = 6; F.t = 0; document.body.classList.add('film'); $('film').hidden = false; F._naechste(); },
    _naechste() { s = l[++i]; t = 0; if (!s) { F.schluss(); return; } s.an?.(); zieh = true; const T = $('filmtext'); if (s.h !== undefined) { T.firstElementChild.textContent = s.h || ''; T.lastElementChild.textContent = s.p || ''; T.classList.toggle('da', !!s.h); T.classList.toggle('schlecht', !!s.schlecht); } },
    schluss() { if (!F.an) return; F.an = null; s = null; leer(); F.roll = 0; document.body.classList.remove('film'); $('film').hidden = true; $('filmtext').classList.remove('da'); const f = danach; danach = null; f?.(); },
    aus() { danach = null; F.schluss(); }, // ohne Fortsetzung, zum Beispiel beim Abbrechen
    schritt(dt) { if (!F.an) return; t += dt; F.t += dt; s.lauf?.(dt, t, t / s.d); for (const x of wer) { x.m.position.addScaledVector(x.v, dt); if (x.typ === 'fels') { x.m.rotation.x += dt * .6; x.m.rotation.y += dt * .4; continue; } x.s += dt; x.m.position.y += Math.sin(x.s * 1.6) * .25 * dt; const R = GROSS[x.typ] || .8; if (Math.random() < dt * (GROSS[x.typ] ? 34 : 24)) K.funken.neu(V(zufall(.4, -.4), 0, R).applyQuaternion(x.m.quaternion).add(x.m.position), V(), RAUCH[x.typ] || [.5, 1.2, 2.2], GROSS[x.typ] ? 1.3 : .45, .5, 0, -.4); } if (t >= s.d) F._naechste(); },
    kamera(kam) { // kam steht schon so, wie das Spiel sie haben will
      if (!F.an || !s) return; const k = klemm(t / s.d), f = s.blick(k, t, P, B); m4.lookAt(P, B, OBEN); q.setFromRotationMatrix(m4); const m = s.weich ? weich(s.d - 1.1, s.d, t) : 0; kam.position.lerp(P, 1 - m); kam.quaternion.slerp(q, 1 - m); kam.fov = misch(f, kam.fov, m); kam.updateProjectionMatrix(); zieh = false; },
    // ---- Gefecht ----
    vor(E, m) {
      const X = FILM[m.id] || {}, L = [], kurz = gesehen.has(m.id), T1 = { h: m.name, p: m.kurz }, vorn = E.p(0, 0, -1); gesehen.add(m.id); let ziel = E.p(0, 0, 10);
      const S = [].concat(E.schutz || []), dinge = X.zeig ? E.alle(X.zeig) : S.map(x => x.d || K.dinge.find(d => d.p === x.p)).filter(Boolean);
      if (X.chef) { const M = E.alle(X.chef)[0]; L.push(rumpf(M, mass(M).r, kurz ? 2.4 : 4.6, T1)); }
      else if (X.station) { const M = welt(E.planet.p), ku = E.alle('kupplung')[0]; L.push(kreis(M, E.o.r * 1.05, kurz ? 2.2 : 3.4, { ...T1, vorn, w: -.8, dw: .22, n: .16 })); if (!kurz && ku) { const g = mass(ku); L.push(kreis(g.m, g.r * 2.4, 2.4, { vorn, h: '' })); } }
      else if (dinge.length) { // ein einzelnes Stück groß ins Bild, bei mehreren eins aus der Mitte
        const M = dinge.map(mass), g = M.length === 1 ? M[0] : M.reduce((x, y) => x.m.distanceTo(welt(ziel)) < y.m.distanceTo(welt(ziel)) ? x : y), d0 = dinge[M.indexOf(g)], ab = g.m.clone().sub(welt(d0.p)); ziel = d0.p.clone(); L.push(kreis(() => welt(d0.p).add(ab), g.r * (g.r > 15 ? .8 : 1.5), kurz ? 2.2 : 3.4, { ...T1, vorn })); }
      else L.push(weitblick(E, kurz ? 2 : 3, T1));
      if (X.g && !kurz) L.push(angriff(E, X.g, X.einschlag ? E.p(-30, -4, 26) : ziel, X.g.some(([x]) => GROSS[x]) ? 4.2 : 3.4, dinge.length || X.station ? { h: '' } : {}));
      const z = zumSchiff(kurz ? 1.7 : 2.4); z.h = ''; L.push(z); F.spiele('vor', L);
    },
    // Kameraschwenk um ein untergehendes großes Schiff, während das Drehbuch weiterläuft
    zeig(m, r) { F.spiele('zeig', [kreis(m, r, 30, { dw: .9, n: .2, vorn: a.copy(pos).sub(m).setY(0).normalize().clone(), h: '' })]); },
    nach(E, m, gut, fertig) {
      const X = FILM[m.id] || {}, L = [], vorn = E.p(0, 0, -1), S = [].concat(E.schutz || []), ja = X.ja || (m.endlos ? `${E.zahl} Angreifer vertrieben.` : ''), T1 = gut ? { h: 'Geschafft', p: ja } : { h: m.endlos ? 'Wache beendet' : 'Nicht geschafft', p: m.endlos ? ja : E.grund && X.nein || 'Der Schutzschild ist leer. Die Aurora zieht sich zurück.' };
      if (gut) {
        const x = S.find(x => x.lebt !== false), d = x && (x.d || K.dinge.find(d => d.p === x.p)) || (X.zeig === 'satellit' && E.alle('satellit')[0]);
        if (d && d.m.parent) { const g = mass(d), ab = g.m.clone().sub(welt(d.p)); L.push(kreis(() => welt(d.p).add(ab), g.r * (g.r > 15 ? .85 : 1.7), 3.4, { ...T1, vorn, an: () => ton.spiel('strom') })); } else if (X.einschlag) L.push(weitblick(E, 3, T1));
        L.push(vorbei(3.4, L.length ? {} : T1));
      } else if (E.grund && !m.endlos) { // was verloren ging: Treffer, Rauch, die Besatzung steigt aus
        const x = S.find(x => x.hp <= 0) || S[0], n = { t: 0 }; let d = x && (x.d || K.dinge.find(d => d.p === x.p)); if (d && !d.m.parent) d = null;
        if (X.einschlag || X.station) { const M = welt(E.planet.p), R = E.planet.r; X.station ? L.push(kreis(M, E.o.r * 1.1, 4, { ...T1, vorn, w: -.9, dw: .3, an: () => E.triga.laden(1) })) : L.push({ ...weitblick(E, 3.8, T1), lauf(dt) { if ((n.t -= dt) < 0) { n.t = .32; const r = vorn.clone().add(V(zufall(.5, -.5), zufall(.5, -.5), zufall(.5, -.5))).normalize(); K.knall(E.planet.p.clone().addScaledVector(r, R * 1.002), zufall(5, 2.5)); } } }); }
        else if (x) { const g = d ? mass(d) : { m: welt(x.p), r: 6 }, ab = g.m.clone().sub(welt(x.p)), kist = d && K.huelle?.boxen; L.push(kreis(() => welt(x.p).add(ab), g.r * (g.r > 15 ? .85 : 1.6), 4.2, { ...T1, vorn, lauf(dt, t) {
          if ((n.t -= dt) < 0 && t < 3.4) { n.t = g.r > 15 ? zufall(.22, .1) : zufall(.42, .2); let p; if (kist) { const [u, v, w, A, B, C] = kist[Math.floor(Math.random() * kist.length)]; p = K.punkt(d.m, u + A * zufall(1, -1), v + B * zufall(1, -1), w + C * zufall(1, -1)); } else p = x.p.clone().add(V(zufall(1, -1), zufall(1, -1), zufall(1, -1)).multiplyScalar(g.r * .5)); K.knall(p, g.r > 15 ? zufall(5.5, 2.2) : zufall(1.8, .8)); funken(p, 7, [2.6, .85, .20], g.r > 15 ? 4.5 : 1.1, 1.5, 1.2); funken(p, 6, [.16, .14, .13], g.r > 15 ? 5 : 1.4, 3, 1.8); if (Math.random() < .4) K._flucht(p, 1); }
          if (d) { d.v.lerp(E.p(d.typ === 'arche' ? .4 : -2.4, -.5, 1.2), Math.min(1, dt)); d.m.rotateZ(dt * .05); } } })); }
        L.push({ ...zumSchiff(2.4), weich: false });
      } else { const w = zufall(1) * 6; let n = 0; const M = kreis(() => pos, 1.25, 4.4, { ...T1, w: .9, dw: -1.1, n: .22, vorn: a.set(0, 0, -1).applyQuaternion(lage).clone(), an() { F.tempo = m.endlos ? 8 : 4; }, lauf(dt, t) { if (m.endlos) return; F.roll = Math.sin(t * 1.3 + w) * .35; const p = pos.clone().sub(K.g.position); if (Math.random() < dt * 26) K.funken.neu(p.clone().add(V(zufall(.25, -.25), .1, .3).applyQuaternion(lage)), V(zufall(.4, -.4), .5, 0), [.10, .095, .09], .22, 2, .4, .5, .6); if ((n -= dt) < 0) { n = zufall(.8, .3); funken(p, 9, [2.6, 1.3, .4], .09, .5, 0); ton.spiel('zapp', .5); } } }); L.push(M); }
      if (!gut && !m.endlos) L[0].schlecht = true; F.spiele('nach', L, fertig);
    },
    // ---- Außeneinsatz, Rover, Kapsel: ein Motiv ----
    motiv(art, m, r, o = {}, fertig) { F.spiele(art, [kreis(m, r, o.d || 3.4, { f: 38, ...o })], fertig); },
  };
  const weg = e => { if (!F.an || F.t < .4) return; e?.preventDefault(); e?.stopPropagation(); if (F.an === 'zeig') return; F.schluss(); };
  $('filmweg').onclick = weg; addEventListener('keydown', e => { if (F.an && [' ', 'Escape', 'Enter'].includes(e.key)) weg(e); }, true); return F;
}
