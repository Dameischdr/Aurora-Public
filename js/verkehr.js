// Verkehr im Triga-System: Schiffe des Freibunds und des Eisernen Imperiums, die im freien Flug an ihren Orten zu sehen sind.
// Sie gehören zur Kulisse. Große Schiffe stehen still und lassen das eigene Schiff nicht durch, kleine fliegen Runden.
// An der Sternfessel fliegt stattdessen die Armada (armada.js): Flotten auf Patrouille, Staffeln starten und landen in den Großhangars.
import * as T from '../lib/three-r187.js';
import { baueArmada } from './armada.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), OBEN = V(0, 1, 0);
// Je Ort: fest = [Art, rechts, hoch, vor, Drehung, Größe], runde = [Art, Anzahl, Mitte rechts/hoch/vor, Halbmesser, Neigung, Tempo]. "vor" zeigt vom Haltepunkt zum Himmelskörper.
const PLAN = {
  liora: { fest: [['sturmvogel', -14, 18, 100, 2.5, 1], ['wachturm', 26, 7, 40, .4, 1.6], ['wachturm', -58, -16, 95, 2.2, 1.6], ['kahn', -12, -5, 30, 1.9, 1]], runde: [['schwalbe', 3, [8, 3, 34], 21, .35, 13], ['kahn', 2, [-30, -8, 80], 62, -.2, 6]] },
  orun: { fest: [['arche', 95, -22, 210, 1.2, 1], ['sturmvogel', 250, 6, 150, .9, 1], ['sturmvogel', 310, -25, 300, 1.4, 1], ['wachturm', 20, 14, 120, .8, 1.8], ['kahn', 70, -34, 170, .3, 1], ['kahn', 86, -36, 182, .5, 1]], runde: [['schwalbe', 4, [90, -10, 205], 74, .3, 15], ['schwalbe', 2, [30, 6, 90], 30, -.5, 13], ['kahn', 2, [40, -20, 170], 120, .1, 6]] },
  karn: { fest: [['amboss', -240, -52, 255, -.4, 1], ['brecher', -330, 120, 330, 1.2, 1], ['brecher', -60, -75, 210, 2.3, 1]], runde: [['reifjaeger', 4, [-240, -52, 255], 176, .25, 15], ['hammer', 2, [-60, 30, 130], 60, -.3, 8], ['reifjaeger', 2, [20, -4, 70], 34, .6, 14]] },
  fessel: { kulisse: true, fest: [['amboss', -260, -60, -520, -.1, 1], ['brecher', -430, 70, 90, 1.3, 1], ['brecher', 480, -110, -40, 2.4, 1]], runde: [] }, // nur Kulisse der Missionen; im freien Flug fliegt hier die Armada
};
export function baueVerkehr(W, bau, orte, hat = () => true) {
  const gruppen = {}, a = V(), b = V(), m4 = new T.Matrix4(), im = new T.Matrix4(), q = new T.Quaternion(); let armada, armadaFehlt = false;
  function anlegen(id) {
    const o = W.nach[id], P = PLAN[id], g = new T.Group(), fw = o.halt.clone().negate(), rt = V().crossVectors(fw, OBEN).normalize(), up = V().crossVectors(rt, fw), H = id === 'fessel' ? V() : o.halt.clone().multiplyScalar(o.r * o.hover), p = (r, u, f) => H.clone().addScaledVector(rt, r).addScaledVector(up, u).addScaledVector(fw, f);
    g.position.copy(o.pos); W.triga.g.add(g); const gross = [], klein = [], alle = [];
    for (const [typ, r, u, f, w, gr] of P.fest) { if (!hat(typ)) continue; const m = bau(typ); m.position.copy(p(r, u, f)); m.scale.setScalar(gr); m4.lookAt(V(), a.copy(rt).applyAxisAngle(up, w), up); m.quaternion.setFromRotationMatrix(m4); g.add(m); alle.push({ m, typ }); m.updateMatrixWorld(true); if (orte[typ]?.boxen) gross.push({ m, boxen: [...orte[typ].boxen, ...(orte[typ].hangarboxen || [])] }); else if (typ === 'wachturm') klein.push({ m, turm: w }); }
    for (const [typ, n, mi, R, neig, tempo, umMitte] of P.runde) { const c = umMitte ? V() : p(...mi), e1 = rt.clone().applyAxisAngle(fw, neig), e2 = fw.clone().applyAxisAngle(rt, neig * .6).normalize(); for (let i = 0; i < n; i++) { const m = bau(typ); g.add(m); alle.push({ m, typ }); klein.push({ m, c, e1, e2, R: R * (1 + (i % 2) * .06), w: i / n * 6.2832 + (typ === 'kahn' ? 1 : 0), v: tempo / R, hub: (i % 3 - 1) * 2.2 }); } }
    return { g, gross, klein, alle, o };
  }
  return {
    // nah: der Ort, an dem das Schiff gerade ist. Nur dort wird der Verkehr gezeigt und bewegt. nur: Arten, die in einer Mission als Kulisse stehen bleiben
    schritt(dt, t, nah, an, nur) {
      const flott = an && (nah?.id === 'fessel' || nah?.id === 'karn'); // die Armada ist auch von Karn aus zu sehen: Die Station steht gleich daneben
      if (flott && !armada && !armadaFehlt) { armada = baueArmada(W, bau, orte, hat); armadaFehlt = !armada; if (W.nach.fessel) W.nach.fessel.armada = armada; /* für automatische Prüfungen */ } armada?.schritt(dt, t, flott);
      const zeig = an || !!nur?.length; for (const [id, G] of Object.entries(gruppen)) G.g.visible = zeig && nah?.id === id; if (!zeig || !nah || !PLAN[nah.id]) return; const G = gruppen[nah.id] ||= anlegen(nah.id), kul = PLAN[nah.id].kulisse && !!armada;
      for (const x of G.alle) x.m.visible = kul ? !an && nur.includes(x.typ) : an || nur.includes(x.typ);
      for (const k of G.klein) { if (!k.m.visible) continue; if (k.turm !== undefined) { k.m.rotateY(dt * .05); continue; } k.w += k.v * dt; const s = Math.sin(k.w), c = Math.cos(k.w); k.m.position.copy(k.c).addScaledVector(k.e1, c * k.R).addScaledVector(k.e2, s * k.R).addScaledVector(OBEN, k.hub + Math.sin(k.w * 3 + k.R) * 1.2); a.copy(k.e1).multiplyScalar(-s).addScaledVector(k.e2, c); m4.lookAt(V(), a, b.copy(OBEN).addScaledVector(k.c.clone().sub(k.m.position).normalize(), .5)); k.m.quaternion.setFromRotationMatrix(m4); }
    },
    // Große Schiffe halten das eigene Schiff draußen: schiebt pos aus ihren Rümpfen heraus
    stoss(pos, nah, r = 1.2) { armada?.stoss(pos, r); const G = nah && gruppen[nah.id]; if (!G?.g.visible) return; for (const H of G.gross) { if (!H.m.visible) continue; a.copy(pos).applyMatrix4(im.copy(H.m.matrixWorld).invert()); for (const [x, y, z, ha, hb, hl] of H.boxen) { const u = [a.x - x, a.y - y, a.z - z], h = [ha + r, hb + r, hl + r]; if (u.every((v, i) => Math.abs(v) < h[i])) { let k = 0, w = 1e9; u.forEach((v, i) => { const e = h[i] - Math.abs(v); if (e < w) { w = e; k = i; } }); pos.add(b.set(+(k === 0), +(k === 1), +(k === 2)).multiplyScalar(Math.sign(u[k] || 1)).transformDirection(H.m.matrixWorld).multiplyScalar(w)); return; } } } },
    // Die Hauptwaffe der Sternfessel feuert gleich längs achseWelt (Richtung in der Welt, von der Mitte der Station aus): Flotten und Staffeln im Kegel um diese Achse weichen sek Sekunden lang zur Seite aus
    raeume(achseWelt, sek = 6) { armada?.raeume(achseWelt, sek); },
  };
}
