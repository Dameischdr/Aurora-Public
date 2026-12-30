// Feine Karten: große Planetenbilder in Kacheln. Geladen wird nur, was man aus der Nähe gerade sieht. So bleibt der Speicher klein.
import * as T from '../lib/three-r187.js';
import { entpacke, TEILE, PX, HOCH, ZAHL as STREIFEN } from './bildwerk.js';

// Stapel gleich großer Bilder direkt auf der Grafikkarte, ohne zweite Kopie im Arbeitsspeicher
export function stapel(r, n, px, art) {
  const gl = r.getContext(), [innen, form] = { rgb: [gl.SRGB8_ALPHA8, gl.RGBA], rg: [gl.RG8, gl.RG], r: [gl.R8, gl.RED] }[art], t = gl.createTexture(), A = gl.TEXTURE_2D_ARRAY, ext = gl.getExtension('EXT_texture_filter_anisotropic');
  const an = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(A, t); };
  an(); gl.texStorage3D(A, Math.log2(px) + 1, innen, px, px, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(A, k, v); if (ext) gl.texParameterf(A, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(art === 'rgb' ? 8 : 4, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); r.resetState(); let zw = null, fb = null, dran = 0;
  return { px, textur: new T.ExternalTexture(t),
    setze(bilder) { // [[Platz, Bild], …]
      an(); for (const k of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_IMAGES]) gl.pixelStorei(k, 0); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      for (const [i, b] of bilder) { gl.texSubImage3D(A, 0, 0, 0, i, px, px, 1, form, gl.UNSIGNED_BYTE, b); b.close?.(); } gl.generateMipmap(A); r.resetState(); },
    // Ein Streifen aus dem Bildwerk. Er geht erst in ein kleines Zwischenbild, das die Grafikkarte gerade nicht benutzt, und wird dort in die Karte kopiert. So muss niemand warten.
    streifen(i, s, daten) {
      if (!zw) { zw = Array.from({ length: 8 }, () => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, innen, PX, HOCH); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); return x; }); fb = gl.createFramebuffer(); }
      const x = zw[dran = (dran + 1) % zw.length]; gl.activeTexture(gl.TEXTURE0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const k of [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_PIXELS]) gl.pixelStorei(k, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.bindTexture(gl.TEXTURE_2D, x); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PX, HOCH, form, gl.UNSIGNED_BYTE, daten);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); gl.bindTexture(A, t); for (const [l, qx, qy, zx, zy, b, h] of TEILE[s]) gl.copyTexSubImage3D(A, l, zx, zy, i, qx, qy, b, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); },
    weg() { gl.deleteTexture(t); if (zw) { for (const x of zw) gl.deleteTexture(x); gl.deleteFramebuffer(fb); zw = null; } r.resetState(); } };
}
// Kacheln entpacken lassen: im Arbeiter, sonst häppchenweise hier. melde(Streifen, Daten) kommt 24-mal
const werk = (() => {
  let w = null, nr = 0; const offen = new Map(), hier = (d, m) => entpacke(d, m, () => new Promise(f => setTimeout(f, 20)));
  const start = () => w ||= new Promise(ja => { let a; const nein = () => { a?.terminate(); for (const o of offen.values()) o.nein(Error('Arbeiter')); offen.clear(); ja(null); w = Promise.resolve(null); }; try { a = new Worker(new URL('./bildwerk.js', import.meta.url), { type: 'module' }); } catch { return nein(); } const uhr = setTimeout(nein, 5000); a.onerror = nein; a.onmessage = e => { const x = e.data; if ('bereit' in x) { clearTimeout(uhr); x.bereit ? ja(a) : nein(); return; } const o = offen.get(x.nr); if (!o) return; if (x.d) o.melde(x.s, x.d); else { offen.delete(x.nr); if (x.fehler) { o.nein(Error(x.fehler)); nein(); } else o.ja(); } }; });
  return { start, async kachel(pfad, melde) { const a = await fetch(pfad); if (!a.ok) throw Error(pfad); const d = await a.arrayBuffer(), arb = await start(); if (!arb) return hier(d, melde); const n = ++nr; return new Promise((ja, nein) => { offen.set(n, { melde, ja, nein }); arb.postMessage({ nr: n, daten: d }, [d]); }); } };
})();
export async function bild(pfad, opt = {}, aus) { const a = await fetch(pfad); if (!a.ok) throw Error(pfad); const b = await a.blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...opt }; return aus ? Promise.all(aus.map(q => createImageBitmap(b, ...q, o))) : createImageBitmap(b, o); }

const KLEIN = Math.min(screen.width, screen.height) < 600; // Telefone bekommen kleinere Karten

