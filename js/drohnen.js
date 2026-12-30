// Begleitdrohnen: kleine Helfer, die aus der Rückenbucht der Aurora starten. Drei Aufgaben: Angriff, Schutz, Sammeln.
// Dazu das Modell der Erkundungsdrohne. Vorne ist -Z.
import * as T from '../lib/three-r187.js';
import { baukasten } from './kampf.js';
import { GLANZ, zufall } from './welt.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), OBEN = V(0, 1, 0), HP = Math.PI / 2;
const zyl = (a, b, l, n = 18) => new T.CylinderGeometry(a, b, l, n), kiste = (a, b, c) => new T.BoxGeometry(a, b, c), ring = (r, d, n = 32) => new T.TorusGeometry(r, d, 10, n);

let stoffe = null;
export function werkstoffe(env) { // einmal für alle Drohnen, auch für die am Schiff angedockten
  if (stoffe) return stoffe; const st = o => new T.MeshStandardMaterial({ envMap: env, envMapIntensity: 1, ...o }), li = (r, g, b) => new T.MeshBasicMaterial({ color: new T.Color(r, g, b) });
  return stoffe = { weiss: st({ color: 0xc9ccd0, roughness: .5, metalness: .25 }), dunkel: st({ color: 0x24272c, roughness: .5, metalness: .7 }), stahl: st({ color: 0x8d939b, roughness: .32, metalness: .9 }), gold: st({ color: 0xb8863a, roughness: .38, metalness: .85 }), solar: st({ color: 0x16244a, roughness: .22, metalness: .7, side: T.DoubleSide }), kupfer: st({ color: 0xa4532e, roughness: .5, metalness: .4 }), glas: st({ color: 0x07090c, roughness: .05, metalness: .4, envMapIntensity: 1.8 }), auge: li(.5, 2.6, 1.5), schub: li(.7, 2.1, 3.6), warm: li(3.2, 2.5, 1.5) };
}
const netze = (k, ziel = new T.Group()) => { for (const [g, m] of k.fertig()) { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; ziel.add(x); } return ziel; };

