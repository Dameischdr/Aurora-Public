// Das Triga-System: ein ausgedachtes Sternsystem mit drei Sonnen. Alba und Fero leuchten, Nox ist ein Schwarzes Loch.
// Dazu die Rebellenwelt Liora, der Würfelplanet Quadra, der Ringplanet Orun, die Schmiedewelt Karn und die Kampfstation Sternfessel.
// Hier gelten eigene Regeln: Ein Planet darf ein Würfel sein und eine Station einen Stern gefangen halten.
import * as T from '../lib/three-r187.js';
import { TRIGA } from './daten.js';
import { RAUSCHEN, LUFTWEG, WELT_V, GLANZ, glatt, planet, sonne } from './welt.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// Würfelplanet: Die Schwerkraft zieht zur Mitte. Darum liegt das Meer als runde Linse mitten auf jeder Seite, und die Luft reicht nicht bis zu den Ecken.
const LUFT_Q = LUFTWEG.replaceAll('.009', '.030'), ZWEI_U = 'uniform vec3 auge,sonne,sonne2,f1,f2;uniform float R,A,zeit;';
const KOERPER_V = `varying vec3 vN,vP,vL,vM;void main(){vL=position;vM=normal;vN=normalize(mat3(modelMatrix)*normal);vP=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const LUFT2 = `vec3 luft2(vec3 o,vec3 E,vec3 L,vec3 L2){float w=length(auge-vP)/R;vec4 a=luftweg(auge/R,-E,L,w);a.rgb=a.rgb*f1+luftweg(auge/R,-E,L2,w).rgb*f2;return o*(1.-a.a)+a.rgb;}`;
const WUERFEL_F = `precision highp float;varying vec3 vN,vP,vL,vM;uniform mat3 dreh;${ZWEI_U}${RAUSCHEN}${LUFT_Q}${LUFT2}
void main(){vec3 N=normalize(vN),E=normalize(auge-vP),L=normalize(sonne-vP),L2=normalize(sonne2-vP),q=vL/A;
 float hR=length(vL)/R,n1=fbm(q*5.+3.),n2=fbm(q*19.+n1*2.),n4=fbm(q*70.+n2),nah=1.-smoothstep(.2,1.6,length(auge-vP)/R),h=hR+(n1-.5)*.06+(n2-.5)*.025;
 float n5=nah>0.?fbm(q*260.+n4*2.):.5;
 vec3 sand=vec3(.40,.33,.21),wald=mix(vec3(.022,.075,.035),vec3(.085,.15,.05),n2),steppe=mix(vec3(.25,.18,.10),vec3(.40,.30,.17),n2),fels=mix(vec3(.11,.10,.09),vec3(.25,.22,.20),n4);
 vec3 c=mix(vec3(.05,.16,.15),sand,smoothstep(.985,1.003,h));c=mix(c,wald,smoothstep(1.006,1.022,h));c=mix(c,steppe,smoothstep(1.045,1.11,h+(n1-.5)*.07));c=mix(c,fels,smoothstep(1.15,1.27,h+(n2-.5)*.1));
 c=mix(c,vec3(.36,.35,.34),smoothstep(1.40,1.54,hR)*.45);c*=.8+.4*n4;c*=1.+(n5-.47)*nah*.7; // an den Ecken liegt heller Staub
 float rau=mix(.25,1.,smoothstep(1.05,1.2,h)),e=.012;vec3 b=vec3(fbm((q+vec3(e,0.,0.))*19.)-fbm((q-vec3(e,0.,0.))*19.),fbm((q+vec3(0.,e,0.))*19.)-fbm((q-vec3(0.,e,0.))*19.),fbm((q+vec3(0.,0.,e))*19.)-fbm((q-vec3(0.,0.,e))*19.));
 N=normalize(dreh*(normalize(vM)-b*2.2*rau));
 float d1=max(dot(N,L),0.)*smoothstep(-.05,.1,dot(normalize(vN),L)),d2=max(dot(N,L2),0.)*smoothstep(-.05,.1,dot(normalize(vN),L2));
 vec3 o=c*(d1*f1+d2*f2)*1.9;o=luft2(o,E,L,L2);gl_FragColor=vec4(o+c*.0006,1.);}`;
const WASSER_F = `precision highp float;varying vec3 vN,vP,vL;${ZWEI_U}${RAUSCHEN}${LUFT_Q}${LUFT2}
void main(){vec3 G=normalize(vP),E=normalize(auge-vP),L=normalize(sonne-vP),L2=normalize(sonne2-vP),q=normalize(vL);
 float m=max(abs(q.x),max(abs(q.y),abs(q.z))),tief=1.-A/(m*R);if(tief<-.006)discard; // unter dem Wasser liegt die Würfelseite
 vec3 s=vL/R,w=vec3(fbm(s*150.+zeit*.07),fbm(s*150.+7.-zeit*.06),fbm(s*150.+13.+zeit*.05))-.47;vec3 N=normalize(G+w*.07);
 vec3 c=mix(vec3(.05,.36,.33),vec3(.010,.05,.14),smoothstep(0.,.045,tief));c=mix(c,vec3(.62,.74,.72),smoothstep(.0035,0.,tief)*(.45+.5*fbm(s*90.+zeit*.1)));
 float g1=dot(G,L),g2=dot(G,L2);vec3 o=c*(max(g1,0.)*f1+max(g2,0.)*f2)*2.2,H1=normalize(L+E),H2=normalize(L2+E);float a=max(dot(N,H1),0.),b=max(dot(N,H2),0.);
 o+=f1*(pow(a,200.)*1.5+pow(a,30.)*.07)*smoothstep(0.,.2,g1)+f2*(pow(b,200.)*1.5+pow(b,30.)*.07)*smoothstep(0.,.2,g2);
 o=luft2(o,E,L,L2);gl_FragColor=vec4(o,1.);}`;
const WOLKEN_F = `precision highp float;varying vec3 vN,vP,vL;${ZWEI_U}${RAUSCHEN}
void main(){vec3 G=normalize(vP),L=normalize(sonne-vP),L2=normalize(sonne2-vP),q=normalize(vL);float m=max(abs(q.x),max(abs(q.y),abs(q.z))),boden=A/(m*R);
 float n=fbm(q*5.+vec3(zeit*.004,0.,zeit*.003)),k=fbm(q*17.+n*3.+zeit*.006),a=smoothstep(.50,.72,n*.6+k*.5)*smoothstep(1.075,1.02,boden)*.92;if(a<.01)discard;
 vec3 o=mix(vec3(.75,.80,.88),vec3(1.25),k)*(max(dot(G,L),0.)*smoothstep(-.05,.15,dot(G,L))*f1+max(dot(G,L2),0.)*smoothstep(-.05,.15,dot(G,L2))*f2)*1.5;gl_FragColor=vec4(o*a,a);}`;
const HUELLE_F = `precision highp float;varying vec3 vP;uniform vec3 auge,sonne,sonne2,f1,f2;uniform float R;${LUFT_Q}
void main(){vec3 d=normalize(vP-auge);vec4 l=luftweg(auge/R,d,normalize(sonne),1e6);l.rgb=l.rgb*f1+luftweg(auge/R,d,normalize(sonne2),1e6).rgb*f2;gl_FragColor=l;}`;

// Schwarzes Loch: Jeder Sehstrahl wird Schritt für Schritt um das Loch gebogen. Trifft er die Gasscheibe, leuchtet sie auf; so erscheint ihre Rückseite als Bogen über und unter dem Loch.
// Gerechnet wird in Schwarzschild-Radien (rs). Zum Rand der Kugel hin läuft die Krümmung aus, damit dort keine Kante entsteht. himmel ist die Karte der Himmelskuppel, damit auch der Hintergrund verzerrt wird.
const LOCH_F = `precision highp float;varying vec3 vP;uniform vec3 auge,nrm;uniform float zeit,rs,RB,hk;uniform sampler2D himmel;uniform mat3 hinv;${RAUSCHEN}
const float RIN=3.,ROUT=10.;
vec3 sky(vec3 d){vec3 l=hinv*d;return textureLod(himmel,vec2(fract(atan(l.z,-l.x)/6.28319+1.),1.-acos(clamp(l.y,-1.,1.))/3.14159),0.).rgb*hk;}
float streifen(float r,float a){return fbm(vec3(cos(a)*r*.6+3.,sin(a)*r*.6,r*2.4))*.6+fbm(vec3(cos(a)*3.,sin(a)*3.,r*9.))*.4;}
vec4 scheibe(vec3 s,float rr,vec3 v){vec3 e1=normalize(cross(nrm,vec3(.3,.1,.9))),e2=cross(nrm,e1);float a=atan(dot(s,e2),dot(s,e1)),om=5./pow(rr,1.5),p1=fract(zeit*.025),p2=fract(zeit*.025+.5);
 float n=mix(streifen(rr,a+om*(p1-.5)*8.),streifen(rr,a+om*(p2-.5)*8.+2.),abs(p1-.5)*2.),t=pow(RIN/rr,1.9);
 vec3 c=mix(vec3(.75,.15,.03),vec3(1.,.56,.19),smoothstep(0.,.35,t));c=mix(c,vec3(1.,.93,.82),smoothstep(.35,1.,t));
 float dop=1.+.5*dot(normalize(cross(nrm,s)),-normalize(v));dop*=dop*dop; // die Seite, die auf uns zukommt, leuchtet heller
 float al=smoothstep(ROUT,ROUT*.78,rr)*smoothstep(RIN,RIN*1.18,rr)*clamp(.30+n*1.25,0.,1.)*.97;return vec4(c*(.22+t*5.5)*(.30+1.5*n*n)*dop*al,al);}
