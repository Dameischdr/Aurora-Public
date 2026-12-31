// Cockpit der Aurora: eigenes Modell aus Blender mit vorberechnetem Licht (js/cockpitnetz.js), beschrifteten Tafeln und echten Werkstoffen.
// Eigene Szene, wird über das Weltall gezeichnet. Die Kamera sitzt im Ursprung und schaut nach -Z.
import * as T from '../lib/three-r187.js';
import { NETZ, DATEN } from './cockpitnetz.js';
import { baueBilder } from './cockpitbild.js';
import { saat } from './welt.js';
import { neuFuellen } from './schiff.js';
import { bauePilot } from './pilot.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), klemm = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), misch = (a, b, k) => a + (b - a) * k;
export const COCKPITBILDER = ['tafeln', 'licht', 'lack', 'leder', 'stoff', 'steppe'].map(n => 'cockpit_' + n);

// Umgebung für Spiegelungen: helle Fenster vorn und oben, warme Lichtleisten, bläuliche Bildschirme
function innenraum(r, alt) {
  const s = new T.Scene(), f = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; s.background = new T.Color(.10, .10, .105);
  f(0xdce8f6, 2.6, 0, 1.5, -8, 11, 7); f(0xdce8f6, 2.2, -8, 1.8, -1.5, 8, 5); f(0xdce8f6, 2.2, 8, 1.8, -1.5, 8, 5); f(0xdce8f6, 1.8, 0, 8, -2, 7, 6); f(0xffe2bd, 9, 0, 6.2, 5.5, 8, .5); f(0xffe2bd, 7, -3, 7, 4, .5, 6); f(0xffe2bd, 7, 3, 7, 4, .5, 6); f(0x8ec4ea, 1.1, 0, -4.6, -8, 3.4, 2); f(0x8ec4ea, 1.1, -4, -4.6, -7, 2.6, 2); f(0x8ec4ea, 1.1, 4, -4.6, -7, 2.6, 2);
  for (const x of [-4.4, 4.4]) { const m = new T.Mesh(new T.BoxGeometry(.7, 9, .4), new T.MeshBasicMaterial({ color: 0x0a0a0b })); m.position.set(x, 1, -6.4); s.add(m); }
  const p = new T.PMREMGenerator(r), t = p.fromScene(s, .025).texture; p.dispose(); return neuFuellen(r, alt, t);
}