// Begleitdrohne: flacher Keil mit zwei Ringtriebwerken und Klappflügeln, Länge etwa 1
let begleiterNetz = null;
export function baueBegleiter(env) {
  const M = werkstoffe(env); if (!begleiterNetz) {
    const k = baukasten(); k.add(M.weiss, new T.ConeGeometry(.17, .62, 6), 0, 0, -.22, -HP, 0, 0, [1, 1, .55]).add(M.weiss, kiste(.28, .13, .40), 0, 0, .27).add(M.dunkel, kiste(.20, .05, .52), 0, .07, .12).add(M.kupfer, kiste(.285, .134, .05), 0, 0, .20).add(M.dunkel, kiste(.10, .05, .16), 0, -.075, -.16).add(M.auge, new T.SphereGeometry(.036, 14, 10), 0, .055, -.26).add(M.auge, kiste(.012, .012, .30), 0, .10, .14);
    for (const s of [-1, 1]) k.add(M.weiss, kiste(.22, .022, .26), s * .24, .01, .20, 0, s * .35, -s * .10).add(M.stahl, ring(.10, .022), s * .40, -.01, .22).add(M.dunkel, zyl(.092, .092, .10, 20), s * .40, -.01, .24, HP).add(M.schub, new T.CircleGeometry(.074, 20), s * .40, -.01, .296).add(M.stahl, zyl(.014, .014, .34, 8), s * .12, -.035, -.30, HP).add(M.auge, kiste(.016, .016, .06), s * .505, -.01, .22);
    begleiterNetz = k.fertig(); }
  const g = new T.Group(); for (const [a, m] of begleiterNetz) { const x = new T.Mesh(a, m); x.castShadow = true; g.add(x); } return g;
}
// Erkundungsdrohne: Goldfolie, Schüsselantenne, Solarflügel und Kamerakopf, Spannweite etwa 2
export function baueSonde(env) {
  const M = werkstoffe(env), g = new T.Group(), k = baukasten(); k.add(M.gold, zyl(.30, .34, .52, 8), 0, 0, .05, HP, .39).add(M.dunkel, zyl(.345, .345, .05, 8), 0, 0, -.16, HP, .39).add(M.dunkel, zyl(.31, .26, .10, 8), 0, 0, .36, HP, .39).add(M.weiss, new T.SphereGeometry(.34, 32, 10, 0, 6.2832, 0, .95), 0, .10, .10, 0, 0, 0, [1, -.55, 1]).add(M.stahl, zyl(.012, .012, .26, 8), 0, .33, .10).add(M.dunkel, new T.SphereGeometry(.035, 12, 8), 0, .46, .10);
  for (const s of [-1, 1]) { k.add(M.stahl, zyl(.016, .016, .30, 8), s * .42, 0, .05, 0, 0, HP); for (let i = 0; i < 3; i++) k.add(M.solar, kiste(.24, .012, .46), s * (.62 + i * .26), 0, .05).add(M.stahl, kiste(.012, .018, .47), s * (.75 + i * .26), 0, .05); k.add(M.dunkel, zyl(.05, .075, .14, 16), s * .17, -.08, .44, -HP).add(M.schub, new T.CircleGeometry(.055, 18), s * .17, -.08, .512).add(M.auge, new T.SphereGeometry(.02, 10, 8), s * 1.29, 0, -.16); }
  netze(k, g); const kopf = new T.Group(), q = baukasten(); q.add(M.weiss, kiste(.22, .15, .17), 0, 0, 0).add(M.dunkel, zyl(.055, .06, .09, 20), -.05, 0, -.11, HP).add(M.glas, new T.CircleGeometry(.045, 20), -.05, 0, -.157, 0, Math.PI, 0).add(M.warm, new T.CircleGeometry(.022, 14), .065, .02, -.087, 0, Math.PI, 0); netze(q, kopf); kopf.position.set(0, -.20, -.22); g.add(kopf); g.kopf = kopf; g.antenne = null; return g;
}