void main(){vec3 ro=auge/rs,rd=normalize(vP-auge);float RBs=RB/rs,b=dot(ro,rd),q=b*b-dot(ro,ro)+RBs*RBs,t0=max(0.,-b-sqrt(max(q,0.)));
 vec3 p=ro+rd*t0,v=rd,hv=cross(p,v),col=vec3(0.);float h2=dot(hv,hv),tr=1.;
 for(int i=0;i<120;i++){float r2=dot(p,p);if(r2<1.){tr=0.;break;}if(r2>RBs*RBs*1.03&&dot(p,v)>0.)break;
  float r=sqrt(r2),dt=clamp(.11*r,.03,1.6);v+=-1.5*h2*p/(r2*r2*r)*dt*(1.-smoothstep(.42*RBs,.96*RBs,r));vec3 p2=p+v*dt;float y0=dot(p,nrm),y1=dot(p2,nrm);
  if(y0*y1<0.){vec3 s=mix(p,p2,y0/(y0-y1));float rr=length(s);if(rr>RIN&&rr<ROUT){vec4 e=scheibe(s,rr,v);col+=tr*e.rgb;tr*=1.-e.a;}}
  p=p2;if(tr<.01)break;}
 float bieg=acos(clamp(dot(normalize(v),rd),-1.,1.)),aS=smoothstep(.006,.05,bieg);
 if(tr>.001){col+=tr*aS*sky(normalize(v));}
 gl_FragColor=vec4(col,1.-tr*(1.-aS));}`;

// Kleine Bilder für die Zielleiste und Körper für die Übersicht, wo eine Kugel mit Karte nicht passt
export function zeichen(o, n) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), m = n / 2, k = n / 160; x.translate(m, m); x.scale(k, k);
  if (o.form === 'wuerfel') { const e = [[0, -62], [56, -30], [56, 34], [0, 66], [-56, 34], [-56, -30]], f = (p, s) => { x.fillStyle = s; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
    f([e[0], e[1], [0, 2], e[5]], '#c9b27e'); f([e[5], [0, 2], e[3], e[4]], '#8d7a52'); f([[0, 2], e[1], e[2], e[3]], '#5e5138');
    const see = (mx, my, a, b, w, s) => { x.save(); x.translate(mx, my); x.transform(1, w, 0, 1, 0, 0); x.fillStyle = s; x.beginPath(); x.ellipse(0, 0, a, b, 0, 0, 6.283); x.fill(); x.restore(); }; x.save(); x.translate(0, -30); x.scale(1, .56); x.fillStyle = '#3f8f52'; x.beginPath(); x.arc(0, 0, 30, 0, 6.283); x.fill(); x.fillStyle = '#2f9fb4'; x.beginPath(); x.arc(0, 0, 21, 0, 6.283); x.fill(); x.restore(); see(-28, 18, 13, 17, .56, '#1e6a80'); see(28, 18, 13, 17, -.56, '#134a5e'); }
  else if (o.form === 'station') { x.rotate(-.5); x.scale(1, .52); x.strokeStyle = '#50545c'; x.lineWidth = 15; x.beginPath(); x.arc(0, 0, 58, 0, 6.283); x.stroke(); x.strokeStyle = '#8b3028'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 58, 0, 6.283); x.stroke(); x.strokeStyle = '#6a6f78'; x.lineWidth = 7; for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; x.beginPath(); x.moveTo(Math.cos(a) * 16, Math.sin(a) * 16); x.lineTo(Math.cos(a) * 52, Math.sin(a) * 52); x.stroke(); }
    x.scale(1, 1 / .52); const g = x.createRadialGradient(0, 0, 2, 0, 0, 34); g.addColorStop(0, '#fff6d8'); g.addColorStop(.3, '#ffb45e'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 34, 0, 6.283); x.fill(); }
  else { const ring = (a, e) => { x.save(); x.rotate(-.22); x.scale(1, .2); const g = x.createRadialGradient(0, 0, 28, 0, 0, 76); g.addColorStop(0, '#fff1cf'); g.addColorStop(.35, '#ffac4a'); g.addColorStop(1, 'rgba(200,60,10,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 76, a, e); x.arc(0, 0, 28, e, a, true); x.fill(); x.restore(); };
    ring(Math.PI, 6.283); x.strokeStyle = '#ffc070'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 31, 0, 6.283); x.stroke(); x.fillStyle = '#000'; x.beginPath(); x.arc(0, 0, 29, 0, 6.283); x.fill(); ring(0, Math.PI); }
  return c;
}

export function baueTriga(W, tex) {
  const g = new T.Group(); g.visible = false; W.welt.add(g); const N = W.nach, { alba, fero, liora, quadra, orun, karn, fessel, nox } = N, zeit = { value: 0 }, F1 = alba.licht.map(x => x * .93), F2 = fero.licht.map(x => x * .42);
  for (const o of TRIGA) if (!o.stern) Object.assign(o, { zwei: fero.pos, f1: F1, f2: F2 });
  sonne(alba, tex, g); sonne(fero, tex, g); for (const o of [liora, orun, karn]) planet(o, tex, g, W.fein);
  const zweiU = o => ({ auge: { value: V() }, zeit, sonne: { value: o.pos.clone().negate() }, sonne2: { value: fero.pos.clone().sub(o.pos) }, f1: { value: V(...F1) }, f2: { value: V(...F2) } });

  { // Quadra
    const o = quadra, G = o.g = new T.Group(); G.position.copy(o.pos); g.add(G); const a = o.r / 1.12, u = o.u = { ...zweiU(o), R: { value: o.r }, A: { value: a }, atmo: { value: new T.Color(.26, .52, 1) }, atmoK: { value: .55 }, dick: { value: 1.11 }, rot: { value: .04 }, dreh: { value: new T.Matrix3() } };
    const geo = new T.BoxGeometry(2 * a, 2 * a, 2 * a, 56, 56, 56), p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = (Math.abs(v.x) ** 14 + Math.abs(v.y) ** 14 + Math.abs(v.z) ** 14) ** (1 / 14); v.multiplyScalar(a / s); p.setXYZ(i, v.x, v.y, v.z); } glatt(geo); // Kanten ganz leicht gerundet
    const dreh = o.mesh = new T.Group(); G.add(dreh); const mat = (f, o2 = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader: KOERPER_V, fragmentShader: f, ...o2 });
    dreh.add(new T.Mesh(geo, mat(WUERFEL_F)), new T.Mesh(new T.SphereGeometry(o.r, 128, 80), mat(WASSER_F)));
    const wo = new T.Mesh(new T.SphereGeometry(o.r * 1.035, 96, 64), mat(WOLKEN_F, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); wo.renderOrder = 1; dreh.add(wo); dreh.rotation.set(0, .5, 0);
    const h = new T.Mesh(new T.SphereGeometry(o.r * 1.11, 96, 64), new T.ShaderMaterial({ uniforms: u, vertexShader: WELT_V, fragmentShader: HUELLE_F, side: T.BackSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); h.renderOrder = 2; G.add(h);
    const q = new T.Quaternion(), d = V(); o.grundR = r => { d.copy(r).applyQuaternion(q.copy(dreh.quaternion).invert()); return Math.max(1.03, a / Math.max(Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)) / o.r + .05); }; // so nah darf das Schiff in dieser Richtung heran
    o.halt = o.pos.clone().negate().setY(0).normalize().applyAxisAngle(V(0, 1, 0), .7).add(V(0, .42, 0)).normalize();
  }
  { // Nox
    const o = nox, G = o.g = new T.Group(); G.position.copy(o.pos); g.add(G); const nrm = V(.16, .97, .2).normalize(), k = W.himmel.kuppel;
    const u = o.u = { auge: { value: V() }, zeit, nrm: { value: nrm }, rs: { value: o.r * .1 }, RB: { value: o.r * 2.3 }, hk: { value: 1 }, himmel: { value: tex.nebel }, hinv: { value: new T.Matrix3() } };
    const m = new T.Mesh(new T.SphereGeometry(o.r * 2.3, 48, 32), new T.ShaderMaterial({ uniforms: u, vertexShader: WELT_V, fragmentShader: LOCH_F, side: T.BackSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); m.renderOrder = -10; m.frustumCulled = false; G.add(m);
    o.kuppel = () => { u.hinv.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(k.rotation)).transpose(); u.himmel.value = k.material.map; u.hk.value = k.material.color.r; };
    const s = nrm.clone().cross(V(0, 0, 1)).normalize(); o.halt = s.applyAxisAngle(nrm, 1.1).multiplyScalar(Math.cos(.19)).addScaledVector(nrm, Math.sin(.19)).normalize(); // Blick knapp über die Scheibe hinweg
  }
  // Sternfessel: Ring mit einem gefangenen Stern in der Mitte. Die Vorderseite (-z) mit dem Strahlrohr zeigt auf Liora, dahinter steht Karn. flotte() setzt das Modell ein.
  const F = fessel.g = new T.Group(); F.position.copy(fessel.pos); g.add(F); const zuLiora = liora.pos.clone().sub(fessel.pos).normalize(); F.lookAt(fessel.pos.clone().add(zuLiora)); F.rotateY(Math.PI); // lookAt dreht +z zum Ziel, das Modell schaut nach -z
  const SK = fessel.r / 100, kern = { r: 9.4 * SK, pos: fessel.pos, sternton: [[1.05, .9, .7], .25] }; sonne(kern, tex, g); fessel.kernR = 17.8 * SK; const lampe = new T.PointLight(0xffb070, 0, fessel.r * 4, .5); lampe.position.copy(fessel.pos); W.welt.parent.add(lampe); // hängt immer in der Szene, damit sich die Zahl der Lichter nie ändert
  fessel.halt = zuLiora.clone().applyAxisAngle(V(0, 1, 0), .5).add(V(0, .22, 0)).normalize(); // Blick schräg von vorn auf die Station, Karn steht groß dahinter
  const strahl = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 20, 1, true), new T.ShaderMaterial({ uniforms: { k: { value: 0 }, zeit }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 q;varying vec3 n,e;uniform float k,zeit;void main(){float r=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(3.2,1.5,.5)*pow(r,1.6)*(.7+.3*sin(q.y*90.-zeit*30.))*k,1.);}' })); strahl.geometry.rotateX(Math.PI / 2); strahl.geometry.translate(0, 0, -.5); strahl.visible = false; strahl.renderOrder = 5; F.add(strahl); // Strahl der Station: reicht von der Mitte weit nach vorn
  let station = null, kaefig = null, deko = [], frei = 0, gefangen = true, KR = 17.8, RING = { R: 100, hb: 11.9, hd: 9.5 }, SP = { r0: 29, r1: 92, r: 4.6 }, SPEICHEN = [90, 210, 330].map(w => [Math.cos(w * Math.PI / 180), Math.sin(w * Math.PI / 180)]); const FREI = 3.2, sp = V(), sq = V(), im = new T.Matrix4();
  // Der Ring und die Speichen lassen das Schiff nicht durch: schiebt pos aus dem Bau heraus. Die Maße kommen aus dem Modell (flotte), der Ring ist rundum gleich und darf sich deshalb drehen
  fessel.stoss = (pos, r = 1.2) => { if (!station || pos.distanceToSquared(fessel.pos) > (130 * SK) ** 2) return; sp.copy(pos).applyMatrix4(im.copy(station.matrixWorld).invert()); const rr = r / SK, l = Math.hypot(sp.x, sp.y) || 1e-6; let n = null, tief = 0;
    { const dx = l - RING.R, a = RING.hb + rr, c = RING.hd + rr, d = Math.hypot(dx / a, sp.z / c); if (d < 1) { tief = (1 - d) * Math.min(a, c); n = sq.set(sp.x / l * dx / (a * a), sp.y / l * dx / (a * a), sp.z / (c * c)); if (n.lengthSq() < 1e-12) n.set(0, 0, 1); n.normalize(); } }
    if (!n) for (const [cx, cy] of SPEICHEN) { const t = Math.min(SP.r1, Math.max(SP.r0, sp.x * cx + sp.y * cy)), qx = sp.x - cx * t, qy = sp.y - cy * t, d = Math.hypot(qx, qy, sp.z), m = SP.r + rr; if (d < m) { tief = m - d; n = sq.set(qx, qy, sp.z).divideScalar(d || 1); break; } }
    if (!n && kaefig && kaefig.visible) { const R = sp.z < -24 && sp.z > -101 ? 6.5 + (sp.z + 100) / 76 * 8.5 : sp.z > 24 && sp.z < 58 ? 18 - (sp.z - 24) / 34 * 10 : 0; if (R && l < R + rr) { tief = R + rr - l; n = sq.set(sp.x / l, sp.y / l, 0); } } /* Bündelungsanlage vorn und Reaktor hinten: beide laufen auf der Achse spitz zu */
    if (n) pos.add(n.transformDirection(station.matrixWorld).multiplyScalar(tief * SK)); };
  return { g, kern, fessel: F, SK, get station() { return station; },
    flotte(bau, O = {}, mitKaefig) { station = bau('sternfessel'); station.scale.setScalar(SK); F.add(station); if (mitKaefig) { kaefig = bau('sternfessel_kaefig'); kaefig.scale.setScalar(SK); kaefig.visible = gefangen; F.add(kaefig); } /* Käfig und Bündelung: verschwinden, wenn der Stern frei ist */
      deko = (O.kupplungen || []).map(q => { const x = bau('kupplung'); x.position.set(q[0], q[1], q[2]); x.rotation.set(q[3], q[4], q[5]); x.visible = gefangen; station.add(x); return x; }); // die drei Kupplungen als Kulisse; in der Mission stehen dort die echten Ziele
      if (O.kaefig) KR = O.kaefig; if (O.ring) RING = O.ring; if (O.speichen) { SP = O.speichen; SPEICHEN = SP.winkel.map(w => [Math.cos(w * Math.PI / 180), Math.sin(w * Math.PI / 180)]); } fessel.kernR = (gefangen ? KR : 9.4 * 1.1 * FREI) * SK; },
    // Der Stern in der Mitte: gefangen, beim Ausbruch (k von 0 bis 1) oder schon frei
    get gefangen() { return gefangen; }, get unruhig() { return frei > 0 || strahl.visible || gefangen && !!deko.length && !deko[0].visible; }, kupplungen(an) { for (const x of deko) x.visible = an; }, stern(an) { gefangen = an; frei = 0; kern.g.scale.setScalar(an ? 1 : FREI); fessel.kernR = (an ? KR : 9.4 * 1.1 * FREI) * SK; strahl.visible = false; if (kaefig) kaefig.visible = an; for (const x of deko) x.visible = an; }, ausbruch(k) { frei = k; fessel.kernR = Math.max(KR, 9.4 * 1.1 * (1 + k * k * (FREI - 1))) * SK; if (kaefig) kaefig.visible = 9.4 * (1 + k * k * (FREI - 1)) < KR * .96; /* der wachsende Stern verschluckt den Käfig */ }, laden(k) { strahl.visible = k > .01; strahl.material.uniforms.k.value = k; strahl.scale.set(3 + 9 * k, 3 + 9 * k, 4000); },
    schritt(dt, t, kam) {
      zeit.value = t; nox.kuppel(); quadra.mesh.updateWorldMatrix(true, false); quadra.u.dreh.value.setFromMatrix4(quadra.mesh.matrixWorld); kern.u.auge.value.copy(kam.position).sub(kern.pos); kern.u.zeit.value = t; kern.corona.quaternion.copy(kam.quaternion); const ab = kam.position.distanceTo(fessel.pos), fk = Math.min(1, Math.max(0, (ab - 170) / 560)); kern.u.fern.value = .3 * fk; kern.u.ton.value.set(.9 + .15 * fk, .72 + .18 * fk, .46 + .24 * fk); kern.u.weiss.value = .25 * fk; kern.corona.scale.setScalar(kern.r * (2.2 + 3.8 * fk)); /* aus der Nähe dunkler, sonst wird das ganze Bild weiß */ kern.mesh.rotation.y += dt * .05;
      if (frei > 0) kern.g.scale.setScalar(1 + frei * frei * (FREI - 1)); // der befreite Stern bläht sich auf und füllt danach die Mitte des Rings
      lampe.intensity = ab < fessel.r * 30 ? 42 * (1 + .06 * Math.sin(t * 3.1)) * (gefangen ? 1 + frei * 3 : 3) : 0;
    }, aus() { lampe.intensity = 0; } };
}
