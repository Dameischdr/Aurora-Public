// Aufstieg durch die Lufthülle: Erde in wahrer Größe (Kilometer), gestreutes Sonnenlicht, Wolkenschichten, Rauchspur.
// Das Schiff steht im Nullpunkt, die Erde sinkt darunter weg und dreht sich mit der Flugstrecke. Startplatz: Cape Canaveral in Florida, der Boden besteht aus echten Luftbildern.
import * as T from '../lib/three-r187.js';
import { RAUSCHEN, zufall } from './welt.js';
import { SONNE, OST } from './start.js';
import { FLORIDA_GLSL } from './fein.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), weich = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, R = 6371;
// weiche Kurve durch Stützpunkte [Zeit, Wert], ohne Überschwingen
const kurve = p => { const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]); return x => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = t * t, v = u * t; return p[i][1] * (2 * v - 3 * u + 1) + m[i] * h * (v - 2 * u + t) + p[i + 1][1] * (3 * u - 2 * v) + m[i + 1] * h * (v - u); }; };
const lnH = kurve([[0, .7], [8, 1.5], [15, 2.7], [25, 5.5], [35, 10], [46, 16], [57, 25], [69, 38], [81, 52], [93, 70], [103, 86], [111, 100], [125, 140], [141, 210], [155, 290], [165, 350]].map(([t, h]) => [t, Math.log(h)]));
export const DAUER = 165, VERLAUF = {
  hoehe: t => Math.exp(lnH(t)), weg: kurve([[0, 0], [25, 1], [46, 12], [69, 45], [93, 130], [111, 230], [141, 600], [165, 1050]]),
  tempo: kurve([[0, 800], [15, 1250], [25, 1750], [46, 3200], [69, 5600], [93, 9200], [111, 12800], [141, 20500], [165, 27600]]), neigung: kurve([[0, 0], [12, 4], [35, 22], [57, 42], [81, 58], [111, 74], [141, 86], [165, 94]]),
};
export const SCHICHTEN = [['Thermosphäre', 85], ['Mesosphäre', 50], ['Stratosphäre', 12], ['Troposphäre', 0]];

export function baueAufstieg(tex, florida) {
  const szene = new T.Scene(), UP = V(0, 1, 0), D = OST, Q = D.clone().cross(UP), S = V();
  const la = 28.60839 * Math.PI / 180, lo = -80.60433 * Math.PI / 180, U = V(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)), E = V(-Math.sin(lo), 0, -Math.cos(lo)), Z = E.clone().cross(U), lokal = new T.Matrix4().makeBasis(D, UP, Q).transpose(), erd = new T.Matrix4(), u1 = V(), e1 = V();
  const u = { ...florida.u, map: { value: tex.erde }, extra: { value: tex.erde_extra }, Sued: { value: new T.Vector2(Q.x, Q.z) }, dreh: { value: new T.Vector2(1, 0) }, h: { value: .7 }, zeit: { value: 0 }, S: { value: S }, M: { value: new T.Matrix3() }, W: { value: new T.Vector2() }, Ost: { value: new T.Vector2(D.x, D.z) }, pix: { value: .001 } };
  const m = new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation,
    vertexShader: `varying vec3 vD;void main(){vec4 v=inverse(projectionMatrix)*vec4(position.xy,1.,1.);vD=transpose(mat3(viewMatrix))*(v.xyz/v.w);gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `precision highp float;varying vec3 vD;uniform sampler2D map,extra;uniform float h,zeit,pix;uniform vec3 S;uniform mat3 M;uniform vec2 W,Ost,Sued,dreh;${RAUSCHEN}${FLORIDA_GLSL}
