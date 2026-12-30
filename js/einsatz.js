// Einsatz: führt eine Mission aus. Steuerung im Gefecht, Waffen, Schutzschild, Zielrahmen, Auswertung.
import * as T from '../lib/three-r187.js';
import { MISSIONEN, WACHE, BEGEGNUNGEN } from './missionen.js';
import { zufall } from './welt.js';
import { baueFlotte } from './drohnen.js';
import { fundSterne } from './funde.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), misch = (a, b, t) => a + (b - a) * t, weich = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, $ = i => document.getElementById(i), OBEN = V(0, 1, 0), uhrzeit = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export { MISSIONEN, WACHE };
const HAUPT = MISSIONEN.filter(m => !m.sonder); // die Missionen im Triga-System kamen später dazu und nennen ihre Schwierigkeit selbst
// st.sterne ist der laufende Durchgang, st.best behält die Sterne früherer Durchgänge: Zurücksetzen kostet nichts
export const missionsSterne = st => MISSIONEN.reduce((a, m) => a + Math.max(st.sterne[m.id] || 0, st.best[m.id] || 0), 0), sterneVon = st => missionsSterne(st) + Math.min(10, st.hilfe) + fundSterne(st);

export function baueEinsatz(c) { // c: Zugriff auf Spielzustand und Hilfen aus spiel.js
  const { K, z, st, pos, lage, flug, rede, ton, schieben } = c, vor = V(), a = V(), b = V(), e = new T.Euler(0, 0, 0, 'YXZ'), q = new T.Quaternion(), m4 = new T.Matrix4(), fw = V(), rt = V(), up = V(), mitte = V(); let lauf = null, warten = null, rahmen = [], hudUhr = 0, seite = 1, feuerT = 0, ruhe = 0, frei = 0, begegT = 50, angebot = null, fertigT = 0; const pech = {}; // Fehlversuche: danach trifft es den Schild weniger hart
  const flotte = K.flotte = baueFlotte(K, c.env, ton); let rollenT = 0;
  const heile = n => { if (!fertigT && waffe.schild > 0) waffe.schild = Math.min(waffe.max, waffe.schild + n); };
  const waffe = { schild: 100, max: 100, rak: 4, rakMax: 4, lade: 0, ruhe: 9, tief: 1 };
  const E = {
    K, waffe, flotte, orte: c.orte, triga: c.triga, aktiv: null, wartet: null, feuer: false, t: 0, hat: 0,
    v: V, pos, ton, uhrzeit, p: (r, u, f) => V().addScaledVector(rt, r).addScaledVector(up, u).addScaledVector(fw, f),
    // ---- Hilfen für die Drehbücher ----
    sag(...k) { rede(...k); }, ruf(id) { for (const i of ['kanone', 'rakete', 'drohne']) $(i).classList.toggle('ruft', i === id); }, neu: (t, p, o) => K.neu(t, p, o), alle: t => K.dinge.filter(d => d.typ === t), feinde: () => K.dinge.filter(d => d.feind).length,
    auftrag(text, name, soll, typ) { this.text = text; this.name = name; this.soll = soll; this.typ = typ; this.hat = 0; hudUhr = 0; ton.spiel('piep'); },
    welle(w, opfer, eifrig = 1) { ton.spiel('alarm'); const s = Math.random() < .5 ? -1 : 1; let i = 0; for (const [t, n] of Object.entries(w)) for (let k = 0; k < n; k++, i++) { const o = K.ort2(opfer) || V(), gr = K.ART[t].gross; K.neu(t, gr ? this.p(s * (k % 2 ? -62 : 62), zufall(14, -4), 14) : this.p(s * (26 + i * 5), zufall(16, -8), 26 + (i % 3) * 7).add(o), { extra: { opfer: opfer && (gr || i % 3 !== 2) ? { get lebt() { return opfer.lebt !== false; }, p: opfer.p } : null, eifrig } }); } },
    verloren(k) { if (!fertigT) this._ende(false, k); },
    // ---- Ausbau des Schiffs ----
    ausbau() { const A = st.ausbau; waffe.max = 100 + 30 * (A.schild || 0); waffe.pause = [6.5, 5.5, 4.5, 3.5][A.laden || 0]; waffe.fluss = [2.5, 4, 5.5, 7.5][A.laden || 0]; // Schild: Sekunden bis zum Aufladen, dann Punkte je Sekunde
      waffe.rakMax = 4 + 2 * (A.raketen || 0); waffe.stufe = 1 + (A.kanone || 0); waffe.takt = [.15, .15, .10][A.kanone || 0]; waffe.nach = 7 - 1.3 * (A.raketen || 0); waffe.fahrt = [1, 1.25, 1.5][A.antrieb || 0]; flotte.zahl = 1 + (A.drohnen || 0); c.schiff().ausbau(A); waffe.schild = Math.min(waffe.schild, waffe.max); c.schiff().raketen(waffe.rak); },
    voll() { waffe.schild = waffe.max; waffe.rak = waffe.rakMax; waffe.lade = 0; waffe.tief = 1; flotte.kraft = 1; c.schiff().raketen(waffe.rak); },
    // ---- Beginn und Ende ----
    nimm(m) { this.wartet = m; }, bereit(o) { return this.wartet && this.wartet.ort === o.id; },
    los(m = this.wartet, o = c.W().nach[m.ort]) {
      this.wartet = null; angebot = null; $('notruf').hidden = true; this.aktiv = m; this.o = o; this.t = 0; this.hat = 0; this.immer = this.schutz = null; this.verpasst = 0; this.leit = null; this.welleNr = 0; this.unverwundbar = false; fertigT = 0; ruhe = 0; this.zahl = 0; this.feuer = false; K.ohneTreffer = K.nachhilfe = 0;
      if (m.begegnung) { fw.set(0, 0, -1).applyQuaternion(lage); mitte.copy(pos).addScaledVector(fw, 46); } else { fw.copy(o.halt).negate(); mitte.copy(o.pos).addScaledVector(o.halt, m.weit ?? (o.id === 'saturn' || o.ringe ? o.r * 3.1 + 34 : Math.max(o.r > 1000 ? o.r * 1.5 : 0, o.r + o.r / (o.mal || 1) * ((m.ab || 1.6) - 1) + (m.plus || 34)))); }
      rt.crossVectors(fw, OBEN).normalize(); up.crossVectors(rt, fw); K.schwer(m.haerte ?? (HAUPT.includes(m) ? HAUPT.indexOf(m) / (HAUPT.length - 1) : m.begegnung ? Math.min(.8, Object.keys(st.sterne).length / MISSIONEN.length) : .2)); K.beginne(mitte); K.meldung = (t, d, n) => this._meldung(t, d, n); if (!m.begegnung) { K.planet = this.planet = { p: o.pos.clone().sub(mitte), r: o.kernR || o.r }; pos.copy(mitte).add(this.p(0, 3, -46)); }
      a.copy(fw); z.gier = Math.atan2(-a.x, -a.z); z.nick = Math.asin(klemm(a.y, -1, 1)); lage.setFromEuler(e.set(z.nick, z.gier, 0)); flug.copy(fw).multiplyScalar(8); z.tempo = 8; z.lx = z.ly = 0; z.art = 'einsatz'; this.voll(); document.body.classList.add('einsatz'); document.body.classList.toggle('ohnedrohnen', !!m.ohneDrohnen); this.rolle('angriff', true); $('hud').hidden = false; c.neuesBild(!m.begegnung); schieben(.55, true); lauf = m.lauf(this); warten = null; this._weiter(); this._hud(0);
    },
    _weiter() { const r = lauf.next(); if (r.done) this._ende(true); else warten = r.value; },
    _ende(gut, k) {
      if (fertigT) return; const m = this.aktiv; fertigT = .001; this.gut = gut; this.grund = gut ? null : k || null; this.feuer = false; lauf = null; this.immer = null; this.leit = null; flotte.heim(); this.unverwundbar = true; this.ruf('');
      if (m.endlos) { this.rekordNeu = this.zahl > (st.rekord?.punkte || 0); if (this.rekordNeu) st.rekord = { punkte: this.zahl, welle: this.welleNr }; c.merke(); rede(this.rekordNeu ? 'wache_rekord' : 'wache_ende'); return; }
      if (!gut) { pech[m.id] = (pech[m.id] || 0) + 1; ton.spiel('falsch'); rede(k || 'schild_leer', `p_${st.pilot}_mut`); return; }
      pech[m.id] = 0; ton.spiel('fanfare'); if (m.begegnung) { st.hilfe++; c.merke(); return; }
      this.kriterien = [['Mission geschafft', true], ['Schild nie unter 40 Prozent', waffe.tief >= .4], m.dritte ? [m.dritte[0], !!m.dritte[1](this)] : [`In ${uhrzeit(m.zeit * 1.25)} Minuten geschafft`, this.t <= m.zeit * 1.25]]; this.sterne = this.kriterien.filter(x => x[1]).length;
      if (m.landen) { rede(m.id + '_ok'); return; } this._werten(m); rede(m.id + '_ok', ...(m.danach || []));
    },
    _werten(m) { this.neuSterne = Math.max(0, this.sterne - Math.max(st.sterne[m.id] || 0, st.best[m.id] || 0)); st.sterne[m.id] = Math.max(st.sterne[m.id] || 0, this.sterne); c.merke(); },
    schluss() { // zurück in den freien Flug
      const m = this.aktiv, o = this.o; this.aktiv = null; fertigT = 0; lauf = null; K.ende(); document.body.classList.remove('einsatz', 'ohnedrohnen'); $('hud').hidden = true; $('treffer').style.opacity = 0; for (const r of rahmen) r.hidden = true; this.ruf(''); c.funkAus(); schieben(0, true); this.feuer = false; begegT = zufall(110, 65); c.zurueck(m, o);
    },
    gelandet() { const m = this.heim; if (!m) return false; this.heim = null; this.aktiv = m; this._werten(m); this.aktiv = null; rede('m10_ende'); setTimeout(() => c.bericht(m, true), 3200); return true; },
    abbrechen() { if (!this.aktiv) return; ton.still(); this.schluss(); rede('waehle'); },
    // ---- Treffer ----
    _meldung(t, d, n) {
      if (t === 'zerstoert') { if (d.feind || d.typ === 'boje' || d.typ === 'fels' && !d.neben) this.zahl++; if (d.typ === this.typ) this.hat++; if (d.last) K.neu('fracht', d.p.clone(), { v: d.v.clone().multiplyScalar(.1) }); if (d.teilt) for (const s of [-1, 1]) K.neu('fels', d.p.clone().addScaledVector(rt, s * 1.6), { gr: d.r * .5, hp: 2, v: d.v.clone().addScaledVector(rt, s * 1.1).addScaledVector(up, zufall(.7, -.7)) }); hudUhr = 0; }
      else if (t === 'gesammelt') { if (d.typ === this.typ) this.hat++; hudUhr = 0; } else if (t === 'frachter') { d.hp -= Math.max(.3, 1 - .25 * (pech[this.aktiv?.id] || 0)) * (n > 10 ? 3 : 1); hudUhr = 0; } /* Bomben treffen härter */ else { if (d?.typ === 'bombe') this.bomben++; this.schaden(t === 'getroffen' ? d?.n || 8 : d.typ === 'mine' ? 26 : d.typ === 'boje' ? 3 : d.neben ? 7 : 15, n); }
    },
    schaden(n, r) { if (this.unverwundbar) return; waffe.schild -= n * Math.max(.4, 1 - .22 * (pech[this.aktiv.id] || 0)); waffe.ruhe = 0; waffe.tief = Math.min(waffe.tief, waffe.schild / waffe.max); ton.spiel('schild'); K.schildTreffer(q.copy(lage).invert() && a.copy(r).applyQuaternion(q)); this.rot = 1; if (waffe.schild < waffe.max * .3 && !(this.warn > this.t)) { this.warn = this.t + 14; ton.spiel('alarm'); rede('schild_tief'); } if (waffe.schild <= 0) { waffe.schild = 0; this._ende(false); } },
    brand(n) { n *= 1.6; if (this.unverwundbar || fertigT) return; waffe.schild -= n; waffe.ruhe = 0; waffe.tief = Math.min(waffe.tief, waffe.schild / waffe.max); this.rot = Math.max(this.rot || 0, .45); if ((this.brandT = (this.brandT || 0) - n) < 0) { this.brandT = 5; K.schildTreffer(a.copy(pos).negate().normalize().applyQuaternion(q.copy(lage).invert()).clone()); ton.spiel('schild'); } if (waffe.schild <= 0) { waffe.schild = 0; this._ende(false); } }, // Sonnensturm
    // ---- Waffen, auch im freien Flug ----
    _feuern(dt) {
      feuerT -= dt; if (this.feuer && feuerT <= 0) { feuerT = waffe.takt; if (!K.an) this._freiAn(); frei = 7; K.feuer(pos, lage, vor, waffe.stufe, z.tempo); if ($('kanone').classList.contains('ruft') && ++this.probe > 8) this.ruf(''); }
      if (waffe.rak < waffe.rakMax) { waffe.lade += dt / waffe.nach; if (waffe.lade >= 1) { waffe.lade = 0; waffe.rak++; c.schiff().raketen(waffe.rak); hudUhr = 0; } }
    }, probe: 0, pech,
    // ---- Begleitdrohnen ----
    drohnen() { // starten oder zurückrufen
      if (z.art !== 'einsatz' && z.art !== 'frei' || fertigT || this.aktiv?.ohneDrohnen) return; if (flotte.aussen) { flotte.heim(); return; } if (flotte.kraft < .25 || !flotte.drin) { ton.spiel('falsch'); return; }
      if (!K.an) this._freiAn(); flotte.starten(pos, lage); if ($('drohne').classList.contains('ruft')) this.ruf(''); if (this.aktiv) { rollenT = 6; if (!(this.rolleGesagt > this.t)) { this.rolleGesagt = this.t + 40; if (!ton.spricht) rede('d_' + flotte.rolle); } } },
    rolle(r, still) { flotte.rolle = r; for (const D of flotte.D) { D.ziel = null; if (r !== 'sammeln' && D.last) { D.last.fest = false; D.last = null; } } for (const b of $('rollen').children) b.setAttribute('aria-pressed', b.dataset.r === r); if (!still) { ton.spiel('tipp'); if (z.art === 'einsatz') rede('d_' + r); } },
    _freiAn() { K.beginne(pos); K.meldung = null; },
    rakete() { if (z.art !== 'einsatz' && z.art !== 'frei' || fertigT) return; if (waffe.rak < 1) { ton.spiel('falsch'); return; } if (!K.an) this._freiAn(); frei = 9; vor.set(0, 0, -1).applyQuaternion(lage); let ziel = null; if (!this.aktiv) { const f = c.W().brockenZiel(vor); if (f) ziel = { fels: f, lebt: true, r: f.s, hp: 1, v: V() }; } if (K.rakete(pos, lage, seite *= -1, ziel)) { waffe.rak--; c.schiff().raketen(waffe.rak); if ($('rakete').classList.contains('ruft')) this.ruf(''); hudUhr = 0; } },
    freiSchritt(dt, t, naeh) { // Waffen beim freien Fliegen: das Gefecht fliegt mit dem Schiff mit, Ziele sind die losen Felsbrocken
      vor.set(0, 0, -1).applyQuaternion(lage); this._feuern(dt);
      if (K.an) { frei -= dt; K.g.position.addScaledVector(flug, dt); K.schritt(dt, t, { pos, lage, vor, flug, mit: true }); const W = c.W(); if (!flotte.drin) { frei = Math.max(frei, 1); this._brockenjagd(dt, W); } K.pruefe((p, r) => { a.copy(p).add(K.g.position).sub(pos); const f = W.brockenTreffer(a, r); if (!f) return false; K.knall(a.copy(f.q).add(pos).sub(K.g.position).clone(), klemm(f.s, .5, 2.6), true); f.weg = t + 40; f.s = 0; return true; }); if (frei <= 0 && !this.feuer) K.ende(); } flotte.laden(dt);
      if (angebot) { angebot.t -= dt; if (angebot.t < 0) { angebot = null; $('notruf').hidden = true; } } else if (z.tempo > 90 && naeh > 1200 && !this.wartet && !z.quiz && Object.keys(st.sterne).length) { begegT -= dt; if (begegT < 0 && !ton.spricht) this.melde(); }
    },
    _brockenjagd(dt, W) { if ((this.jagdT = (this.jagdT || 0) - dt) > 0 || !flotte.aussen) return; this.jagdT = .45; const f = W.brockenZiel(vor), d = flotte.D[this.jagdN = ((this.jagdN || 0) + 1) % flotte.zahl]; if (!f || !d.m.visible || f.q.length() > 75) return; a.copy(f.q).add(pos).sub(K.g.position).sub(d.p).normalize(); K.helferSchuss(d.p, a); ton.spiel('zapp', .7); },
    melde(i = Math.floor(Math.random() * 3)) { const m = BEGEGNUNGEN[i]; angebot = { m, t: 24 }; begegT = 90; $('notruf').textContent = i === 2 ? 'Kristalle ansteuern' : 'Hilfe leisten'; $('notruf').hidden = false; ton.spiel('alarm'); rede(m.ruf); },
    hilf() { if (!angebot || z.art !== 'frei') return; const m = angebot.m; ton.spiel('raus'); this.los(m, null); }, ruhig() { if (angebot) { angebot = null; $('notruf').hidden = true; } if (K.an && !this.aktiv) K.ende(); flotte.weg(); },
    // ---- Ein Bild weiter ----
    schritt(dt, t, jx, jy) {
      this.t += dt; vor.set(0, 0, -1).applyQuaternion(lage); const drin = !fertigT, m = this.aktiv;
      z.lx = misch(z.lx, jx, Math.min(1, dt * 3.4)); z.ly = misch(z.ly, jy, Math.min(1, dt * 3.4)); z.gier -= z.lx * 1.15 * dt; z.nick += z.ly * .95 * dt; ruhe = jx || jy ? 0 : ruhe + dt;
      // Zielhilfe: Wer nicht lenkt, wird zum nächsten Ziel hingedreht. Bei Gegnern nur grob, das letzte Stück zielt man selbst.
      // Klappt das lange nicht, hilft das Schiff nach und nach mehr mit. Zu weit draußen dreht es um.
      K.ohneTreffer = (K.ohneTreffer || 0) + dt; K.nachhilfe = misch(K.nachhilfe || 0, klemm((K.ohneTreffer - 15) / 20), Math.min(1, dt * 1.5));
      const Z = this.leit ? this.leit : K.ziel && !K.ziel.neben && K.ziel.typ !== 'mine' ? K.ziel : K.suche(vor, false), R = m.radius || 105; let nah = 1; a.copy(pos).sub(mitte); const raus = a.length() > R && a.dot(flug) > 0; if (raus) ruhe = 9; if (ruhe > .35 && (Z && drin || raus)) { raus ? b.copy(mitte) : K.ort(Z, b).add(K.g.position); b.sub(pos); const l = b.length(); b.divideScalar(l || 1); const schwer = !raus && Z.hp && !Z.sammeln && !Z.pflege && Z !== this.leit, frei = schwer ? misch(misch(.24, .10, K.nachhilfe), .02, weich(45, 60, K.ohneTreffer)) : 0, ab = Math.acos(klemm(b.dot(vor), -1, 1)), grob = schwer ? weich(frei, frei + .16, ab) : 1; if ((raus || l > 4) && grob > 0) { const d = ((Math.atan2(-b.x, -b.z) - z.gier + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI, k = raus ? 1.1 : (schwer ? .6 : .8) * grob; z.gier += klemm(d * 1.8, -k, k) * dt; z.nick += klemm((Math.asin(klemm(b.y, -1, 1)) - z.nick) * 1.8, -k, k) * dt; z.lx = misch(z.lx, klemm(-d, -.8, .8) * grob, Math.min(1, dt * 3)); } if (!raus && Z.ab) { if (l < Z.ab + 14) nah = klemm((l - Z.ab) / 9, .05, 1); } else if (!raus && Z.hp && l < 14 + Z.r) nah = klemm((l - Z.r * 2 - (Z.m.parent === K.g ? 6 : 15)) / 9, .05, 1); if (!raus && Z.sammeln && l < 18) nah = klemm(b.dot(vor) * 1.6 - .5, .12, 1); if (!raus && Z.pflege && l < 22) nah = klemm((l - 4.5) / 14, .02, 1); if (!raus && Z.halt) nah = klemm((l - .6) / 12, 0, 1); }
      z.nick = klemm(z.nick, -1.3, 1.3); lage.setFromEuler(e.set(z.nick, z.gier, 0)); vor.set(0, 0, -1).applyQuaternion(lage); if (K.ziel?.lebt && K.ohneTreffer > 5) { const l = K.ort(K.ziel, a).add(K.g.position).sub(pos).length(); nah *= 1 - .75 * weich(5, 12, K.ohneTreffer) * weich(28, 13, l) * weich(.2, .7, Math.acos(klemm(a.dot(vor) / (l || 1), -1, 1))); } /* Wer eng um ein nahes Ziel kreist, wird langsamer und kommt so herum */ const boost = z.hebel > .86, soll = (boost ? 27 : 16 * z.hebel / .86) * Math.min(1.35, waffe.fahrt) * nah; z.tempo = misch(z.tempo, soll, Math.min(1, dt * 2)); z.gas = misch(z.gas, .1 + z.hebel * .9, Math.min(1, dt * 4)); flug.lerp(a.copy(vor).multiplyScalar(z.tempo), 1 - Math.exp(-dt * 3)); pos.addScaledVector(flug, dt);
      if (this.o) { a.copy(pos).sub(this.o.pos); const l = a.length(), min = (this.o.kernR || this.o.r) * 1.004 + 2.5; if (l < min) pos.copy(this.o.pos).addScaledVector(a, min / l); this.o.stoss?.(pos); if (this.o.stoss) for (const d of K.dinge) if (K.ART[d.typ]?.tempo) { a.copy(d.p).add(K.g.position); b.copy(a); this.o.stoss(a, d.r); d.p.add(a.sub(b)); } /* auch Jäger prallen am Bau ab */ } K.stosse(pos, .5);
      if (drin) this._feuern(dt); waffe.ruhe += dt; if (waffe.ruhe > waffe.pause && drin) waffe.schild = Math.min(waffe.max, waffe.schild + dt * waffe.fluss);
      K.schritt(dt, t, { pos, lage, vor, flug, verwundbar: drin && !this.unverwundbar, schutz: this.schutz, heile }); if (flotte.laden(dt)) hudUhr = 0; if (rollenT > 0) rollenT -= dt; const w = K.wucht; if (w > .05) c.ruettle(w);
      for (const d of K.dinge) if (d.pflege) { const l = d.p.distanceTo(a.copy(pos).sub(mitte)); if (l < 9) { d.pflege += dt / 3; if (Math.random() < dt * 30) K.funken.neu(d.p.clone().add(b.set(zufall(1.5, -1.5), zufall(1.5, -1.5), zufall(1.5, -1.5))), V(), [.3, 1.4, 2.2], .35, .5, 0, -.3); if (d.pflege >= 1) { d.pflege = 0; d.still = true; this.hat++; hudUhr = 0; ton.spiel('strom'); for (let i = 0; i < 24; i++) K.funken.neu(d.p.clone(), V(zufall(5, -5), zufall(5, -5), zufall(5, -5)), [.4, 1.7, 1.1], .5, .9, 0, 0, 1.5); } } else d.pflege = Math.max(.001, d.pflege - dt * .1); }
      if (drin) { this.immer?.(dt); if (!fertigT && lauf) { if (typeof warten === 'number') { warten -= dt; if (warten <= 0) this._weiter(); } else if (warten()) this._weiter(); } }
      else if (fertigT) { fertigT += dt; if (fertigT > (m.begegnung ? 1.2 : 3.4)) { fertigT = -1; if (m.begegnung) { this.schluss(); if (this.gut) c.bonus(); } else if (m.landen && this.gut) { this.heim = m; this.schluss(); c.heimweg(); } else c.bericht(m, this.gut); } else if (fertigT < 0) fertigT = -1; }
      if ((hudUhr -= dt) < 0 && this.aktiv) this._hud(.2); this.rot = Math.max(0, (this.rot || 0) - dt * 1.8); $('treffer').style.opacity = this.rot * .8;
    },
    _hud(n) { hudUhr = n; const m = this.aktiv, w = typeof this.soll === 'function' ? this.soll() : `${Math.min(this.hat, this.soll)} von ${this.soll}`; c.werte(m.name, [['Auftrag', this.text], [this.name, String(w)], m.endlos ? ['Abgeschossen', String(this.zahl)] : ['Zeit', uhrzeit(this.t)]]); },
    get draussen() { return !flotte.drin; },
    waffenBild() { const s = waffe.schild / waffe.max, y = $('schildb').style; y.width = s * 100 + '%'; y.background = s < .3 ? '#ff7a4d' : s < .6 ? '#ffc27a' : ''; $('schildz').textContent = Math.round(waffe.schild); if ($('rakz').textContent !== String(waffe.rak)) $('rakz').textContent = waffe.rak; $('rakete').style.setProperty('--l', waffe.rak < waffe.rakMax ? waffe.lade : 1); $('rakete').classList.toggle('leer', !waffe.rak);
      const D = $('drohne'); D.style.setProperty('--l', flotte.kraft); D.classList.toggle('leer', !flotte.aussen && flotte.kraft < .25); D.classList.toggle('an', flotte.aussen); const n = String(flotte.aussen ? flotte.sichtbar : flotte.zahl); if ($('drohz').textContent !== n) $('drohz').textContent = n; const zeig = !!this.aktiv && !this.aktiv.ohneDrohnen && (flotte.aussen || $('drohne').classList.contains('ruft')); if ($('rollen').hidden === zeig) $('rollen').hidden = !zeig; },
    dock() { if (this.drinnen !== flotte.drin) c.schiff().drohnen(this.drinnen = flotte.drin); },
    // Rahmen um Ziele, Pfeile am Rand für alles, was nicht im Bild ist
    anzeigen(kam) {
      const w = innerWidth, h = innerHeight, f = h / 2 / Math.tan(kam.fov * Math.PI / 360); let n = 0, rand = 0; this.waffenBild(); if (!this.aktiv || fertigT) { for (const r of rahmen) r.hidden = true; return; } const Z = K.ziel || K.suche(vor, false), scharf = K.imVisier(pos, vor); $('visier').classList.toggle('scharf', scharf);
      for (const d of K.dinge) { if (d.still || d.neben && d !== Z && !d.schatten || !(d.hp && (!d.sicher || d.gross) || d.sammeln || d.pflege)) continue; if (n > 15) break; K.ort(d, a).add(K.g.position); const l = a.distanceTo(kam.position), px = (d.rahm || d.r) / l * f; a.project(kam); const vorn = a.z < 1, x = (a.x + 1) / 2 * w, y = (1 - a.y) / 2 * h, im = vorn && x > 0 && x < w && y > 0 && y < h; if (!im && (d.typ === 'mine' || d.neben || rand > 4)) continue;
        const r = rahmen[n] ||= (() => { const i = document.createElement('div'); i.innerHTML = '<b></b><i></i><svg viewBox="0 0 40 40"><path d="M20 6 33 30 20 24 7 30Z"/></svg>'; $('ziele').append(i); return i; })(); n++; r.hidden = false; const art = d.feind || d.typ === 'geschuetz' || d.typ === 'eisern_turm' ? 'feind' : d.sammeln || d.pflege || d.schatten ? 'gut' : ''; r.className = `${art} ${im ? '' : 'rand'} ${d === Z ? 'fest' : ''} ${d === Z && scharf ? 'scharf' : ''}`;
        if (im) { const s = klemm(px * 2.5, 34, d.gross ? Math.min(w, h) * .62 : 260); r.style.width = r.style.height = s + 'px'; r.style.transform = `translate(${x - s / 2}px,${y - s / 2}px)`; r.children[0].textContent = d.schatten ? 'Schatten' : d.gross ? d.sicher ? 'Schild an' : d.gross : d === Z ? `${Math.round(d.pflege > .002 ? d.pflege * 100 : l * 10)} ${d.pflege > .002 ? '%' : 'm'}` : ''; r.children[1].style.width = (d.gross || d === Z) && d.hp && d.hp < d.max && !d.schatten ? d.hp / d.max * 100 + '%' : 0; }
        else { rand++; let ax = a.x, ay = a.y; if (!vorn) { ax = -ax; ay = -ay; } const g = Math.atan2(ay * h, ax * w); r.style.width = r.style.height = '0px'; r.style.transform = `translate(${w / 2 + Math.cos(g) * w * .27}px,${h / 2 - Math.sin(g) * h * .27}px) rotate(${Math.PI / 2 - g}rad)`; r.children[0].textContent = ''; r.children[1].style.width = 0; } }
      for (; n < rahmen.length; n++) rahmen[n].hidden = true;
    },
  };
  return E;
}