export const ROLLEN = ['angriff', 'schutz', 'sammeln'];
export function baueFlotte(K, env, ton) { // fliegt im Gefecht K mit; K.g ist der Bezugspunkt
  const N = 4, a = V(), b = V(), c = V(), sp = V(), q = new T.Quaternion(), m4 = new T.Matrix4(), NULL = V();
  const D = Array.from({ length: N }, (_, i) => { const m = baueBegleiter(env); m.visible = false; K.g.add(m); const h = new T.Sprite(new T.SpriteMaterial({ map: GLANZ.t, color: new T.Color(.20, .62, 1.1), blending: T.AdditiveBlending, transparent: true, depthWrite: false })); h.position.set(0, 0, .42); h.scale.setScalar(1.1); m.add(h); return { i, m, p: m.position, v: V(), an: 0, t: 0, schuss: 0, fang: 0, last: null, ziel: null, w: i * 1.9 }; });
  // Abfangstrahl: kurzer heller Strich zwischen Drohne und Schuss
  const geo = zyl(.02, .02, 1, 6); geo.rotateX(HP); const strahlen = Array.from({ length: 6 }, () => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(.7, 3.2, 1.9), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; m.renderOrder = 5; K.g.add(m); return { m, t: 0 }; }); let si = 0;
  const strahl = (p, z) => { const s = strahlen[si = (si + 1) % 6]; s.t = .16; s.m.visible = true; s.m.position.copy(p).add(z).multiplyScalar(.5); m4.lookAt(p, z, OBEN); s.m.quaternion.setFromRotationMatrix(m4); s.m.scale.set(1, 1, Math.max(.01, p.distanceTo(z))); };
  const F = {
    zahl: 1, aussen: false, rolle: 'angriff', kraft: 1, D, geholt: 0, gefangen: 0,
    starten(pos, lage) { this.aussen = true; for (const d of D) { d.last = d.ziel = null; d.an = 0; d.t = -d.i * .28; d.m.visible = false; d.schuss = zufall(1, .4); d.fang = 0; } sp.copy(pos).sub(K.g.position); ton.spiel('drohne'); },
    heim() { if (!this.aussen) return; this.aussen = false; for (const d of D) if (d.last) { d.last.fest = false; d.last = null; } ton.spiel('vorbei'); },
    weg() { this.aussen = false; for (const d of D) { d.m.visible = false; d.an = 0; d.last = d.ziel = null; } for (const s of strahlen) { s.t = 0; s.m.visible = false; } }, // sofort eingepackt
    get drin() { return !this.aussen && !D.some(d => d.m.visible); }, get sichtbar() { return D.filter(d => d.m.visible).length; },
    laden(dt) { this.kraft = this.aussen ? Math.max(0, this.kraft - dt / 50) : Math.min(1, this.kraft + dt / 24); if (this.aussen && this.kraft <= 0) { this.heim(); return true; } return false; },
    schritt(dt, t, S, heile) {
      for (const s of strahlen) if (s.t > 0) { s.t -= dt; s.m.material.opacity = klemm(s.t / .16); if (s.t <= 0) s.m.visible = false; }
      if (this.drin) return; sp.copy(S.pos).sub(K.g.position); const vergeben = new Set(D.map(d => d.last).filter(Boolean));
      for (const d of D) {
        if (d.i >= this.zahl) { d.m.visible = false; continue; } d.t += dt; if (d.t < 0) continue;
        if (!d.m.visible) { if (!this.aussen) continue; d.m.visible = true; d.p.set(0, .07, .06).applyQuaternion(S.lage).add(sp); d.v.set((d.i % 2 ? 1 : -1) * 2.4, 4.2, -1).applyQuaternion(S.lage).add(S.flug); d.m.quaternion.copy(S.lage); }
        d.an = klemm(d.an + dt * (this.aussen ? 1.3 : 0)); // wächst beim Ausklappen
        // Wunschort je nach Aufgabe
        d.w += dt * 1.5; const platz = d.i * 6.2832 / Math.max(2, this.zahl) + d.w * (this.rolle === 'schutz' ? 1 : .22); b.set(Math.cos(platz) * 1.35, Math.sin(platz) * .62 + .22, .35 + Math.sin(platz * .7) * .4).applyQuaternion(S.lage).add(sp); let eile = 9, schau = null, tempo = 16;
        if (!this.aussen) { b.set(0, .06, .06).applyQuaternion(S.lage).add(sp); eile = 14; tempo = 40; const l = d.p.distanceTo(b); d.an = klemm(l / 1.6, .22, 1); if (l < .22 || d.t > 60) { d.m.visible = false; continue; } }
        else if (this.rolle === 'angriff') { if (!d.ziel?.lebt || d.wahl < t) { d.wahl = t + 1.6; d.ziel = this._ziel(d, S.vor); } const Z = d.ziel; if (Z) { K.ort(Z, a); schau = a.clone(); const w = d.w * .8 + d.i * 2.1, r = Z.ab ? Z.ab * .72 : 6.5 + Z.r; b.copy(a).add(c.set(Math.cos(w) * r, Math.sin(w * .7) * r * .5, Math.sin(w) * r)); tempo = 24; eile = 5; if ((d.schuss -= dt) < 0 && d.p.distanceTo(a) < 26) { d.schuss = zufall(.95, .6); const l = d.p.distanceTo(a); c.copy(a).addScaledVector(Z.v, l / 70).sub(d.p).normalize(); K.helferSchuss(d.p, c); ton.spiel('zapp', klemm(1.1 - d.p.distanceTo(sp) / 45, .1, 1)); } } }
        else if (this.rolle === 'sammeln') { if (d.last && (!d.last.lebt)) { d.last = null; this.geholt++; } if (d.last) { b.set(0, 0, 0).add(sp); tempo = 19; eile = 7; d.last.p.lerp(a.set(0, -.55, 0).add(d.p), Math.min(1, dt * 9)); if (d.p.distanceTo(sp) < 3.2) { d.last.fest = false; d.last.v.set(0, 0, 0); } }
          else { const Z = d.ziel?.lebt && !(vergeben.has(d.ziel)) ? d.ziel : d.ziel = this._fund(d, vergeben); if (Z) { b.copy(Z.p); schau = Z.p; tempo = 26; eile = 6; if (d.p.distanceTo(Z.p) < 1.1) { d.last = Z; Z.fest = true; vergeben.add(Z); ton.spiel('sammeln', 2); } } } }
        else { // Schutz: Schüsse abfangen, Schild stärken
          d.fang -= dt; if (d.fang <= 0) for (const s of K.ihreSchuesse) { if (s.t <= 0) continue; const l = Math.min(s.p.distanceTo(sp), ...K.schuetzlinge(S).map(z => s.p.distanceTo(z.p))); if (l > 7.5 || l < .5) continue; s.t = 0; d.fang = 1.25; this.gefangen++; strahl(d.p, s.p); K.funken.neu(s.p, V(), [1.2, 2.6, 1.8], .9, .22, 0, 2); ton.spiel('zapp', .8); break; } heile?.(dt * .7); }
        // Bewegung: gefedert, mit begrenztem Tempo relativ zum Schiff
        a.copy(b).sub(d.p); const l = a.length(); a.multiplyScalar(Math.min(tempo, l * eile) / (l || 1)); if (!d.ziel || this.rolle === 'schutz' || !this.aussen) a.addScaledVector(S.flug, S.mit ? 0 : klemm(1.4 - l / 30)); d.v.lerp(a, 1 - Math.exp(-dt * (this.aussen ? 4.5 : 9))); d.p.addScaledVector(d.v, dt);
        for (const o of D) if (o !== d && o.m.visible && this.aussen) { c.copy(d.p).sub(o.p); const k = c.lengthSq(); if (k < .5 && k > 1e-6) d.p.addScaledVector(c, dt * .8 / (k + .1)); }
        if (schau) c.copy(schau).sub(d.p); else c.copy(d.v).multiplyScalar(.15).add(S.vor); if (c.lengthSq() > 1e-6) { m4.lookAt(NULL, c, OBEN); q.setFromRotationMatrix(m4); d.m.quaternion.slerp(q, 1 - Math.exp(-dt * 6)); }
        d.m.scale.setScalar(.06 + .30 * d.an * d.an * (3 - 2 * d.an)); if (Math.random() < dt * 16) K.funken.neu(c.set(0, 0, .16).applyQuaternion(d.m.quaternion).add(d.p), V(), [.25, .75, 1.3], .13, .3, 0, -.2);
      }
    },
    _ziel(d, vor) { let best = null, w = 1e9; for (const Z of K.dinge) { if (!Z.hp || Z.sicher || Z.neben || Z.typ === 'mine' || Z.typ === 'boje' || Z.still) continue; K.ort(Z, a); let k = a.distanceTo(d.p) + a.distanceTo(sp) * .5; for (const o of D) if (o !== d && o.ziel === Z) k += 14; if (Z.feind) k -= 6; if (k < w) { w = k; best = Z; } } return best; },
    _fund(d, vergeben) { let best = null, w = 1e9; for (const Z of K.dinge) { if (!Z.sammeln || vergeben.has(Z) || D.some(o => o !== d && o.ziel === Z)) continue; const k = Z.p.distanceTo(d.p); if (k < w) { w = k; best = Z; } } return best; },
  };
  return F;
}