const float R=6371.;const vec3 bR=vec3(.0058,.0135,.0331),bO=vec3(.0008,.0026,.0001);const float bM=.0036;
// Schnittpunkte des Sehstrahls mit der Kugelschale in Höhe H
vec2 schale(float b,float H){float c=(h-H)*(2.*R+h+H),q=b*b-c;if(q<0.)return vec2(-1.);q=sqrt(q);float r=b>0.?-b-q:-b+q;float o=abs(r)>1e-6?c/r:0.;return vec2(min(r,o),max(r,o));}
float chap(float X,float a,float mu){float c=sqrt(X+a);if(mu>=0.)return c/(c*mu+1.)*exp(-a);float x0=sqrt(max(0.,1.-mu*mu))*(X+a);return 2.*sqrt(x0)*exp(min(X-x0,30.))-c/(1.-c*mu)*exp(-a);}
vec3 licht(float a,float mu){float r=8.*chap(R/8.,a/8.,mu),k=1.2*chap(R/1.2,a/1.2,mu);return exp(-min(vec3(60.),(bR+bO)*max(r,0.)+bM*1.1*max(k,0.)));}
float okt(vec2 p,float l0,float fein,int n){float a=.5,s=0.,l=l0;for(int i=0;i<8;i++){if(i>=n)break;float w=smoothstep(.6,2.2,l/fein);if(w<=0.){s+=a*.5;}else s+=a*mix(.5,n3(vec3(p/l,float(i)*3.7)),w);a*=.55;l*=.47;p=p*mat2(.8,.6,-.6,.8);}return s*.9;}
vec3 ort(float t,vec3 d){return (d*t+vec3(0.,R+h,0.))/R;}
vec2 karte(vec3 n){vec3 g=M*n;return vec2(atan(-g.z,g.x)/6.28318+.5,.5+asin(clamp(g.y,-1.,1.))/3.14159);}
void main(){vec3 d=normalize(vD);float b=d.y*(R+h);vec2 g=schale(b,0.),o=schale(b,100.);bool erde=g.x>0.;float mu0=dot(d,S);
 if(o.y<=0.){vec3 s=vec3(1.,.95,.88)*(60.*smoothstep(.99994,.99997,mu0)+1.2*pow(max(mu0,0.),2200.));gl_FragColor=vec4(s,0.);return;}
 float t0=max(o.x,0.),t1=erde?g.x:o.y;
 // Flächen von hinten nach vorn: Boden, Haufenwolken in drei Lagen, Schleierwolken
 vec3 c=vec3(0.);float al=0.;
 if(erde){vec3 n=ort(g.x,d);vec2 q=n.xz*R+W,uv=karte(n);float mu=dot(n,S),fein=g.x*pix/max(.05,-dot(d,n));vec3 ex=texture2D(extra,uv).rgb,bo=texture2D(map,uv).rgb;
  // Ort auf der Karte von Florida: Kilometer nach Osten und Süden ab der Rampe
  vec3 m=d*g.x+vec3(0.,h,0.);vec2 p=vec2(dot(m.xz,Ost)*dreh.x+(R+m.y)*dreh.y,dot(m.xz,Sued));float kf;vec4 F=florida(p,dFdx(p),dFdy(p),kf);float w=mix(ex.b,F.a,kf);vec3 A=mix(bo,F.rgb,kf);
  float f3=okt(q*1.3-40.,.6,fein,5);A*=1.+(okt(p*1.7,.03,fein,4)-.47)*.9*smoothstep(.006,.0006,fein)*(1.-w*.6);A=mix(A,A*(.86+.28*f3),w);
  // Schatten der Haufenwolken
  float sw=1.;if(h<34.){vec2 k=q-S.xz/max(S.y,.12)*1.25;float C=ex.g,lw=mix(9.,26.,smoothstep(30.,90.,h)),x=okt(k+vec2(zeit*.004,0.),lw,max(fein,.12),6)-(.665-C*.36-exp(-dot(k,k)/9000.)*.12);sw=1.-.62*smoothstep(0.,.09,x)*smoothstep(34.,18.,h);}
  vec3 L=licht(.02,mu);float hell=max(mu,0.);c=A*(6.0*L*hell*sw+vec3(.30,.42,.62)*.8*smoothstep(-.12,.35,mu));
  float fr=pow(1.-max(-dot(d,n),0.),5.);c+=w*fr*vec3(.20,.34,.56)*smoothstep(-.05,.3,mu)*.8;
  vec3 H=normalize(S-d);float nh=max(dot(n,H),0.);c+=w*sw*L*(pow(nh,420.)*mix(2.6,.7,smoothstep(10.,60.,h))+pow(nh,60.)*mix(.42,.16,smoothstep(10.,60.,h)))*(.65+.7*f3);al=1.;}
 float weit=smoothstep(30.,90.,h);
 for(int i=0;i<4;i++){int k=d.y>0.&&!erde?3-i:i;float H=k==0?.8:k==1?1.25:k==2?1.75:10.5;if(weit>.99&&(k==0||k==1))continue;vec2 s=schale(b,H);float t=s.x>0.?s.x:s.y;if(t<=0.||(erde&&t>g.x))continue;if(s.x<=0.&&h>H)continue;
  vec3 n=ort(t,d);vec2 q=n.xz*R+W,uv=karte(n);float mu=dot(n,S),fein=t*pix/max(.06,abs(dot(d,n)));float C=texture2D(extra,uv).g,a;vec3 L=licht(H,mu),amb=vec3(.34,.46,.66)*.75*smoothstep(-.12,.3,mu);float nah=smoothstep(.015,.5,t);
  if(k<3){float ortl=exp(-dot(q,q)/9000.)*.12,lw=mix(9.,26.,weit),f=okt(q+vec2(zeit*.004,0.),lw,fein,8),th=.622+.012*weit-C*.36-ortl*(1.-weit)+float(k)*.045*(1.-weit),x=f-th;a=smoothstep(0.,mix(.055,.16,weit),x)*nah;if(a<.003)continue;
   vec2 sd=normalize(S.xz+1e-4)*mix(.3,3.,weit);float f2=okt(q+sd+vec2(zeit*.004,0.),lw,max(fein,.25),6);float sch=clamp(.62+(f-f2)*4.2,.16,1.15);float dick=float(k)*.5*(1.-weit)+weit;
   vec3 w=(4.3*L*(max(mu,0.)*.75+.22)*sch*mix(.55,1.,dick)+L*pow(max(mu0,0.),10.)*2.2*(1.-a*.6)+amb*mix(.55,1.,dick))*.92;c=mix(c,w,a);al=mix(al,1.,a);}
  else{vec2 p=q*mat2(.88,.47,-.47,.88);float f=okt(p*vec2(.22,1.)+okt(q,60.,fein,3)*22.,22.,fein,6);a=smoothstep(.45,.80,f+C*.12)*mix(.5,.16,weit)*nah;vec3 w=3.6*L*(max(mu,0.)*.5+.35+1.6*pow(max(mu0,0.),14.))+amb*.7;c=mix(c,w,a);al=mix(al,1.,a);}}
 // Luft: Licht entlang des Sehstrahls aufsammeln
 float jit=h31(vec3(gl_FragCoord.xy,fract(zeit)*61.)),oR=0.,oM=0.,l=t1-t0;vec3 sR=vec3(0.),sM=vec3(0.);const int N=14;float p=erde&&h>14.?-1.:mix(2.2,1.,smoothstep(15.,60.,h)),va=0.;
 for(int i=0;i<N;i++){float x=(float(i)+1.)/float(N),y=p<0.?1.-pow(1.-x,2.):pow(x,p),dt=(y-va)*l,t=t0+(va+(y-va)*(.3+.4*jit))*l;va=y;float r2=h*(2.*R+h)+2.*t*b+t*t,r=sqrt(R*R+r2),a=max(0.,r2/(r+R));float mu=dot((d*t+vec3(0.,R+h,0.))/r,S);
  float dr=exp(-a/8.)*dt,dm=exp(-a/1.2)*dt;oR+=dr;oM+=dm;vec3 T=licht(a,mu)*exp(-bR*oR-bM*1.1*oM);sR+=T*dr;sM+=T*dm;}
 float gg=.76,pR=.0597*(1.+mu0*mu0),pM=.1194*(1.-gg*gg)*(1.+mu0*mu0)/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu0,1.5));
 vec3 Tv=exp(-bR*oR-bM*1.1*oM),L=20.*(sR*bR*(pR+.028)+sM*bM*(pM+.02));
 {float o=smoothstep(12.,120.,h);c=(c*Tv+L*mix(1.,.74,o))*mix(1.,.50,smoothstep(6.,60.,h));float gr=dot(c,vec3(.3,.59,.11));if(erde)c=mix(c,max(vec3(0.),gr+(c-gr)*1.16)*mix(.72,1.06,smoothstep(.05,.8,gr)),o);}if(!erde){float s=smoothstep(.99994,.99997,mu0);c+=(vec3(60.)*s+1.2*pow(max(mu0,0.),2200.))*Tv*licht(h,S.y)*(1.-al);}
 gl_FragColor=vec4(c,1.-(1.-al)*dot(Tv,vec3(.3333)));}` });
  const f = new T.Mesh(new T.PlaneGeometry(2, 2), m); f.frustumCulled = false; f.renderOrder = -10;
  // Luft, Boden, Wolken und Rauch werden kleiner gerechnet und dann über den Sternenhimmel gelegt
  const tief = new T.Scene(), FEIN = .62, ziel = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false }), klar = new T.Color(); tief.add(f);
  const blatt = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { b: { value: ziel.texture } }, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 vUv;uniform sampler2D b;void main(){gl_FragColor=texture2D(b,vUv);}' })); blatt.frustumCulled = false; blatt.renderOrder = -10; szene.add(blatt);
  // Rauchspur bis zurück zum Startplatz: weiche Ballen entlang der geflogenen Bahn, die ältesten zuerst
  const N = 400, liste = [], zf = k => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); }, pos = new Float32Array(N * 3), art = new Float32Array(N * 4), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); sg.setAttribute('s', new T.BufferAttribute(art, 4));
  const sm = new T.ShaderMaterial({ uniforms: { pix: u.pix, farbe: { value: new T.Color() } }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'attribute vec4 s;varying vec3 vS;uniform float pix;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(500.,2.*s.x/(max(.05,-v.z)*pix));vS=vec3(s.y*smoothstep(s.x*.5,s.x*1.6,-v.z),s.z,s.w);}',
    fragmentShader: `varying vec3 vS;uniform vec3 farbe;${RAUSCHEN}void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float n=fbm(vec3(p*1.7,vS.y)),a=smoothstep(1.,.15,r+(n-.47)*1.7)*smoothstep(1.,.6,r)*vS.x;gl_FragColor=vec4(farbe*vS.z*(.50+.80*n-.16*p.y-.06*p.x),a);}` }), spur = new T.Points(sg, sm); spur.frustumCulled = false; spur.renderOrder = -5; tief.add(spur);
  // Sternschnuppen
  const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)); mg.setAttribute('color', new T.BufferAttribute(new Float32Array([2.6, 2.4, 1.9, 0, 0, 0]), 3)); const meteor = new T.Line(mg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthTest: false })); meteor.frustumCulled = false; meteor.renderOrder = -4; szene.add(meteor); let mt = 0; const mp = V(), mv = V(), p1 = V(), p2 = V(), q1 = V();
  return { szene, tief, D, S, u,
    male(r, kam, b, h) { b = Math.round(b * FEIN); h = Math.round(h * FEIN); if (ziel.width !== b || ziel.height !== h) ziel.setSize(b, h); const alt = r.getRenderTarget(), a = r.getClearAlpha(); r.getClearColor(klar); r.setRenderTarget(ziel); r.setClearColor(0, 0); r.clear(); r.render(tief, kam); r.setRenderTarget(alt); r.setClearColor(klar, a); }, sonnenfarbe: new T.Color(),
    schritt(dt, t, T0, kam, wo, hoehePx) { // T0 = Zeit seit Eintritt in die Szene
      const h = VERLAUF.hoehe(T0), weg = VERLAUF.weg(T0), el = (9.5 + 31 * weich(0, 150, T0)) * Math.PI / 180; S.set(SONNE.x, 0, SONNE.z).normalize().multiplyScalar(Math.cos(el)).setY(Math.sin(el)); u.h.value = h; u.zeit.value = t % 500; u.W.value.set(D.x * weg, D.z * weg); u.pix.value = 2 * Math.tan(kam.fov * Math.PI / 360) / (hoehePx * FEIN);
      const a = weg / R; u.dreh.value.set(Math.cos(a), Math.sin(a)); u1.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(E, Math.sin(a)); e1.copy(E).multiplyScalar(Math.cos(a)).addScaledVector(U, -Math.sin(a)); u.M.value.setFromMatrix4(erd.makeBasis(e1, u1, Z).multiply(lokal));
      const w = weich(1, 13, h); this.sonnenfarbe.setRGB(1, .82 + .15 * w, .62 + .30 * w); sm.uniforms.farbe.value.copy(this.sonnenfarbe).multiplyScalar(.8 + .5 * w);
      const K = 30, ng = VERLAUF.neigung(T0) * Math.PI / 180, da = this.heim ? 0 : 1 - weich(34, 58, h); spur.visible = da > 0; spur.position.copy(wo);
      if (da > 0) { // Ballen entstehen in festem Takt und bleiben am Himmel stehen; mit dem Alter werden sie größer und weniger
        const k1 = Math.floor(T0 / .02); let n = 0; liste.length = 0; for (let k = k1; k > -14 / .02 && liste.length < N; ) { liste.push(k); const a = T0 - k * .02, d = a < 1 ? 1 : a < 16 ? 6 : 24; k = Math.floor((k - 1) / d) * d; }
        for (let i = liste.length - 1; i >= 0; i--) { const k = liste[i], z = k * .02, alter = T0 - z, a0 = z > 0 ? VERLAUF.hoehe(z) : .7 * Math.max(0, (z + 14) / 14) ** 2, g = weg - VERLAUF.weg(z), r1 = zf(k), r2 = zf(k + .37), r3 = zf(k + .71), br = (.10 + Math.min(16, .80 * Math.pow(alter, .84))) * (.55 + .75 * r1), da2 = k % 24 ? 1 - weich(12, 16, alter) : 1, da1 = k % 6 ? 1 - weich(.45, 1, alter) : 1;
          p1.copy(D).multiplyScalar(-g).setY(a0 - h - g * g / (2 * R)).multiplyScalar(K).addScaledVector(D, -.3 * Math.sin(ng)); p1.y -= .3 * Math.cos(ng); const w = br * .75 * Math.min(1, alter * 3); p1.x += w * Math.cos(r2 * 6.283); p1.z += w * Math.sin(r2 * 6.283);
          pos.set([p1.x, p1.y, p1.z], n * 3); art.set([br, da * da1 * da2 * weich(58, 30, a0) * (.62 - .42 * Math.min(1, alter / 60)) * weich(0, .04, alter), r3 * 40 + 2, .66 + .46 * r3], n * 4); n++; }
        sg.setDrawRange(0, n); sg.attributes.position.needsUpdate = sg.attributes.s.needsUpdate = true; }
      mt -= dt; if (mt < -.9 && h > 48 && h < 98) { mt = zufall(1.1, .6) + (Math.random() < .5 ? 1.6 : 0); kam.getWorldDirection(mp); mp.addScaledVector(q1.set(zufall(1, -1), zufall(.35, -.25), zufall(1, -1)), .75).normalize().multiplyScalar(900); mv.set(zufall(1, -1), -.7, zufall(1, -1)).normalize().multiplyScalar(520); }
      meteor.visible = mt > 0 && mt < .7 && h > 48 && h < 100; if (meteor.visible) { const a = mg.attributes.position, s = .7 - mt; p1.copy(mp).addScaledVector(mv, s).add(kam.position); p2.copy(p1).addScaledVector(mv, -Math.min(.32, s)); a.setXYZ(0, p1.x, p1.y, p1.z); a.setXYZ(1, p2.x, p2.y, p2.z); a.needsUpdate = true; }
    } };
}
