// Die Hauptwaffe der Sternfessel: Die Station bündelt das Licht ihres gefangenen Sterns zu einem einzigen Strahl.
// Im freien Flug übt sie an einem Feld aus Felsbrocken. Von Zeit zu Zeit dreht sie sich zu einem Planeten und zerbricht ihn.
// Ein zerstörter Planet bleibt ein Trümmerfeld, bis man das Sternsystem verlässt (neu) oder dort eine Mission beginnt. Gespeichert wird davon nichts.
import * as T from '../lib/three-r187.js';
import { RAUSCHEN, GLANZ, felsGeo, saat, sonne } from './welt.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a)); return x * x * (3 - 2 * x); }, misch = (a, b, t) => a + (b - a) * t, OBEN = V(0, 1, 0);
const DREH = 'vec3 dreh(vec3 p,vec3 a,float w){float c=cos(w),s=sin(w);return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c);}';

// Zerlegt einen Körper in n Bruchstücke mit Außenhaut, Bruchwänden und Innenseite. Jeder Punkt weiß, zu welchem Stück er gehört (mitte, eig); so bewegt die Grafikkarte alle Stücke in einem Zug.
function bruch(geo, n, rin, R) {
  const P = geo.attributes.position, Nn = geo.attributes.normal, nt = P.count / 3, a = V(), b = V(), c = V(), m = V(), d = V(), w = V(), ai = V(), bi = V(), na = V(), nb = V(), nc = V();
  const keime = Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), u = i * 2.39996 + R() * .8; return V(Math.cos(u) * r, y + (R() - .5) / Math.sqrt(n), Math.sin(u) * r).normalize(); });
  const eig = keime.map(() => { const v = V(R() - .5, R() - .5, R() - .5).normalize(); return [v.x, v.y, v.z, R()]; });
  const nah = v => { let i0 = 0, d1 = -2, d2 = -2; for (let i = 0; i < n; i++) { const s = v.dot(keime[i]); if (s > d1) { d2 = d1; d1 = s; i0 = i; } else if (s > d2) d2 = s; } return [i0, d1 - d2]; };
  const zu = new Int16Array(nt), ids = new Map(), vid = new Int32Array(P.count), kanten = new Map(), mit = keime.map(() => V()), zahl = new Float32Array(n);
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`; let id = ids.get(k); if (id === undefined) ids.set(k, id = ids.size); vid[i] = id; }
  for (let i = 0; i < nt; i++) { // die Ränder werden zackig, weil die Mitte jedes Dreiecks leicht verschoben gemessen wird
    m.fromBufferAttribute(P, i * 3).add(a.fromBufferAttribute(P, i * 3 + 1)).add(a.fromBufferAttribute(P, i * 3 + 2)).normalize(); m.x += Math.sin(m.y * 7.3 + m.z * 5.1) * .07 + Math.sin(m.y * 27 + m.z * 19) * .02; m.y += Math.sin(m.z * 6.1 + m.x * 8.7) * .07 + Math.sin(m.z * 23 + m.x * 31) * .02; m.z += Math.sin(m.x * 9.1 + m.y * 4.3) * .07 + Math.sin(m.x * 33 + m.y * 17) * .02; const s = zu[i] = nah(m.normalize())[0];
    for (let e = 0; e < 3; e++) { const u = vid[i * 3 + e], v = vid[i * 3 + (e + 1) % 3], k = u < v ? u * 1e6 + v : v * 1e6 + u, l = kanten.get(k); if (l) l.push(i); else kanten.set(k, [i]); mit[s].add(a.fromBufferAttribute(P, i * 3 + e)); zahl[s]++; } }
  mit.forEach((v, i) => v.multiplyScalar((1 + rin) / 2 / Math.max(1, zahl[i])));
  const pos = [], nor = [], mi = [], ei = [], inf = [], punkt = (p, nn, s, art, tief, kante) => { pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z); mi.push(mit[s].x, mit[s].y, mit[s].z); ei.push(eig[s][0], eig[s][1], eig[s][2], eig[s][3]); inf.push(art, tief, kante); };
  for (let i = 0; i < nt; i++) { const s = zu[i], q = [a, b, c], nq = [na, nb, nc]; for (let e = 0; e < 3; e++) { q[e].fromBufferAttribute(P, i * 3 + e); nq[e].fromBufferAttribute(Nn, i * 3 + e); }
    for (let e = 0; e < 3; e++) punkt(q[e], nq[e], s, 0, 0, klemm(1 - nah(d.copy(q[e]).normalize())[1] / .07)); // Außenhaut
    for (const e of [0, 2, 1]) punkt(ai.copy(q[e]).multiplyScalar(rin), w.copy(q[e]).normalize().negate(), s, 1, 1, 0); // Innenseite
    for (let e = 0; e < 3; e++) { const u = vid[i * 3 + e], v = vid[i * 3 + (e + 1) % 3], l = kanten.get(u < v ? u * 1e6 + v : v * 1e6 + u), j = l.find(x => x !== i); if (j === undefined || zu[j] === s) continue; // Bruchwand zum Nachbarstück
      const p = q[e], r = q[(e + 1) % 3]; w.copy(r).sub(p).cross(m.copy(p).add(r)).normalize(); ai.copy(p).multiplyScalar(rin); bi.copy(r).multiplyScalar(rin); punkt(p, w, s, 1, 0, 1); punkt(bi, w, s, 1, 1, 0); punkt(r, w, s, 1, 0, 1); punkt(p, w, s, 1, 0, 1); punkt(ai, w, s, 1, 1, 0); punkt(bi, w, s, 1, 1, 0); } }
  const g = new T.BufferGeometry(), setz = (k, l, z) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(l), z)); setz('position', pos, 3); setz('normal', nor, 3); setz('mitte', mi, 3); setz('eig', ei, 4); setz('info', inf, 3); return g;
}
// Bruchstücke: fliegen von der Mitte weg, erst schnell, dann treiben sie nur noch. Außen die Karte des Körpers, an den Bruchflächen dunkle Kruste und innen Glut, die langsam abkühlt
const BRUCH_V = `attribute vec3 mitte,info;attribute vec4 eig;uniform float t,weit;varying vec3 vN,vD,vI,vL;${DREH}
void main(){float z=max(t,0.),s=weit*(.3+eig.w)*(1.-exp(-z*.17))+z*.0035*(.4+eig.w),w=(eig.w*1.7-.6)*(1.-exp(-z*.3))*1.3+z*.012*(eig.w-.4);
 vec3 p=dreh(position-mitte,eig.xyz,w)+mitte+normalize(mitte)*s;vN=normalize(mat3(modelMatrix)*dreh(normal,eig.xyz,w));vD=normalize(position);vI=info;vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const BRUCH_F = `precision highp float;uniform sampler2D map;uniform vec3 s1,s2,f1,f2,ton;uniform float t,hitze,hell;varying vec3 vN,vD,vI,vL;${RAUSCHEN}
void main(){vec3 N=normalize(vN),d=normalize(vD),o;float z=max(t,0.),n=fbm(vL*9.),kalt=exp(-z*.03);vec3 licht=max(dot(N,normalize(s1)),0.)*f1+max(dot(N,normalize(s2)),0.)*f2;
 if(vI.x<.5){vec2 q=vec2(fract(atan(d.z,-d.x)/6.28319+1.),1.-acos(clamp(d.y,-1.,1.))/3.14159);vec3 c=textureLod(map,q,1.).rgb*ton;c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.42,.36,.32),smoothstep(0.,14.,z)*.75);
  o=c*licht*hell+vec3(2.3,.8,.16)*pow(vI.z,2.5)*(.35+n)*(hitze+.9*exp(-z*.09))+vec3(2.4,.95,.25)*hitze*hitze*(.2+.8*n);}
 else{float gl=smoothstep(.03,.6,vI.y+(n-.5)*.4),ad=smoothstep(.28,.72,fbm(vL*19.+z*.03));o=vec3(.085,.068,.056)*(.45+n)*licht*1.7*(1.-gl)+mix(vec3(.95,.09,.01),vec3(2.3,.85,.18),gl*gl*ad)*gl*(.16+.84*kalt)*(.22+.95*ad);}
 gl_FragColor=vec4(o,1.);}`;
const bruchMat = (map, licht, ton, hell) => new T.ShaderMaterial({ uniforms: { map, ...licht, ton: { value: V(...ton) }, hell: { value: hell }, t: { value: -1 }, weit: { value: 1.15 }, hitze: { value: 0 } }, vertexShader: BRUCH_V, fragmentShader: BRUCH_F, side: T.DoubleSide });
// Glut auf der heilen Oberfläche: ein Schmelzfleck am Einschlag, von dort laufen glühende Risse um die ganze Kugel (k von 0 bis 1). Bei Gasplaneten liegen sie in Streifen
const GLUT_V = 'varying vec3 vO;void main(){vO=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const GLUT_F = `precision highp float;varying vec3 vO;uniform vec3 treff;uniform float k,zeit,gas;${RAUSCHEN}
void main(){vec3 d=normalize(vO),q=d*mix(vec3(5.),vec3(3.,13.,3.),gas);float w=acos(clamp(dot(d,treff),-1.,1.)),front=k*3.5,da=smoothstep(front,front-.45,w);
 float a=abs(fbm(q+fbm(q*2.3+3.)*.9)-.48),b=abs(fbm(q*2.7+11.)-.5),br=.018+.014*k*k,riss=smoothstep(br,0.,a)+.55*smoothstep(br*.6,0.,b),fleck=smoothstep(.05+k*.42,0.,w),rand=smoothstep(front,front-.12,w)*smoothstep(front-.4,front-.12,w);
 gl_FragColor=vec4(vec3(3.,1.2,.28)*riss*da*(.4+1.1*k)*(.75+.25*sin(zeit*9.+a*60.))+vec3(3.6,2.5,1.3)*fleck*fleck+vec3(2.4,.7,.12)*rand*.5+vec3(1.3,.5,.1)*pow(k,6.)*(.05+riss),1.);}`;
// Funken, kleine Trümmer, Glutwolke und Druckwelle einer Explosion. Alles rechnet die Grafikkarte aus der Zeit t seit dem Knall
const FUNKEN_V = `attribute vec4 weg;uniform float t,px,R,weit;varying float vH;void main(){float z=max(t,0.);vec4 m=modelViewMatrix*vec4(weg.xyz*(.2+weg.w*weit*(1.-exp(-z*.22))*4.5),1.);vH=exp(-z*(.10+weg.w*.25));gl_PointSize=clamp((.012+.03*fract(weg.w*17.))*R*px/max(1.,-m.z),1.5,48.);gl_Position=projectionMatrix*m;}`;
const FUNKEN_F = 'varying float vH;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(2.6,.5,.08),vec3(3.,2.3,1.3),vH)*vH*exp(-d*d*14.),1.);}';
const TRUMM_V = `attribute vec4 weg,spin;uniform float t,weit;varying vec3 vN;varying float vH;${DREH}
void main(){float z=max(t,0.),s=.35+weg.w*weit*(1.-exp(-z*.15))*3.2+z*.004*weg.w,gr=.008+.05*pow(fract(spin.w*7.31),3.),w=z*(spin.w-.5)*2.4+spin.w*40.;
 vN=normalize(mat3(modelMatrix)*dreh(normal,spin.xyz,w));vH=exp(-z*(.04+.1*fract(spin.w*3.7)));gl_Position=projectionMatrix*modelViewMatrix*vec4(dreh(position*gr,spin.xyz,w)+weg.xyz*s,1.);}`;
const TRUMM_F = 'precision highp float;uniform vec3 s1,s2,f1,f2;varying vec3 vN;varying float vH;void main(){vec3 N=normalize(vN);gl_FragColor=vec4(vec3(.10,.085,.075)*(max(dot(N,normalize(s1)),0.)*f1+max(dot(N,normalize(s2)),0.)*f2)*2.+vec3(2.2,.65,.12)*vH*vH,1.);}';
const RAND_V = 'varying vec3 vO,vN,vE;void main(){vO=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vE=normalize(-m.xyz);gl_Position=projectionMatrix*m;}';
const WOLKE_F = `precision highp float;varying vec3 vO,vN,vE;uniform float t,k;uniform vec3 ton;${RAUSCHEN}
void main(){float mu=abs(dot(normalize(vN),normalize(vE))),n=fbm(vO*2.6+vec3(0.,t*.05,0.)),m=fbm(vO*6.5-t*.04),d=pow(mu,2.2)*smoothstep(.42,.86,n*.8+m*.55),heiss=exp(-t*.09);
 gl_FragColor=vec4((mix(ton*.4,vec3(1.7,.5,.09),heiss)*d+vec3(2.2,1.2,.5)*pow(mu,9.)*heiss*heiss*.25)*k,1.);}`;
const WELLE_F = 'varying vec3 vO,vN,vE;uniform float k;void main(){float mu=abs(dot(normalize(vN),normalize(vE)));gl_FragColor=vec4(vec3(1.5,1.15,.8)*pow(1.-mu,7.)*k,1.);}';
// Der Strahl: ein langes Rohr von der Mündung zum Ziel. Aus großer Ferne bleibt es mindestens einen Bildpunkt breit; kopf ist die Spitze, die erst zum Ziel laufen muss
const STRAHL_V = 'uniform float lang,r0,r1,minw;varying float vS;varying vec3 vN,vE;void main(){float s=1.-uv.y;vS=s;vec4 m=modelViewMatrix*vec4(0.,0.,-s*lang,1.);float r=max(mix(r0,r1,s),length(m.xyz)*minw);vec4 v=modelViewMatrix*vec4(position.xy*r,-s*lang,1.);vN=normalize(normalMatrix*vec3(position.xy,0.));vE=normalize(-v.xyz);gl_Position=projectionMatrix*v;}';
const STRAHL_F = 'precision highp float;uniform float k,kopf,zeit,lang;uniform vec3 farbe;varying float vS;varying vec3 vN,vE;void main(){if(vS>kopf)discard;float a=abs(dot(normalize(vN),normalize(vE))),fl=.80+.20*sin(vS*lang*.05-zeit*60.)*sin(vS*lang*.013+zeit*23.);gl_FragColor=vec4((vec3(1.,.93,.78)*pow(a,10.)*2.2+farbe*pow(a,2.2)*1.15)*fl*k,1.);}';
const KUGEL = new T.SphereGeometry(1, 64, 40), hell = () => new T.Sprite(new T.SpriteMaterial({ map: GLANZ.t, color: 0, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));

function baueKnall(nf, ntr, licht, ton, gross) { // gross: ein Planet; dann läuft die Druckwelle weiter und ein Rest der Glutwolke bleibt stehen
  const g = new T.Group(), zeit = { value: -1 }, weit = { value: 1 }, u = { t: zeit, weit, px: { value: 800 }, R: { value: 1 }, ...licht }, v = V(), streu = (n, f) => { const l = new Float32Array(n * 4); for (let i = 0; i < n; i++) { v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); l.set([v.x, v.y, v.z, f()], i * 4); } return l; }; g.visible = false;
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(new Float32Array(nf * 3), 3)); fg.setAttribute('weg', new T.BufferAttribute(streu(nf, Math.random), 4));
  const funken = new T.Points(fg, new T.ShaderMaterial({ uniforms: u, vertexShader: FUNKEN_V, fragmentShader: FUNKEN_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); funken.frustumCulled = false; g.add(funken);
  const tg = new T.InstancedBufferGeometry(), fels = felsGeo(2.2, 1); tg.setAttribute('position', fels.attributes.position); tg.setAttribute('normal', fels.attributes.normal); tg.setAttribute('weg', new T.InstancedBufferAttribute(streu(ntr, () => Math.random() ** 1.6), 4)); tg.setAttribute('spin', new T.InstancedBufferAttribute(streu(ntr, Math.random), 4)); tg.instanceCount = ntr;
  const tr = new T.Mesh(tg, new T.ShaderMaterial({ uniforms: u, vertexShader: TRUMM_V, fragmentShader: TRUMM_F })); tr.frustumCulled = false; g.add(tr);
  const wolke = new T.Mesh(KUGEL, new T.ShaderMaterial({ uniforms: { t: zeit, k: { value: 0 }, ton: { value: V(...ton) } }, vertexShader: RAND_V, fragmentShader: WOLKE_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); wolke.renderOrder = 4; g.add(wolke);
  const welle = new T.Mesh(KUGEL, new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: RAND_V, fragmentShader: WELLE_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); welle.renderOrder = 4; g.add(welle);
  const blitz = hell(); blitz.renderOrder = 6; g.add(blitz);
  return { g, zeit, weit, los() { zeit.value = 0; g.visible = true; }, aus() { zeit.value = -1; g.visible = false; },
    schritt(dt, px) { if (zeit.value < 0) return; const z = zeit.value += dt; u.px.value = px; u.R.value = g.scale.x; wolke.scale.setScalar(.5 + 2.4 * weit.value * (1 - Math.exp(-z * .12))); wolke.material.uniforms.k.value = (gross ? .16 + .6 * Math.exp(-z * .07) : .8 * Math.exp(-z * .22)) * weich(0, .5, z); wolke.visible = gross || z < 22;
      welle.visible = z < (gross ? 9 : 4); welle.scale.setScalar(1 + (gross ? 12 : 5) * (1 - Math.exp(-z * .5))); welle.material.uniforms.k.value = Math.exp(-z * (gross ? .7 : 1.8)) * (gross ? .5 : .16); const b = Math.exp(-z * 1.7) * 3 + (gross ? .35 : .25) * Math.exp(-z * (gross ? .05 : .3)); blitz.scale.setScalar((3 + 8 * weich(0, .2, z)) * Math.exp(-z * 1.3) + 1.8); blitz.material.color.setRGB(b, b * .8, b * .52); } };
}

export function baueHauptwaffe(c) { // c: W, tex, ton, film(), rede, spricht(), pos, flug, wackel(w), blitz(v), ort(), art(), tief(), karte(), hoehe(), verkehr(), cockpit(), tafel(o), ruhig()
  const { W, tex, ton, pos } = c, N = W.nach, TR = W.triga, F = TR.fessel, FE = N.fessel, SK = TR.SK, G = new T.Group(), RUHE = F.quaternion.clone(), LEER = new T.Quaternion(), ZIELE = [N.orun, N.liora], ZEIT = { value: 0 }, m4 = new T.Matrix4(), q1 = new T.Quaternion(), a1 = V(), a2 = V(), mund = V(), ende = V(); TR.g.add(G); FE.schwenk = .14;
  const LICHT = { s1: { value: N.alba.pos.clone().sub(FE.pos) }, s2: { value: N.fero.pos.clone().sub(FE.pos) }, f1: { value: V(...N.liora.f1) }, f2: { value: V(...N.liora.f2) } }, FARBE = V(1.25, .78, .32);
  const zielQ = (p, q) => q.setFromRotationMatrix(m4.lookAt(FE.pos, p, OBEN)), laut = (d, weit) => klemm(1.15 - d / weit);
  // Strahl, Glühen an der Mündung und am Einschlag
  const sg = new T.CylinderGeometry(1, 1, 1, 20, 96, true); sg.rotateX(Math.PI / 2); sg.translate(0, 0, -.5);
  const strahl = new T.Mesh(sg, new T.ShaderMaterial({ uniforms: { k: { value: 0 }, kopf: { value: 1 }, zeit: ZEIT, lang: { value: 1 }, r0: { value: 8 }, r1: { value: 8 }, minw: { value: .0011 }, farbe: { value: FARBE.clone() } }, vertexShader: STRAHL_V, fragmentShader: STRAHL_F, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); strahl.frustumCulled = false; strahl.visible = false; strahl.renderOrder = 5; G.add(strahl);
  const glanzM = hell(), glanzZ = hell(); glanzM.visible = glanzZ.visible = false; glanzM.renderOrder = glanzZ.renderOrder = 6; G.add(glanzM, glanzZ); const SU = strahl.material.uniforms;
  function zeigeStrahl(ziel, r0, r1, k, kopf) { mund.set(0, 0, -100 * SK).applyQuaternion(F.quaternion).add(FE.pos); strahl.visible = k > .003; strahl.position.copy(mund); strahl.quaternion.setFromRotationMatrix(m4.lookAt(mund, ziel, OBEN)); SU.lang.value = mund.distanceTo(ziel); SU.r0.value = r0; SU.r1.value = r1; SU.k.value = k; SU.kopf.value = kopf; }
  const glanz = (s, p, gr, h) => { s.visible = h > .003; s.position.copy(p); s.scale.setScalar(gr); s.material.color.setRGB(h * FARBE.x, h * FARBE.y, h * FARBE.z); }, strahlAus = () => { strahl.visible = glanzM.visible = glanzZ.visible = false; TR.glut?.(1); };

  // ---------- Übungsfeld aus Felsbrocken ----------
  let feld = null, px = 800, aspekt = 1.4;
  function baueFeld() {
    const blick = FE.halt.clone().negate(), seite = V().crossVectors(OBEN, blick).normalize(), sgn = seite.dot(a1.copy(N.karn.pos).sub(FE.pos)) > 0 ? -1 : 1, dir = blick.clone().multiplyScalar(Math.cos(.50)).addScaledVector(seite, sgn * Math.sin(.50)).add(V(0, .10, 0)).normalize(), quer = V().crossVectors(OBEN, dir).normalize(), g = new T.Group(), R = saat(41); g.position.copy(FE.pos).addScaledVector(dir, 1750); G.add(g);
    const mat = new T.MeshStandardMaterial({ map: tex.mond, bumpMap: tex.mond, bumpScale: 5, color: 0xa89c8e, roughness: 1 }), SAAT = [1.3, 4.1, 7.7], geos = SAAT.map(s => felsGeo(s, 9)), ort = (x, y, z) => quer.clone().multiplyScalar(x).addScaledVector(OBEN, y).addScaledVector(dir, z);
    const stuecke = SAAT.map((s, i) => { const m = new T.Mesh(bruch(geos[i], 9, .25, saat(60 + i)), bruchMat({ value: tex.mond }, LICHT, [.66, .61, .56], 1.5)); m.visible = false; m.frustumCulled = false; g.add(m); return m; }), kn = baueKnall(700, 160, LICHT, [.5, .42, .36]); g.add(kn.g);
    const felsen = [[0, 0, 0, 150], [-390, 160, 250, 105], [340, -180, 170, 120], [-150, -270, -330, 85], [430, 220, -250, 95], [-480, -50, -410, 70], [130, 310, 470, 80]].map(([x, y, z, r], i) => { const m = new T.Mesh(geos[i % 3], mat); m.scale.setScalar(r); m.rotation.set(R() * 6, R() * 6, R() * 6); const p = ort(x, y, z); m.position.copy(p); g.add(m); return { m, r, p, heim: p.clone(), a: V(R() - .5, R() - .5, R() - .5).normalize(), w: .02 + R() * .05, form: i % 3, da: true, t: 0 }; });
    const nk = 110, klein = new T.InstancedMesh(felsGeo(5.3, 2), mat, nk), M = new T.Matrix4(), e = new T.Euler(); for (let i = 0; i < nk; i++) { let p; do p = ort((R() - .5) * 1500, (R() - .5) * 800, (R() - .5) * 1500); while (felsen.some(f => f.p.distanceTo(p) < f.r * 1.35)); const s = 4 + R() ** 3 * 26; M.compose(p, q1.setFromEuler(e.set(R() * 6, R() * 6, R() * 6)), a1.set(s, s * (.7 + R() * .3), s)); klein.setMatrixAt(i, M); } klein.frustumCulled = false; g.add(klein);
    feld = { g, dir, felsen, stuecke, kn };
  }
  function feldSchritt(dt) { for (const f of feld.felsen) { f.m.rotateOnAxis(f.a, f.w * dt); if (!f.da && (f.t -= dt) < 0) { // ein neuer Brocken treibt von weit draußen heran
      if (!f.m.visible) { f.m.visible = true; f.von = f.heim.clone().addScaledVector(feld.dir, 2600).add(a1.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(900)); f.k = 0; } f.k = Math.min(1, f.k + dt / 26); f.p.lerpVectors(f.von, f.heim, 1 - (1 - f.k) ** 3); f.m.position.copy(f.p); if (f.k >= 1) f.da = true; } }
    feld.kn.schritt(dt, px); for (const m of feld.stuecke) if (m.visible) { const u = m.material.uniforms; if (u.t.value >= 0 && (u.t.value += dt) > 45) m.visible = false; } }
  const felsOrt = (f, v) => v.copy(f.p).add(feld.g.position);

  // ---------- Planeten: Glut, Bruchstücke, Trümmerfeld ----------
  let planetGeo = null;
  function wrack(o) { if (o.wrack) return o.wrack; planetGeo ||= bruch(new T.IcosahedronGeometry(1, 30), 34, .34, saat(11)); const lu = { s1: o.u.sonne, s2: o.u.sonne2, f1: o.u.f1, f2: o.u.f2 }, c0 = new T.Color(o.farbe);
    const st = new T.Mesh(planetGeo, bruchMat(o.u.map, lu, [1, 1, 1], +(o.hell || 2))); st.scale.setScalar(o.r); st.visible = false; st.frustumCulled = false; st.material.uniforms.weit.value = o.gas ? 1.3 : 1.15; o.kipp.add(st);
    const glut = new T.Mesh(KUGEL, new T.ShaderMaterial({ uniforms: { treff: { value: V(1, 0, 0) }, k: { value: 0 }, zeit: ZEIT, gas: { value: o.gas ? 1 : 0 } }, vertexShader: GLUT_V, fragmentShader: GLUT_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glut.scale.setScalar(o.r * 1.004); glut.visible = false; glut.renderOrder = 1; o.mesh.add(glut);
    const kn = baueKnall(2600, 700, lu, [c0.r, c0.g, c0.b], true); kn.g.scale.setScalar(o.r); kn.weit.value = o.gas ? 1.25 : 1; o.g.add(kn.g); const kern = { r: o.r * (o.gas ? .36 : .30), pos: o.pos, sternton: [[1.25, .7, .36], .08] }; sonne(kern, tex, G); kern.g.visible = false; return o.wrack = { st, glut, kn, kern, t: -1 }; }
  function zerbrich(o) { const w = wrack(o); w.t = 0; o.kaputt = true; o.heil = { hover: o.hover, atmoK: o.atmoK, kernR: o.kernR }; o.hover = Math.max(o.hover, 4.3); o.atmoK = 0; o.kernR = w.kern.r * 1.1; o.mesh.visible = false; if (o.luft) o.luft.visible = false; w.glut.visible = false; w.st.rotation.y = o.mesh.rotation.y; w.st.material.uniforms.t.value = 0; w.st.visible = true; w.kn.los(); w.kern.g.visible = true; if (c.ort() === o) c.tafel(o); }
  function heile(o) { if (!o.kaputt) { if (o.wrack) o.wrack.glut.visible = false; return; } const w = o.wrack; o.kaputt = false; Object.assign(o, o.heil); o.mesh.visible = true; if (o.luft) o.luft.visible = true; w.st.visible = w.glut.visible = w.kern.g.visible = false; w.kn.aus(); w.t = -1; if (o.ringM) { o.u.ringWeg.value = 0; o.ringM.scale.setScalar(1); } if (o.eis) o.eis.scale.setScalar(1); if (c.ort() === o) c.tafel(o); }
  function wrackSchritt(o, dt, kam) { const w = o.wrack, z = w.t += dt, K = w.kern, gl = .22 + .78 * Math.exp(-z * .02); w.st.material.uniforms.t.value = z; w.kn.schritt(dt, px); K.u.auge.value.copy(kam.position).sub(o.pos); K.u.zeit.value = ZEIT.value; K.corona.quaternion.copy(kam.quaternion); K.u.fern.value = .22 * Math.exp(-z * .6); K.u.ton.value.set(1.05 * gl, .52 * gl * gl, .22 * gl * gl * gl); K.g.scale.setScalar(.8 + .5 * Math.exp(-z * .1)); K.corona.scale.setScalar(K.r * (5 + 9 * Math.exp(-z * .25))); K.mesh.rotation.y += dt * .04;
    if (o.ringM) { const k = weich(0, 9, z); o.u.ringWeg.value = k; o.ringM.scale.setScalar(1 + k * 1.6); } if (o.eis) { o.eis.scale.setScalar(1 + weich(0, 9, z) * 1.8); if (z > 9) o.eis.visible = false; } }

  // ---------- Ablauf ----------
  const S = { art: 'ruhe', was: '', T: 0, ziel: null, uhrF: 10, uhrP: 45, om: 0, d: V(), q: new T.Quaternion(), film: false, hinweis: false, erklaert: false, bebt: false };
  const drehe = (dt, q, rate) => { const w = F.quaternion.angleTo(q); S.om = misch(S.om, Math.min(rate, w * .9 + .01), Math.min(1, dt * 1.4)); F.quaternion.rotateTowards(q, S.om * dt); return w; }, weiter = art => { S.art = art; S.T = 0; };
  const beben = w => { if (c.ruhig()) return; if (w > 0) { c.wackel(w); S.bebt = true; } else if (S.bebt) { c.wackel(0); S.bebt = false; } };
  function abbruch() { strahlAus(); for (const o of ZIELE) if (!o.kaputt && o.wrack) o.wrack.glut.visible = false; if (S.was === 'F' && S.ziel?.da && !S.ziel.m.visible) { feld.stuecke[S.ziel.form].visible = false; S.ziel.m.visible = true; } beben(0); S.art = 'ruhe'; S.was = ''; S.ziel = null; S.film = false; S.uhrF = Math.max(S.uhrF, 15); S.uhrP = Math.max(S.uhrP, 40); if (c.film()?.an === 'waffe') c.film().aus(); }
  const seiteZu = (d, v) => v.crossVectors(d, OBEN).normalize(), eng = () => Math.min(1.6, 1 / Math.min(1, aspekt));
  function filmPlanet(o, dauer) { const f = c.film(); if (!f || f.an || c.karte()) return; const s = seiteZu(S.d, V()), R = o.r, e = eng(); f.spiele('waffe', [ // erst der Einschlag von der Seite, dann aus größerem Abstand, wie der Planet auseinanderfliegt
    { d: dauer, h: '', blick(k, t, P, B) { P.copy(o.pos).addScaledVector(S.d, -R * misch(3.1, 2.3, k) * e).addScaledVector(s, R * misch(4.4, 3.7, k) * e).addScaledVector(OBEN, R * .9); B.copy(o.pos).addScaledVector(S.d, -R * .45); return 40; } },
    { d: 7, h: '', blick(k, t, P, B) { P.copy(o.pos).addScaledVector(S.d, -R * 3.4 * e).addScaledVector(s, R * misch(6.5, 9.5, k) * e).addScaledVector(OBEN, R * misch(2.2, 3.4, k)); B.copy(o.pos); return 44; } }]); }
  function filmStation(dauer) { const f = c.film(); if (!f || f.an || c.karte()) return; const s = seiteZu(S.d, V()), e = eng(); f.spiele('waffe', [{ d: dauer, h: '', blick(k, t, P, B) { P.copy(FE.pos).addScaledVector(S.d, misch(1050, 900, k) * e).addScaledVector(s, 400 * e).addScaledVector(OBEN, 170); B.copy(FE.pos).addScaledVector(S.d, 120); return 44; } }]); }

  function schritt(dt, t, kam, frei) {
    ZEIT.value = t; px = c.hoehe() * .5 * kam.projectionMatrix.elements[5]; aspekt = kam.aspect; for (const o of ZIELE) if (o.kaputt) wrackSchritt(o, dt, kam);
    if (!frei) { if (S.art !== 'ruhe') abbruch(); if (c.art() === 'einsatz') { F.quaternion.copy(RUHE); for (const o of ZIELE) heile(o); } return; }
    if (!feld) { baueFeld(); zielQ(feld.g.position, LEER); F.quaternion.copy(LEER); } feldSchritt(dt); S.T += dt;
    const ab = pos.distanceTo(FE.pos), nah = ab < 7000, ort = c.ort(), amZiel = ZIELE.find(o => o === ort && !o.kaputt && !c.tief() && pos.distanceTo(o.pos) < o.r * 7) || null, schau = c.film()?.an === 'waffe';
    if (S.art === 'ruhe') { drehe(dt, LEER, .10); if (nah || amZiel) S.uhrP -= dt; if (nah) S.uhrF -= dt;
      const o = amZiel || (nah ? ZIELE.find(o => !o.kaputt) : null);
      if (o && S.uhrP < 0 && (!c.spricht() || S.uhrP < -25) && !c.karte()) { S.was = 'P'; S.ziel = o; S.fall = amZiel ? 'B' : 'A'; S.film = false; S.d.copy(o.pos).sub(FE.pos).normalize(); zielQ(o.pos, S.q); wrack(o); weiter('dreh'); ton.spiel('alarm'); c.rede('hw_warn_' + o.id); c.verkehr()?.raeume?.(S.d, 45); }
      else if (nah && S.uhrF < 0 && (S.uhrP > 14 || !ZIELE.some(o => !o.kaputt))) { const l = feld.felsen.filter(f => f.da && !(feld.stuecke[f.form].visible)); if (l.length) { S.was = 'F'; S.ziel = l[Math.floor(Math.random() * l.length)]; weiter('dreh'); if (!S.gesagt && !c.spricht()) { S.gesagt = true; c.rede('hw_fels'); } c.verkehr()?.raeume?.(felsOrt(S.ziel, a1).sub(FE.pos).normalize().clone(), 12); } else S.uhrF = 6; }
      return; }
    if (S.was === 'F') { const f = S.ziel, ziel = felsOrt(f, ende), st = feld.stuecke[f.form], lt = laut(ab, 5200); zielQ(ziel, S.q);
      if (S.art === 'dreh') { if (drehe(dt, S.q, .10) < .006 && S.T > 2) { weiter('laden'); ton.spiel('hw_schuss', lt); } }
      else if (S.art === 'laden') { drehe(dt, S.q, .10); const k = S.T / 1.5; zeigeStrahl(ziel, 1.5, 1.5, .10 + .25 * k, 1); glanz(glanzM, mund, 60 + 150 * k, .5 + k); TR.glut?.(1 + .5 * k); if (k >= 1) { weiter('feuer'); f.m.visible = false; st.position.copy(f.p); st.quaternion.copy(f.m.quaternion); st.scale.setScalar(f.r); st.material.uniforms.t.value = -1; st.material.uniforms.hitze.value = 0; st.visible = true; c.cockpit()?.blitz?.(.5 * lt, 0xffcc80); } }
      else if (S.art === 'feuer') { const z = S.T, k = z < .95 ? 1 : klemm(1 - (z - .95) / .3); zeigeStrahl(ziel, 9, 9, k, klemm(z / .12)); glanz(glanzM, mund, 230, 1.7 * k); glanz(glanzZ, ziel, f.r * (2 + 3 * z), 2.5 * k); TR.glut?.(1.7 - .7 * klemm(z)); st.material.uniforms.hitze.value = klemm(z / .7);
        if (z >= .7 && f.da) { f.da = false; f.t = 14 + Math.random() * 8; st.material.uniforms.t.value = 0; feld.kn.g.position.copy(f.p); feld.kn.g.scale.setScalar(f.r); feld.kn.los(); ton.spiel('knall', 1.3 * lt); c.blitz(.35 * lt); c.cockpit()?.blitz?.(lt, 0xffbf73); if (!S.erklaert && lt > .2 && !c.spricht()) { S.erklaert = true; c.rede('hw_fels'); } }
        beben(z > .7 && z < 1.5 ? .5 * lt * (1.5 - z) : 0); if (z > 1.5) { strahlAus(); beben(0); S.art = 'ruhe'; S.was = ''; S.ziel = null; S.uhrF = 24 + Math.random() * 12; } }
      return; }
    // Planet
    const o = S.ziel, w = o.wrack, R = o.r, TI = S.fall === 'B' ? 3.4 : 2.6, TB = TI + 6.6, TE = TB + 1.6, dp = pos.distanceTo(o.pos), beiP = klemm(1.3 - dp / (R * 14)), lt = Math.max(laut(ab, 6500), beiP, schau ? .9 : 0); ende.copy(o.pos).addScaledVector(S.d, -R * 1.001);
    if (S.art === 'dreh') { const rest = drehe(dt, S.q, .13); if (rest < .004 && S.T > 5) { weiter('laden'); ton.spiel('hw_laden', Math.max(lt, .35)); } }
    else if (S.art === 'laden') { const k = S.T / 6.5; zeigeStrahl(ende, 2, 2, .12 + .3 * k, 1); glanz(glanzM, mund, 80 + 300 * k * k, .5 + 1.3 * k); TR.glut?.(1 + 1.2 * k * k); c.cockpit()?.blitz?.(.45 * k * laut(ab, 4000) * dt * 4.2, 0xffcc80);
      if (S.fall === 'B' && !S.film && S.T > 2.3) { S.film = true; filmStation(6.5 - 2.3 + 1.9); }
      if (k >= 1) { weiter('feuer'); ton.spiel('hw_feuer', Math.max(lt, .4)); c.blitz(.55 * Math.max(laut(ab, 5000), schau ? 1 : 0)); } }
    else if (S.art === 'feuer') { const z = S.T, hin = o.kaputt, k = z < TE ? 1 : klemm(1 - (z - TE) / .6), gk = klemm((z - TI) / 6.6); if (hin) ende.copy(o.pos).addScaledVector(S.d, R * 2.5);
      zeigeStrahl(ende, 15, Math.max(40, R * .055), k, klemm(z / TI)); glanz(glanzM, mund, 400 + 40 * Math.sin(t * 31), 2.1 * k); TR.glut?.(2.4 - .5 * klemm(z / TE)); c.cockpit()?.blitz?.(1.3 * k * Math.max(laut(ab, 4000), beiP * .7) * dt * 4.2, 0xffd18c);
      if (S.fall === 'A' && !S.film && z > 1.5) { S.film = true; filmPlanet(o, TB - 1.5 + .8); }
      if (z >= TI && !hin) { w.glut.visible = true; w.glut.material.uniforms.k.value = gk; w.glut.material.uniforms.treff.value.copy(S.d).negate().applyQuaternion(o.mesh.getWorldQuaternion(q1).invert()); glanz(glanzZ, ende, R * (.45 + .95 * gk), (1.4 + .8 * gk) * k); beben((.12 + .5 * gk * gk) * Math.max(beiP, 0)); }
      if (z >= TB && !hin) { zerbrich(o); glanzZ.visible = false; ton.spiel('hw_bruch', Math.max(lt, .3)); c.blitz(Math.max(beiP, schau ? 1 : 0) * .95); c.cockpit()?.blitz?.(beiP * 2, 0xffcc8c); if (beiP > 0 && c.flug && c.art() === 'frei') c.flug.addScaledVector(a1.copy(pos).sub(o.pos).normalize(), 90); }
      if (hin) beben(Math.max(beiP, 0) * Math.max(0, 1.2 - w.t * .25));
      if (z >= TE + .6) { strahlAus(); beben(0); S.art = 'ruhe'; S.was = ''; S.ziel = null; S.uhrP = 110; S.uhrF = 30; S.om = 0; if (lt > .15 || beiP > 0) c.rede('hw_treffer', ...(S.hinweis ? [] : ['hw_neu'])), S.hinweis = true; } }
  }
  // Das Schiff kommt nicht durch die großen Brocken und nicht durch den Strahl
  function stoss(p, r = 1.2) { if (!feld || !W.triga.g.visible) return; if (p.distanceToSquared(feld.g.position) < 1400 * 1400) for (const f of feld.felsen) { if (!f.m.visible) continue; a1.copy(p).sub(feld.g.position).sub(f.p); const l = a1.length(), m = f.r * 1.08 + r; if (l < m) p.addScaledVector(a1, (m - l) / Math.max(l, .01)); }
    if (strahl.visible && SU.k.value > .5 && SU.r0.value > 5) { a1.copy(p).sub(strahl.position); a2.set(0, 0, -1).applyQuaternion(strahl.quaternion); const s = a1.dot(a2); if (s > 0 && s < SU.lang.value * SU.kopf.value) { a1.addScaledVector(a2, -s); const l = a1.length(), m = misch(SU.r0.value, SU.r1.value, s / SU.lang.value) + r + 6; if (l < m) { p.addScaledVector(a1.lengthSq() > 1e-6 ? a1 : a1.set(0, 1, 0), (m - l) / Math.max(l, .01)); c.blitz(.4); beben(.8); } } } }
  const WERTE = o => [['Zustand', 'zerstört'], ['Ursache', 'Hauptwaffe der Sternfessel'], ['Übrig', 'glühende Trümmer'], ['Wieder heil', 'nach dem Verlassen des Sternsystems']];
  return { schritt, stoss, werte: WERTE, get an() { return S.art !== 'ruhe'; }, get zustand() { return S; }, get feld() { return feld; },
    neu() { if (S.art !== 'ruhe') abbruch(); for (const o of ZIELE) heile(o); S.uhrF = 10; S.uhrP = 45; if (feld) F.quaternion.copy(LEER); }, // beim Verlassen des Sternsystems ist alles wieder heil
    pruefe(o, sek = 0) { if (!feld) return; S.was = 'P'; S.ziel = o; S.fall = 'A'; S.film = true; S.d.copy(o.pos).sub(FE.pos).normalize(); zielQ(o.pos, S.q); F.quaternion.copy(S.q); wrack(o); weiter('feuer'); S.T = sek; } }; // nur für die Prüfwerkzeuge: sofort feuern
}