export function baueCockpit(env, tex, bilder, r) {
  const s = new T.Scene(), g = new T.Group(); s.add(g); const spiegel = r ? innenraum(r) : env, roh = Uint8Array.from(atob(DATEN), c => c.charCodeAt(0)).buffer, N = NETZ;
  const sonne = new T.DirectionalLight(0xfff3e2, 2.6); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .1, far: 12 }); sonne.shadow.bias = -.0012; sonne.shadow.normalBias = .008; sonne.shadow.autoUpdate = false; const himmel = new T.HemisphereLight(0x7f93ad, 0x0c0d10, .32); s.add(sonne, sonne.target);
  // ---------- Werkstoffe ----------
  const li = Object.fromEntries(N.lampen.map(([n], i) => [n, i])), lampen = N.lampen.map(() => new T.Color(0, 0, 0)), grundlicht = N.lampen.map(([, f]) => new T.Color(...f));
  for (const n of COCKPITBILDER) { const t = tex[n]; t.flipY = false; t.colorSpace = n === 'cockpit_tafeln' ? T.SRGBColorSpace : T.NoColorSpace; if (n === 'cockpit_licht') { t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.anisotropy = 1; } else if (n !== 'cockpit_tafeln') t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; }
  const U = { lampen: { value: lampen }, tafeln: { value: tex.cockpit_tafeln }, licht: { value: tex.cockpit_licht }, lmax: { value: V(...N.max) }, hF: { value: new T.Color() }, kF: { value: new T.Color() }, sF: { value: new T.Color() }, schrift: { value: 0 } };
  const stoff = (fein, o = {}) => { const m = new T.MeshStandardMaterial({ envMap: spiegel, roughness: 1, metalness: 1, shadowSide: T.DoubleSide }), { masse = 1, tiefe = .5, karte = false, klein = false, mulde = .3 } = o; m.defines = { STANDARD: '', LAMPEN: lampen.length, ...(karte && { KARTE: '' }), ...(klein && { KLEIN: '' }), ...(fein && { FEIN: '' }) };
    m.onBeforeCompile = q => { Object.assign(q.uniforms, U, { fein: { value: fein && tex['cockpit_' + fein] }, feinW: { value: V(1 / masse, tiefe, mulde) } });
      q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 aF, aA; attribute vec2 aU; uniform vec3 lampen[LAMPEN]; varying vec3 vF, vLp, vP, vN0; varying vec3 vR; varying vec2 vU;
        #ifdef KARTE
          attribute vec2 aL; varying vec2 vL;
        #else
          attribute vec3 aV; varying vec3 vV;
        #endif
        #ifdef KLEIN
          attribute vec3 iF, iV; attribute float iL;
        #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
        vF = aF.rgb; vU = aU; vP = position; vN0 = normal; int lp = int(aA.z * 255. + .5);
        #ifdef KARTE
          vL = aL;
        #else
          vV = aV;
        #endif
        #ifdef KLEIN
          vF *= mix(vec3(1.), iF, aF.a); vV *= iV; if (lp > 0) lp = int(iL + .5);
        #endif
        vLp = lampen[lp]; vR = vec3(aA.xy, lp > 0 ? 1. : 0.);`);
      q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tafeln, licht; uniform vec3 lmax, hF, kF, sF; uniform float schrift; varying vec3 vF, vLp, vP, vN0; varying vec3 vR; varying vec2 vU;
        #ifdef KARTE
          varying vec2 vL;
        #else
          varying vec3 vV;
        #endif
        #ifdef FEIN
          uniform sampler2D fein; uniform vec3 feinW; uniform mat3 normalMatrix; float mulde = .5;
        #endif`).replace('#include <map_fragment>', `
        #ifndef KLEIN
          vec3 tf = texture2D(tafeln, vU).rgb; float hell = max(tf.r, max(tf.g, tf.b));
        #else
          vec3 tf = vec3(1.); float hell = 1.;
        #endif
        diffuseColor.rgb = pow(vF, vec3(2.2)) * tf;
        #ifndef KLEIN
          diffuseColor.rgb *= 1. - .72 * vR.z;
        #endif
        #ifdef FEIN
          vec3 fg = abs(normalize(vN0)); fg = pow(fg, vec3(6.)); fg /= fg.x + fg.y + fg.z; vec3 fx = texture2D(fein, vP.zy * feinW.x).rgb, fy = texture2D(fein, vP.xz * feinW.x).rgb, fz = texture2D(fein, vP.xy * feinW.x).rgb;
          mulde = fx.b * fg.x + fy.b * fg.y + fz.b * fg.z; fx.xy = fx.xy * 2. - 1.; fy.xy = fy.xy * 2. - 1.; fz.xy = fz.xy * 2. - 1.; diffuseColor.rgb *= 1. + (mulde - .5) * feinW.z * 2.;
        #endif`).replace('#include <roughnessmap_fragment>', `float roughnessFactor = vR.x;
        #ifdef FEIN
          roughnessFactor = clamp(roughnessFactor + (.5 - mulde) * .22 * (1. - vR.y), .05, 1.);
        #endif`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vR.y;').replace('#include <normal_fragment_maps>', `
        #ifdef FEIN
          { vec3 fn = vec3(0., fx.y, fx.x) * fg.x + vec3(fy.x, 0., fy.y) * fg.y + vec3(fz.xy, 0.) * fg.z; normal = normalize(normalMatrix * normalize(normalize(vN0) + fn * feinW.y * (1. - vR.y * .8))); }
        #endif`).replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vLp * hell;
        #ifndef KLEIN
          float grundhell = dot(textureLod(tafeln, vU, 5.).rgb, vec3(.33)); totalEmissiveRadiance += vec3(1., .86, .66) * smoothstep(.16, .5, hell - grundhell) * tf * schrift * (1. - vR.z);
        #endif`).replace('#include <lights_fragment_maps>', `
        #ifdef KARTE
          vec3 lk = texture2D(licht, vL).rgb;
        #else
          vec3 lk = vV;
        #endif
        lk *= lk * lmax; vec3 ein = hF * lk.x + kF * lk.y + sF * lk.z; irradiance += ein * PI; radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * ein * 1.5;`); }; m.customProgramCacheKey = () => 'cockpit' + fein + karte + klein; return m; };
  // ---------- Netze ----------
  const feld = ([o, n], A) => new A(roh, o, n), geo = (d, karte) => { const q = new T.BufferGeometry(), n = d.n, p = feld(d.p, Int16Array), o = feld(d.o, Int8Array), f = feld(d.f, Uint16Array), P = new Float32Array(n * 3), O = new Float32Array(n * 3), F = new Uint8Array(n * 4), A = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = d.m[k] + p[i * 3 + k] / 32767 * d.g[k]; let x = o[i * 2] / 127, y = o[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z); O[i * 3] = x / l; O[i * 3 + 1] = y / l; O[i * 3 + 2] = z / l; const c = N.palette[f[i]]; F.set([c[0], c[1], c[2], c[5]], i * 4); A.set([c[3], c[4], c[6], 0], i * 4); }
    const a = (k, w, j, u) => q.setAttribute(k, new T.BufferAttribute(w, j, u)); a('position', P, 3); a('normal', O, 3); a('aF', F, 4, true); a('aA', A, 4, true); a('aU', feld(d.u, Uint16Array), 2, true); if (karte) a('aL', feld(d.l, Uint16Array), 2, true); if (d.v) { const v = feld(d.v, Uint8Array), w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) w.set([v[i * 3], v[i * 3 + 1], v[i * 3 + 2], 255], i * 4); a('aV', w, 4, true); } q.setIndex(new T.BufferAttribute(feld(d.i, Uint16Array), 1)); return q; };
  const M = { lack: stoff('lack', { karte: true, masse: .09, tiefe: .35, mulde: .02 }), leder: stoff('leder', { karte: true, masse: .22, tiefe: 1.5, mulde: .22 }), stoff: stoff('stoff', { karte: true, masse: .05, tiefe: .9, mulde: .4 }), steppe: stoff('steppe', { karte: true, masse: .42, tiefe: .9, mulde: .22 }) }, teilM = stoff('leder', { masse: .10, tiefe: .5, mulde: .06 }), kleinM = stoff(null, { klein: true });
  for (const [k, d] of Object.entries(N.netze)) { const m = new T.Mesh(geo(d, true), M[k]); m.castShadow = m.receiveShadow = true; g.add(m); }
  for (const [k, d] of Object.entries(N.inst)) { const q = geo(N.formen[k]), t = feld(d.t, Float32Array), m = new T.InstancedMesh(q, kleinM, d.n), A = new T.Matrix4(), p = V(), w = new T.Quaternion(), e = V(); for (let i = 0; i < d.n; i++) { const o = i * 8; m.setMatrixAt(i, A.compose(p.fromArray(t, o), w.fromArray(t, o + 3), e.setScalar(t[o + 7]))); } q.setAttribute('iF', new T.InstancedBufferAttribute(feld(d.f, Uint8Array), 3, true)); q.setAttribute('iV', new T.InstancedBufferAttribute(feld(d.v, Uint8Array), 3, true)); q.setAttribute('iL', new T.InstancedBufferAttribute(feld(d.l, Uint8Array), 1)); m.frustumCulled = false; m.receiveShadow = k !== 'naht'; g.add(m); }
  const teile = {}, matrix = a => new T.Matrix4().set(...a.flat()), teil = (n, eltern, lage) => { const d = N.teile[n], m = new T.Mesh(geo(d), teilM); m.castShadow = m.receiveShadow = true; if (lage) { (lage === true ? matrix(d.lage) : lage).decompose(m.position, m.quaternion, m.scale); m.rotation.reorder('YXZ'); } eltern.add(m); return teile[n] = m; };
  const saeule = teil('saeule', g, true), horn = teil('horn', saeule), hebel = [0, 1].map(i => teil('hebel' + i, g, true)), hebelR = hebel.map(h => h.rotation.x);
  // Startkonsole: klappt vor dem Start vor die Scheibe und danach nach oben weg
  const konsole = teil('konsole', g), kInv = matrix(N.teile.konsole.lage).invert(), module = [0, 1, 2, 3].map(i => { const m = new T.Group(); m.position.set(-.345 + i * .23, 0, 0); konsole.add(m); const h = teil('k_teil' + i, konsole, kInv.clone().multiply(matrix(N.teile['k_teil' + i].lage))); return { m, h, z: h.position.z, arm: i === 0 || i === 3 }; });
  // ---------- Bildschirme ----------
  const B = baueBilder(bilder, N.regionen), glas = [], sM = n => { const m = new T.MeshStandardMaterial({ color: 0x040506, roughness: .16, metalness: 0, envMap: spiegel, envMapIntensity: .2, emissive: 0xffffff, emissiveMap: B.L[n].t, emissiveIntensity: 1 }); glas.push(m); return m; };
  for (const [n, d] of Object.entries(N.schirme)) { const m = new T.Mesh(new T.PlaneGeometry(d.w, d.h), sM(n)); matrix(d.m).decompose(m.position, m.quaternion, m.scale); m.receiveShadow = true; g.add(m); }
  { const q = geo(N.anzeigen), u = feld(N.anzeigen.u, Uint16Array), w = new Float32Array(u.length); for (let i = 0; i < u.length; i += 2) { w[i] = u[i] / 65535; w[i + 1] = u[i + 1] / 65535 * 4; } q.setAttribute('uv', new T.BufferAttribute(w, 2)); const m = new T.Mesh(q, sM('klein')); m.receiveShadow = true; g.add(m); }
  // ---------- Blickfeldanzeige: beschichtete Glasscheibe in zwei Haltern ----------
  const f = new T.Shape(), gw = .432, go = .245, gu = -.300, gr = .040; f.moveTo(-gw + gr, gu); f.lineTo(gw - gr, gu); f.quadraticCurveTo(gw, gu, gw, gu + gr); f.lineTo(gw, go - gr); f.quadraticCurveTo(gw, go, gw - gr, go); f.lineTo(-gw + gr, go); f.quadraticCurveTo(-gw, go, -gw, go - gr); f.lineTo(-gw, gu + gr); f.quadraticCurveTo(-gw, gu, -gw + gr, gu);
  const scheibe = new T.Mesh(new T.ShapeGeometry(f, 8), new T.MeshStandardMaterial({ color: 0x020806, roughness: .06, metalness: 0, envMap: spiegel, envMapIntensity: .3, transparent: true, opacity: .20, depthWrite: false })), kantenM = new T.MeshBasicMaterial({ color: 0x6fb79c, transparent: true, opacity: .4, depthWrite: false }), pk = f.getPoints(8).map(p => V(p.x, p.y, 0)); pk.pop();
  const kante = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pk, true, 'catmullrom', 0), 160, .0016, 5, true), kantenM); for (const m of [scheibe, kante]) { m.position.z = -1.203; m.renderOrder = 7; g.add(m); }
  const hud = new T.Mesh(new T.PlaneGeometry(.84, .54), new T.MeshBasicMaterial({ map: B.L.hud.t, transparent: true, depthWrite: false, color: new T.Color(.10, 1.25, .58) })); hud.position.set(0, -.0275, -1.2); hud.renderOrder = 8; g.add(hud);

  // ---------- Frontscheibe: Staub und feine Kratzer, die nur im Gegenlicht der Sonne aufleuchten ----------
  const staubBild = () => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), R = saat(11); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 26; i++) { const a = R() * 1024, b = R() * 1024, q = 60 + R() * 170, v = x.createRadialGradient(a, b, 0, a, b, q); v.addColorStop(0, `rgba(255,255,255,${.03 + R() * .05})`); v.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = v; x.fillRect(0, 0, 1024, 1024); } x.lineCap = 'round'; for (let i = 0; i < 420; i++) { const a = R() * 1024, b = R() * 1024, w = R() * 6.3, l = 8 + R() * 60; x.strokeStyle = `rgba(255,255,255,${.04 + R() * .16})`; x.lineWidth = .5 + R() * .6; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(w) * l, b + Math.sin(w) * l, a + Math.cos(w + .5) * l * 1.8, b + Math.sin(w + .5) * l * 1.8); x.stroke(); } for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(255,255,255,${.1 + R() * R() * .8})`; x.beginPath(); x.arc(R() * 1024, R() * 1024, .4 + R() * R() * 1.5, 0, 7); x.fill(); } const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
  const glasM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: staubBild() }, w: { value: V() }, f: { value: new T.Color() } }, vertexShader: 'varying vec2 u; varying vec3 p; void main() { u = uv; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D t; uniform vec3 w, f; varying vec2 u; varying vec3 p; void main() { float c = max(dot(normalize(p), w), 0.), s = pow(c, 5.) * .05 + pow(c, 26.) * .16 + pow(c, 160.) * .5; float d = texture2D(t, u).r; gl_FragColor = vec4(f * (d * s + pow(c, 40.) * .012 + pow(c, 9.) * .016 + pow(c, 3.) * .006), 1.); }' });
  const frontglas = (() => { const q = [[1.03, -.52, -1.33], [1.0, -.05, -1.20], [.84, .50, -1.0], [.55, .89, -.70]].map(p => V(...p)), l = new T.CatmullRomCurve3(q), n = 14, m = 18, P = [], W = [], I = []; for (let i = 0; i <= n; i++) { const a = l.getPoint(i / n); for (let j = 0; j <= m; j++) { const k = j / m * 2 - 1; P.push(a.x * k, a.y + (1 - k * k) * (i / n > .5 ? .10 : .02), a.z - (1 - k * k) * .22); W.push(j / m * 1.2, i / n); if (i && j) { const e = i * (m + 1) + j; I.push(e - 1, e, e - m - 2, e, e - m - 1, e - m - 2); } } } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(W, 2)); o.setIndex(I); const w = new T.Mesh(o, glasM); w.renderOrder = 6; w.frustumCulled = false; g.add(w); return w; })();

  // Spiegelbild der leuchtenden Tafel unten in der Frontscheibe: am Tag kaum zu sehen, auf der Nachtseite deutlich
  const spiegelBild = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), R = saat(31); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256); x.globalCompositeOperation = 'lighter'; const fleck = (a, b, w, h, f, n = 8, k = 1) => { for (let i = n - 1; i >= 0; i--) { const e = i * 3; x.fillStyle = `rgba(${f},${(.030 + .020 * (n - i)) * k})`; x.fillRect(a - w / 2 - e, b - h / 2 - e * .55, w + 2 * e, h + 1.1 * e); } };
    fleck(256, 240, 96, 9, '70,150,205', 6); fleck(150, 238, 70, 8, '60,135,190', 6); fleck(362, 238, 70, 8, '60,135,190', 6); for (const q of [66, 92, 420, 446]) fleck(q, 238, 10, 5, '200,205,210', 4, .6); for (let i = 0; i < 26; i++) fleck(120 + i * 10.6 + R() * 3, 231 + R() * 3, 3, 1.5, R() < .25 ? '90,255,130' : '255,170,70', 3, .8); fleck(256, 250, 330, 5, '255,190,120', 5, .3); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const spiegelM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: spiegelBild() }, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = vec2(uv.x / 1.2, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; void main() { vec3 c = texture2D(t, u).rgb; gl_FragColor = vec4(c * c * k, 1.); }' }), glasbild = new T.Mesh((() => { const q = frontglas.geometry.clone(), m = 18, I = []; for (let i = 1; i <= 2; i++) for (let j = 1; j <= m; j++) { const e = i * (m + 1) + j; I.push(e - 1, e, e - m - 2, e, e - m - 1, e - m - 2); } q.setIndex(I); return q; })(), spiegelM); glasbild.renderOrder = 6; glasbild.frustumCulled = false; g.add(glasbild);
  // Der Pilot: Hände an Horn und Schubhebeln, Körper und Beine
  const pilot = bauePilot(g, teile, spiegel, U);

  const lampe = (n, k, f) => { const c = lampen[li[n]]; if (c) c.copy(f || grundlicht[li[n]]).multiplyScalar(k); }, GR = new T.Color(.10, 1, .30), OR = new T.Color(1, .34, .05), RT = new T.Color(1, .08, .04), wd = V(), schein = new T.Color(), blitzF = new T.Color(0, 0, 0), bf = new T.Color(), kp = V(), kv = V(), kzl = V(), a = V(), qi = new T.Quaternion(); let klapp = 0, hx = 0, hy = 0, uhr = 0, runde = 0, tag = .3, zuLetzt = '', altTempo = null, besch = 0, altTreffer = 0, feinde = 0, warnT = .4, altModus = '', tunnel = false, kr = 0, krv = 0;
  const reihe = ['hud', 'mitte', 'hud', 'links', 'hud', 'rechts', 'hud', 'klein']; let erst = true, bildNr = 0;
  // Kontakte fürs Radar: alles im Gefecht, vom Schiff aus gesehen (x nach rechts, y voraus, h nach oben, e Entfernung)
  const radar = d => () => { const L = []; if (!d.kampf || !d.pos) return L; qi.copy(d.lage).invert(); for (const o of d.kampf.dinge) { if (!o.m?.visible) continue; o.m.getWorldPosition(a).sub(d.pos).applyQuaternion(qi); L.push({ x: a.x, y: -a.z, h: a.y, e: a.length(), art: o.feind ? 2 : o.freund ? 1 : o.sammeln ? 3 : 0, gross: !!o.gross }); } return L; };
  // Helles Licht von draußen (Treffer, Explosion, Hauptwaffe der Sternfessel): wirft kurz Licht ins Cockpit und klingt schnell ab
  const blitz = (k = 1, f = 0xffffff) => { blitzF.add(bf.set(f).multiplyScalar(k)); const m = Math.max(blitzF.r, blitzF.g, blitzF.b); if (m > 5) blitzF.multiplyScalar(5 / m); };
  const api = { szene: s, g, sonne, himmel, module, blitz, pilot, neuGrafik() { if (r) innenraum(r, spiegel); }, schritt(dt, d) {
      sonne.shadow.needsUpdate = erst || ++bildNr % 2 === 0; api.letzte = d; const c = d.check, st = d.strom ?? 1, z = d.zeit, k = Math.min(1, dt * 7), blink = (t, w = .5) => (t % 1) < w ? 1 : 0; klapp += ((c ? 1 : 0) - klapp) * Math.min(1, dt * (c ? 3 : 1.6));
      konsole.visible = klapp > .01; konsole.position.set(0, .335 + (1 - klapp) * .75, -1.04 - (1 - klapp) * .10); konsole.rotation.set(.30, 0, 0);
      // Echte Werte: Schild, Hitze eines nahen Sterns, Sog des Schwarzen Lochs, Treffer, Schatten eines Planeten
      const sch = klemm(d.schild ?? 1), heiss = klemm(((d.stern || 0) - .12) / .62), sg = d.sog || 0, tr = d.treffer || 0, nacht = c ? 0 : klemm(d.nacht || 0), leise = d.ruhig ? .3 : 1, haupt = !c && ((d.gefecht && sch < .3) || heiss > .75 || sg > .55), vorsicht = !c && ((d.gefecht && sch < .6) || heiss > .35 || sg > .05); d.heiss = heiss; d.haupt = haupt; d.kontakte = radar(d);
      if (tr > altTreffer + .3) { blitz(1.5, 0xa8d4ff); kv.set((Math.random() - .5) * .5, (Math.random() - .3) * .35, .25).multiplyScalar(leise); krv += (Math.random() - .5) * .5 * leise; } altTreffer = tr;
      if (d.kampf) { let nf = 0; for (const o of d.kampf.dinge) if (o.feind) nf++; if (d.gefecht && nf < feinde) blitz(.9, 0xffa25a); feinde = nf; }
      const imTunnel = !!d.sprung && d.kmh === '---'; if (imTunnel !== tunnel) { tunnel = imTunnel; blitz(2.2, 0xc4d6ff); kv.z += (imTunnel ? -.55 : .40) * leise; }
      // Licht: Himmel durch die Scheiben, Kabinenlampen, Schein der Bildschirme, Rückstrahlung der Sonne. Auf der Nachtseite fällt die Sonne weg, Lampen und Bildschirme werden gedimmt.
      sonne.intensity *= 1 - nacht; blitzF.multiplyScalar(Math.exp(-dt * 4.2)); const bl = Math.max(blitzF.r, blitzF.g, blitzF.b);
      const h = himmel.intensity, tg = (h * h * .52 + h * .16) * (1 - .55 * nacht); tag += (tg - tag) * Math.min(1, dt * 3); wd.copy(sonne.position).normalize(); const ein = klemm(wd.y * .6 - wd.z * .75 + .15) * sonne.intensity / 3; const pl = d.schein; if (pl) schein.set(pl.f).multiplyScalar(pl.k * .85); else schein.setRGB(0, 0, 0); U.hF.value.setRGB(.62 * tag + .30 * ein + schein.r + blitzF.r, .74 * tag + .27 * ein + schein.g + blitzF.g, 1.0 * tag + .235 * ein + schein.b + blitzF.b); const ka = (.16 + st * .84) * 1.15 / (1 + tag * .5) * (1 - .62 * nacht); U.kF.value.setRGB(1.0 * ka, .90 * ka, .77 * ka); const sc = st * (.7 + .3 * d.tempo) * 2.2 * (1 - .22 * nacht); U.sF.value.setRGB(.34 * sc, .62 * sc, .95 * sc); U.schrift.value = st * .55 / (1 + tag) * (1 + nacht);
      const hell = tag + ein * .5 + ka * .16 + (pl ? pl.k * .5 : 0) + bl * .4; for (const m of glas) { m.envMapIntensity = .10 + hell * .22; m.emissiveIntensity = st * (1.0 + tag * .5) * (1 - .32 * nacht); } frontglas.visible = wd.z < -.1 && sonne.intensity > 1; glasM.uniforms.w.value.copy(wd); glasM.uniforms.f.value.setRGB(1, .95, .86).multiplyScalar(sonne.intensity * .9); scheibe.material.envMapIntensity = .2 + hell * .5; scheibe.material.opacity = .20 + .24 * klemm(Math.max(pl ? pl.k : 0, tag * .5)); kantenM.opacity = .16 + klemm(hell * .35, 0, .5);
      glasbild.visible = st > .05; spiegelM.uniforms.k.value = st * (.05 + .38 * nacht + .07 * (1 - klemm(ein * 2.5))) / (1 + tag * 2 + bl);
      // Lampen: Hauptwarnung blinkt rot bei schwachem Schild, Hitze, Sog und Treffern, Vorsicht gelb davor
      const ruck = d.wackel > .30; lampe('warnung', (ruck && blink(z * 2)) || (haupt && blink(z * 2.5)) || tr > .5 || (c && !c.an[0] && blink(z)) ? 2.4 : .02); lampe('achtung', c && !c.an.every(Boolean) ? .5 + blink(z) * 1.2 : d.sprung ? 1.4 : vorsicht ? .5 + blink(z * 1.2) * .9 : .02); lampe('strom', st * 1.1); lampe('luke', !c || c.an[1] ? 1.1 * st : 0); lampe('pumpen', c && !c.an[2] ? (c.pumpt ? .4 + blink(z * 3) * 1.4 : .9 * st) : .03); lampe('arme', !c || c.an[3] ? 1.1 * st : 0); lampe('sprung', d.sprung ? 2.2 : d.lade > .99 && !c ? 1.2 : .06); if (d.gefecht && sch < .3) lampe('schild', st * blink(z * 3) * 1.8, RT); else lampe('schild', st * (.25 + sch * .65)); lampe('auto', st * (Math.abs(d.lenkX) + Math.abs(d.lenkY) < .02 ? 1.2 : .05)); lampe('licht', st); lampe('tasten', st * .75 * (1 - .3 * nacht)); lampe('rand', st * .55 * (1 - .35 * nacht)); lampe('kabine', (.3 + st * 2.6) * (1 - .6 * nacht));
      for (let i = 0; i < 10; i++) lampe('g' + i, st * (Math.sin(z * (.23 + (i % 7) * .09) + i * 2.1) > (i % 3 ? -.6 : .35) ? 1.3 : .05));
      const dr = c ? c.druck : 0; for (let i = 0; i < 10; i++) lampe('p' + i, dr * 10 > i + .3 ? 1.5 : .02);
      if (klapp > .01) module.forEach((m, i) => { const an = c?.an[i], b = c?.aktiv === i ? .5 + .5 * Math.sin(z * 7) : 0; lampe('k' + i, c ? an ? 2.2 : .05 + b * 4 : 0, an ? GR : OR); const f = Math.min(1, dt * 14); if (m.arm) m.h.rotation.x += ((an ? -.5 : .5) - m.h.rotation.x) * f; else m.h.position.z += (m.z - (an || (i === 2 && c?.pumpt) ? .009 : 0) - m.h.position.z) * f; });
      // Steuerhorn, Schubhebel
      hx += (d.lenkX - hx) * k; hy += (d.lenkY - hy) * k; horn.rotation.z = -hx * .7; saeule.position.z = -.80 + hy * .05; saeule.rotation.x = -.32 - hy * .07; hebel.forEach((q, i) => { const w = hebelR[i] + .72 - klemm(d.gas, 0, 1.1) * 1.40; q.rotation.x += (w - q.rotation.x) * Math.min(1, dt * 6); });
      // Kopf des Piloten: gibt bei Schub, Bremsen, Kurven, Treffern und im Sprung nach (Feder mit Dämpfung). Das Cockpit bewegt sich entgegengesetzt; bei „weniger Bewegung“ nur noch ein Drittel und ohne Zittern.
      const f = Math.min(dt, .05), be = altTempo === null ? 0 : klemm((d.tempo - altTempo) / Math.max(dt, .004), -.7, .7); altTempo = d.tempo; besch += (be - besch) * Math.min(1, dt * 5);
      kzl.set(-hx * .012, (-Math.abs(hx) * .003 - hy * .005) * leise, (-besch * .040 - (tunnel ? .010 : 0)) * leise); kv.addScaledVector(a.copy(kzl).sub(kp), 70 * f).multiplyScalar(Math.exp(-f * 9)); kp.addScaledVector(kv, f); krv += -kr * 80 * f; krv *= Math.exp(-f * 8); kr += krv * f;
      const zit = d.ruhig ? 0 : klemm((d.gas - .82) * 5) * .0011 + (d.sprung ? .0016 : 0), zf = () => (Math.random() - .5) * 2;
      hud.visible = !c && st > .02; hud.material.opacity = (d.sprung ? .75 : .92) * st; g.position.set(kp.x + d.wackel * (Math.random() - .5) * .012 + zit * zf(), d.hoch + kp.y + d.wackel * (Math.random() - .5) * .016 + zit * zf(), kp.z); g.rotation.set(-kp.z * .30, 0, hx * .012 + kr * .05);
      pilot.schritt(hell);
      // Klang: leises Rauschen der Kabine, ein Klick beim Umschalten, Warnton solange die Hauptwarnung brennt
      const tn = d.ton; if (tn) { tn.kabine?.(st); const modus = [!!d.sprung, d.einheit].join(); if (altModus && modus !== altModus) tn.spiel('klack'); altModus = modus; if (haupt) { warnT -= dt; if (warnT <= 0) { warnT = 2.2; tn.spiel('piep'); } } else warnT = .4; }
      // Bildschirme abwechselnd neu zeichnen
      const art = [!!c, !!d.sprung, d.ziel?.id, !!d.gefecht].join(); if (erst || art !== zuLetzt) { for (const n of ['hud', 'mitte', 'links', 'rechts', 'klein']) B.male(n, d); erst = false; zuLetzt = art; } uhr -= dt; if (uhr < 0) { uhr = Math.max(uhr + .025, 0); const n = reihe[runde = (runde + 1) % reihe.length]; if (n !== 'hud' || hud.visible) B.male(n, d); }
    } };
  // Nur für die Prüfwerkzeuge: Zustand zum Nachmessen
  if (window.pruefung) { api.stand = () => ({ blitz: Math.max(blitzF.r, blitzF.g, blitzF.b), kopf: kp.toArray(), dreh: kr, sonne: sonne.intensity, spiegel: spiegelM.uniforms.k.value, horn: horn.rotation.z, hebel: hebel[0].rotation.x, lampen: Object.fromEntries(['warnung', 'achtung', 'schild'].map(n => [n, Math.max(...lampen[li[n]].toArray())])) }); window.cockpitPruef = api; } return api;
}
