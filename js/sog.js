// Der Sog von Nox: Je näher das Schiff dem Schwarzen Loch kommt, desto stärker wird es angezogen. Dazu die Rettung einer Forschungskapsel, die hineinzufallen droht.
// Ab etwa zwei Schwarzschild-Radien hilft auch voller Schub nicht mehr. Wer hineinfällt, kommt an einem anderen Ort wieder heraus (sturz in js/spiel.js); das ist erfunden und wird auch so gesagt.
import * as T from '../lib/three-r187.js';
import { GLANZ } from './welt.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const RAND = 2400, HORIZONT = 172, FREI = 2150, FRIST = 75; // Beginn des Sogs, ab hier fällt das Schiff hinein, hier gilt die Flucht als geschafft (alles Abstand zur Mitte), Sekunden bis die Kapsel verloren ist
const RS = 130, NRM = V(.16, .97, .2).normalize(); // Schwarzschild-Radius und Achse der Gasscheibe wie in js/triga.js
export function baueSog(W, bau, melde) {
  const nox = W.nach.nox, g = new T.Group(), a = V(), b = V(), e1 = V(), e2 = V(); g.position.copy(nox.pos); g.visible = false; W.triga.g.add(g);
  // Trümmer und Gas, die in Spiralen hineinstürzen
  const n = 700, p = new Float32Array(n * 6), f = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, h = Math.random(), r = Math.random(), k = Math.random(); for (const j of [0, 1]) { p.set([w, h, j], (i * 2 + j) * 3); f.set([r, k, (Math.random() - .5), 0], (i * 2 + j) * 4); } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('s', new T.BufferAttribute(f, 4)); f.forEach((_, i) => { if (i % 8 === 6) f[i] = f[i - 4]; });
  const u = { zeit: { value: 0 }, k: { value: 0 } }, basis = new T.Group(); basis.quaternion.setFromUnitVectors(V(0, 1, 0), NRM); g.add(basis);
  const truemmer = new T.LineSegments(geo, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 s;uniform float zeit,k;varying vec3 vF;void main(){float l=fract(s.x+zeit*(.03+.03*s.y)),q=max(0.,l-position.z*(.006+.05*l*l)),R=mix(2500.,150.,pow(q,.8)),w=position.x+6.*pow(q,3.)*3.+zeit*.02+q*2.;vec3 v=vec3(cos(w)*R,s.z*R*.34,sin(w)*R);
    vF=mix(vec3(.55,.62,.75),vec3(1.7,.75,.22),smoothstep(.25,.85,l))*smoothstep(0.,.1,l)*smoothstep(1.,.94,l)*(1.-position.z*.9)*(.35+s.y)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`, fragmentShader: 'varying vec3 vF;void main(){gl_FragColor=vec4(vF,1.);}' })); truemmer.frustumCulled = false; truemmer.renderOrder = 3; basis.add(truemmer);
  // Kapsel mit Blinklicht und Fangstrahl
  const kapsel = new T.Group(), licht = new T.Sprite(new T.SpriteMaterial({ map: GLANZ.t, color: new T.Color(2.4, .5, .3), blending: T.AdditiveBlending, transparent: true, depthWrite: false })); const m = bau('kahn'); m.scale.setScalar(.2); kapsel.add(m, licht); kapsel.visible = false; g.add(kapsel);
  const strahl = new T.Mesh(new T.CylinderGeometry(.30, .05, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new T.MeshBasicMaterial({ color: new T.Color(.25, .8, 1.1), transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); strahl.visible = false; strahl.renderOrder = 4; g.add(strahl);
  const S = {
    ph: null, t: 0, R: 0, w: 0, v: V(), kp: kapsel.position, seite: 1, dauer: 0, kommt: null,
    get an() { return !!S.ph; }, get jagd() { return S.ph === 'jagd' || S.ph === 'fang'; },
    // Wohin der Autopilot fliegt: erst zur Kapsel, dann vom Loch weg
    ziel(z, pos) { if (S.ph === 'flucht') return z.copy(pos).sub(nox.pos).normalize().multiplyScalar(6000).add(nox.pos); return z.copy(kapsel.position).add(nox.pos).addScaledVector(S.v, Math.min(4, z.distanceTo(pos) / 200)); },
    abstand: pos => a.copy(kapsel.position).add(nox.pos).distanceTo(pos),
    mit: pos => weich(170, 50, S.abstand(pos)), // nahe bei der Kapsel fliegt das Schiff mit ihr mit
    los(pos) { S.ph = 'jagd'; S.t = S.dauer = 0; S.R = 1150; S.stoss = 0; e1.copy(pos).sub(nox.pos); S.seite = Math.sign(e1.dot(NRM)) || 1; e1.addScaledVector(NRM, -e1.dot(NRM)).normalize(); e2.crossVectors(NRM, e1); S.w = -.55; kapsel.visible = true; S.lage(); },
    lage() { b.copy(kapsel.position); kapsel.position.copy(e1).multiplyScalar(Math.cos(S.w) * S.R).addScaledVector(e2, Math.sin(S.w) * S.R).addScaledVector(NRM, S.seite * (30 + S.R * .13)); },
    ab() { if (S.jagd) S.ende(); }, // ein anderes Ziel gewählt: Rettung abbrechen
    ende() { S.ph = null; kapsel.visible = strahl.visible = false; },
    // Sog in Metern je Sekunde Spielmaß; hebelt sich in der Flucht langsam hoch
    zug(d) { return 62 * weich(RAND, 800, d) * (S.ph === 'flucht' ? 1 + .5 * weich(.5, 4, S.t) : 1); },
    // so viel langsamer läuft die Zeit im Abstand d als weit draußen
    zeitlupe: d => 1 / Math.sqrt(Math.max(.02, 1 - RS / Math.max(RS * 1.02, d))),
    schritt(dt, t, pos, lage, da) {
      const d = pos.distanceTo(nox.pos); g.visible = da && d < 9000; if (!da) { if (S.ph) S.ende(); return 1e9; } u.zeit.value = t % 3000; u.k.value = weich(7500, 3600, d);
      if (S.ph) { S.t += dt;
        if (S.ph === 'jagd') { S.R = 1150 - 960 * Math.pow(klemm(S.t / FRIST), 1.5); S.w += dt * 34 / S.R; S.lage(); if (dt) S.v.copy(kapsel.position).sub(b).divideScalar(dt); if (S.t > FRIST) { S.ende(); melde('spaet'); } else if (S.abstand(pos) < 26) { S.ph = 'fang'; S.t = 0; melde('fang'); } }
        else if (S.ph === 'fang') { S.R = Math.max(430, S.R - dt * 120); S.w += dt * 34 / S.R; S.lage(); if (dt) S.v.copy(kapsel.position).sub(b).divideScalar(dt); if (S.abstand(pos) > 90) { S.ph = 'jagd'; S.t = FRIST * Math.pow(klemm((1150 - S.R) / 960), 1 / 1.5); } else if (S.t > 4.5) { S.ph = 'flucht'; S.t = 0; S.kommt = kapsel.position.clone().add(nox.pos).sub(pos); melde('weg'); } }
        if (S.ph === 'flucht') { if (S.t > S.stoss + 3.4) { S.stoss = S.t; melde('stoss'); } a.set(2.7, -.7, 1.0).applyQuaternion(lage); S.kommt.lerp(a, 1 - Math.exp(-dt * 1.4)); kapsel.position.copy(pos).add(S.kommt).sub(nox.pos); if (d > FREI) { const zeit = S.dauer; S.ende(); melde('ok', zeit); return d; } }
        S.dauer += dt; m.rotation.set(t * .5, t * .33, 0); const bl = Math.max(0, Math.sin(t * 7)) ** 3; licht.scale.setScalar(Math.max(3 + bl * 3, S.abstand(pos) * (.02 + .03 * bl))); licht.material.color.setRGB(S.ph === 'jagd' ? 2.4 : .4, S.ph === 'jagd' ? .5 : 1.9, S.ph === 'jagd' ? .3 : 1.1);
        strahl.visible = S.ph === 'fang' || S.ph === 'flucht'; if (strahl.visible) { strahl.position.copy(pos).sub(nox.pos); strahl.up.copy(NRM); strahl.lookAt(a.copy(kapsel.position).add(nox.pos)); strahl.scale.set(1, 1, S.abstand(pos)); strahl.material.opacity = .35 + .2 * Math.sin(t * 23); } }
      return d;
    }
  };
  return S;
}