// ---------- Florida ----------
// Fünf ineinanderliegende Luftbilder rund um den Startplatz, senkrecht von oben gesehen. Breite in Kilometern:
export const FLORIDA = [3200, 520, 84, 14, 2.4];
export function baueFlorida(r) {
  const u = { fl: { value: null }, flw: { value: null }, flAn: { value: 0 } }; let st = null, sw = null, lauf = 0, warten = null;
  return { u, get da() { return !!st; },
    laden() { return warten ||= (async () => { const nr = ++lauf, px = KLEIN ? 1024 : 2048, k = px < 2048 ? { resizeWidth: px, resizeHeight: px, resizeQuality: 'high' } : {};
      try { const [w, ...b] = await Promise.all([bild('tex/florida/wasser.jpg', {}, FLORIDA.map((_, i) => [0, i * 1024, 1024, 1024])), ...FLORIDA.map((_, i) => bild(`tex/florida/stufe_${i + 1}.jpg`, k))]); if (nr !== lauf) return; st = stapel(r, 5, px, 'rgb'); sw = stapel(r, 5, 1024, 'r'); st.setze(b.map((x, i) => [i, x])); sw.setze(w.map((x, i) => [i, x])); u.fl.value = st.textur; u.flw.value = sw.textur; u.flAn.value = 1; } catch (e) { warten = null; throw e; } })(); },
    weg() { lauf++; warten = null; if (!st) return; u.fl.value = u.flw.value = null; u.flAn.value = 0; st.weg(); sw.weg(); st = sw = null; },
    // Nach einem verlorenen Grafikkontext sind die Bilder weg. Vergessen und neu laden, falls sie gebraucht wurden.
    neuGrafik() { const war = !!(st || warten); lauf++; warten = null; st = sw = null; u.fl.value = u.flw.value = null; u.flAn.value = 0; if (war) this.laden().catch(() => {}); } };
}
// p = Ort in Kilometern (Osten, Süden) ab der Rampe. Liefert Farbe und in a den Wasseranteil; k = wie sicher die Karte hier gilt.
export const FLORIDA_GLSL = `uniform mediump sampler2DArray fl,flw;uniform float flAn;
vec4 florida(vec2 p,vec2 dx,vec2 dy,out float k){k=0.;vec4 c=vec4(0.);float w[5]=float[5](${FLORIDA.map(x => x.toFixed(1)).join(',')});if(flAn<.5)return c;
 for(int i=0;i<5;i++){vec2 q=abs(p)/w[i]*2.;float m=max(q.x,q.y),a=1.-smoothstep(i==0?.62:.80,.985,m);if(a<=0.)break;if(i<4){vec2 z=abs(p)/w[i+1]*2.;if(max(z.x,z.y)<.80&&i<4){continue;}}vec2 t=p/w[i]+.5;vec4 s=vec4(textureGrad(fl,vec3(t,float(i)),dx/w[i],dy/w[i]).rgb,textureGrad(flw,vec3(t,float(i)),dx/w[i],dy/w[i]).r);c=mix(c,s,k>0.?a:1.);k=max(k,a);}return c;}`;

// ---------- Planeten ----------
// Name: Spalten, Zeilen. R = Helligkeit, G = Wolken (Erde) oder Hangneigung nach Osten (Gestein)
export const FEIN = { erde: [8, 4], mond: [4, 2], mars: [4, 2], merkur: [4, 2] }, ZAHL = 32, RAND = 8;
export const FEIN_GLSL = `uniform mediump sampler2DArray fein;uniform float lage[${ZAHL}];uniform vec2 raster;
vec3 feinHol(vec2 uv,vec2 gx,vec2 gy){vec2 q=vec2(fract(uv.x),clamp(1.-uv.y,0.,.99999))*raster,k=floor(q);float l=lage[int(k.y*raster.x+k.x)];if(l<0.)return vec3(0.);const float a=${(1 - 2 * RAND / 2048).toFixed(6)};vec2 s=raster*a;return vec3(textureGrad(fein,vec3((q-k)*a+${(RAND / 2048).toFixed(6)},floor(l)),gx*s,gy*s).rg,min(1.,fract(l)*1.05));}
vec3 feinLod(vec2 uv,float lod){vec2 q=vec2(fract(uv.x),clamp(1.-uv.y,0.,.99999))*raster,k=floor(q);float l=lage[int(k.y*raster.x+k.x)];if(l<0.)return vec3(0.);return vec3(textureLod(fein,vec3((q-k)*${(1 - 2 * RAND / 2048).toFixed(6)}+${(RAND / 2048).toFixed(6)},floor(l)),lod).rg,min(1.,fract(l)*1.05));}`;
export function baueFein(r) {
  const N = KLEIN ? 5 : 8, u = { fein: { value: null } }, gl = r.getContext(); let st = null, o = null, uhr = 0, laedt = 0, plaetze = [];
  const neu = () => ({ lage: { value: new Float32Array(ZAHL).fill(-1) }, raster: { value: new T.Vector2(1, 1) } }), a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), sicht = new T.Matrix4();
  // leerer Platzhalter, bis die erste Kachel gebraucht wird
  const platz = () => { const t = gl.createTexture(), A = gl.TEXTURE_2D_ARRAY; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(A, t); gl.texStorage3D(A, 1, gl.RG8, 1, 1, 1); r.resetState(); return u.fein.value = new T.ExternalTexture(t); }; let leer = platz();
  function wechsel(p) { if (o === p) return; if (o) o.fein.lage.value.fill(-1); o = p; plaetze = Array.from({ length: N }, () => ({ k: -1, f: 0, rang: 1e9 })); if (p) { const [x, y] = FEIN[p.id]; p.fein.raster.value.set(x, y); } }
  // Fertige Streifen warten in einer Schlange, je Bild kommen höchstens zwei auf die Grafikkarte
  let schlange = [];
  async function hole(k, P) { laedt++; const wer = o, [nx] = FEIN[o.id], gilt = () => wer === o && P.k === k && plaetze.includes(P); P.k = k; P.f = -1; P.da = 0; try { await werk.kachel(`tex/fein/${wer.id}_${Math.floor(k / nx)}_${k % nx}.jpg`, (s, d) => { if (gilt()) schlange.push({ P, gilt, s, d }); }); } catch { if (gilt()) { schlange = schlange.filter(x => x.P !== P); P.k = -1; P.f = 0; P.pause = performance.now() + 8000; } } finally { laedt--; } }
  function lade() { for (let n = 0; n < 2 && schlange.length;) { const { P, gilt, s, d } = schlange.shift(); if (!gilt()) continue; if (!st) { st = stapel(r, N, PX, 'rg'); u.fein.value = st.textur; } st.streifen(plaetze.indexOf(P), s, d); n++; if (++P.da === STREIFEN) P.f = 0; } }
  return { u, neu, weg() { wechsel(null); schlange = []; if (st) { u.fein.value = leer; st.weg(); st = null; } },
    neuGrafik() { wechsel(null); schlange = []; st = null; leer = platz(); uhr = 0; }, // nach einem verlorenen Grafikkontext: alles vergessen, die Kacheln kommen von selbst wieder get stand() { return { o: o?.id, plaetze, laedt, wartet: schlange.length }; },
    schritt(dt, orte, kam) {
      lade();
      for (const P of plaetze) if (P.k >= 0 && P.f >= 0 && P.f < 1) P.f = Math.min(1, P.f + dt * 1.8);
      if (o) { const l = o.fein.lage.value; l.fill(-1); plaetze.forEach((P, i) => { if (P.k >= 0 && P.f >= 0) l[P.k] = i + P.f * .96; }); }
      if ((uhr -= dt) > 0) return; uhr = .2; let nah = null, best = 3.4; for (const p of orte) if (FEIN[p.id] && p.mesh) { const d = kam.position.distanceTo(p.pos) / p.r - 1; if (d < best) { best = d; nah = p; } } if (!nah) return; if (nah !== o) { if (laedt) return; wechsel(nah); }
      const [nx, ny] = FEIN[o.id], d = a.copy(kam.position).sub(o.pos).length() / o.r, S = 5, rang = []; a.normalize(); o.mesh.getWorldQuaternion(q); sicht.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let g = 1e9; for (let i = 0; i <= S; i++) for (let j = 0; j <= S; j++) { const U = (x + i / S) / nx * 6.28319, W = (y + j / S) / ny * Math.PI, s = Math.sin(W); b.set(-Math.cos(U) * s, Math.cos(W), Math.sin(U) * s).applyQuaternion(q); const c = b.dot(a); if (c < 1 / d - .02) continue; const ab = Math.sqrt(Math.max(0, d * d + 1 - 2 * d * c)); b.multiplyScalar(o.r).add(o.pos).applyMatrix4(sicht); g = Math.min(g, ab * (Math.abs(b.x) < 1.15 && Math.abs(b.y) < 1.15 && b.z < 1 ? 1 : 2.5)); } if (g < 1e8) rang.push([plaetze.some(P => P.k === y * nx + x) ? g * .8 : g, y * nx + x]); }
      rang.sort((p, q) => p[0] - q[0]); const soll = rang.slice(0, N).map(x => x[1]); for (const P of plaetze) P.rang = P.k < 0 ? 1e9 : (soll.indexOf(P.k) + 1 || 1e6);
      for (const k of soll) { if (laedt >= 2) break; if (plaetze.some(P => P.k === k)) continue; const frei = plaetze.filter(P => P.f >= 0 && P.rang >= 1e6 && !(P.pause > performance.now())).sort((p, q) => q.rang - p.rang)[0]; if (frei) { frei.rang = 0; hole(k, frei); } }
    } };
}
