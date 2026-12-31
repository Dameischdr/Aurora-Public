// Das Sonnensystem: Sonne, Planeten, Ringe, Asteroiden, Komet, Raumstation und Sternenhimmel.
import * as T from '../lib/three-r187.js';
import { ORTE, ALLE, SYSTEME } from './daten.js';
import { baueFein, FEIN, FEIN_GLSL } from './fein.js';

export const RAUSCHEN = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), grad = Math.PI / 180;
export const zufall = (a = 1, b = 0) => b + Math.random() * (a - b);
export function saat(n) { return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; }; }

// ---------- Lufthülle ----------
// Rechnet entlang des Blickstrahls, wie viel Licht die Luft streut und schluckt. Alles in Planetenradien. Funktioniert von außen und mitten in der Luft.
export const LUFTWEG = /* glsl */`uniform float dick,atmoK,rot;uniform vec3 atmo;
vec4 luftweg(vec3 a,vec3 d,vec3 L,float ende){
 float b=dot(a,d),q=b*b-dot(a,a)+dick*dick;if(q<=0.)return vec4(0.);q=sqrt(q);float t0=max(0.,-b-q),t1=min(ende,-b+q);if(t1<=t0)return vec4(0.);
 const int N=12;float s=(t1-t0)/float(N),w=0.,rand=exp(-(dick-1.)/.009);vec3 S=vec3(0.);
 for(int i=0;i<N;i++){vec3 p=a+d*(t0+s*(float(i)+.5));float l=length(p),g=dot(p,L)/l,m=max(exp(-max(l-1.,0.)/.009)-rand,0.)*s*atmoK*13.;
  vec3 c=mix(mix(atmo*.10,atmo.zyx*vec3(1.05,.55,.30),min(1.,.25+rot*5.)),atmo,smoothstep(-.02,mix(.12,.22,min(1.,rot*8.)),g))*smoothstep(-.20,.24,g);float v=exp(-w);S+=c*v*(1.-exp(-m));w+=m;}
 float mu=max(dot(d,L),0.);return vec4(S*(.82+.35*mu*mu+.9*pow(mu,24.)),1.-exp(-w));}`;

// ---------- Planeten ----------
// Io: Vulkane an ihren echten Stellen: Ort auf der Karte, Höhe der Wolke, Größe der Glut (in Radien)
const GLUT = [[.643, .42, .15, .050], [.790, .605, .17, .026], [.073, .508, .07, .020], [.157, .15, .20, .030], [.180, .367, .06, .022], [.918, .655, .11, .018], [.560, .25, .19, .024], [.823, .567, .05, .020], [.743, .72, .04, .022]], ort = (u, v) => [-Math.cos(u * 6.28319) * Math.sin(v * Math.PI), Math.cos(v * Math.PI), Math.sin(u * 6.28319) * Math.sin(v * Math.PI)];
const PLANET_V = `varying vec2 vUv;varying vec3 vN,vP,vT;
void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vT=normalize(mat3(modelMatrix)*vec3(-position.z,0.,position.x)+1e-5);
vP=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`; // vP zählt ab der Planetenmitte, damit die Zahlen klein bleiben
const PLANET_F = `precision highp float;varying vec2 vUv;varying vec3 vN,vP,vT;
uniform sampler2D map,extra,ring;uniform float bump,zeit,R;uniform vec3 auge,sonne,ringN;uniform vec2 px;uniform vec4 lampe;
#ifdef ZWEI
uniform vec3 sonne2,f1,f2; // zweite Sonne: Richtung und die Lichtfarben beider Sonnen
#endif
#ifndef NACHT
#define NACHT vec3(1.,.62,.28)
#endif
#ifdef IO
const vec4 GLUT[9]=vec4[9](${GLUT.map(([u,v,,r])=>`vec4(${ort(u,v).map(x=>x.toFixed(4)).join(',')},${r.toFixed(4)})`).join(',')});
#endif
${RAUSCHEN}
#ifdef LUFT
${LUFTWEG}
#endif
#ifdef KACHEL
${FEIN_GLSL}
#endif
#ifdef KRATER
// Kleine Einschlagkrater für den Blick aus der Nähe: Gefälle einer Schüssel mit aufgeworfenem Rand, in zufälliger Größe über die Kugel verteilt
vec3 krater(vec3 p){vec3 i=floor(p),f=p-i,s=step(.5,f)*2.-1.,g=vec3(0.);for(int k=0;k<8;k++){vec3 n=i+s*vec3(k&1,(k>>1)&1,(k>>2)&1);float a=h31(n+3.7),r=mix(.16,.48,a*a);vec3 d=p-n-.3-.4*vec3(h31(n+11.3),h31(n+27.1),h31(n+41.9));float t=length(d)/r;if(t<1.9)g+=d/(r*max(t,.05))*(t<1.?1.5*t*t*smoothstep(1.03,.90,t):0.)*(.5+.5*h31(n+5.))-d/(r*max(t,.05))*smoothstep(.93,1.06,t)*.55*exp(-(t-1.)*4.5);}return g;}
#endif
#ifdef ERDE
float wolkeBei(vec2 uv,vec2 gx,vec2 gy){
 #ifdef KACHEL
  vec3 f=feinLod(uv,log2(max(max(length(gx*raster),length(gy*raster))*2048.,1.)));if(f.z>.99)return f.y;return mix(textureGrad(extra,uv,gx,gy).g,f.y,f.z);
 #endif
 return textureGrad(extra,uv,gx,gy).g;}
#endif
void main(){
 vec3 G=normalize(vP),N=G,L=normalize(sonne-vP),E=normalize(auge-vP),Ta=normalize(vT),B=cross(N,Ta);
 vec3 c=texture2D(map,vUv).rgb,fk=vec3(0.);
 #ifdef KACHEL
  vec2 gx=dFdx(vUv),gy=dFdy(vUv);fk=feinHol(vUv,gx,gy);
  if(fk.z>0.){float l=max(length(gx*raster),length(gy*raster))*2048.,m=log2(max(l,4.));c*=mix(1.,pow((fk.x+.03)/(feinLod(vUv,m).x+.03),2.2),fk.z);} // Farbe aus der ganzen Karte, Zeichnung aus der feinen Kachel
 #endif
 float ab=length(auge-vP)/length(vP),nah=1.-smoothstep(.10,.75,ab),tief=1.-smoothstep(.03,.16,ab),kn=0.; // aus der Nähe reicht die Karte nicht mehr: feines Rauschen ergänzt kleine Strukturen
 if(nah>0.){float k1=fbm(G*85.),k2=fbm(G*340.+k1*3.);kn=(k1-.47)*1.1+(k2-.47)*.9;if(tief>0.){float k3=fbm(G*1500.+k2*2.);kn+=(k3-.47)*1.1*tief;}}
 #ifdef WIRBEL
  // Gashüllen: die Karte wird von feinen, in Drehrichtung gestreckten Wirbeln verzogen. So bleiben Wolkenbänder auch aus der Nähe scharf.
  {float qa=vUv.x*6.28319,qb=(1.-vUv.y)*3.14159,qs=sin(qb),gk=1.-smoothstep(.6,2.6,ab),gd=0.;vec3 Q=vec3(-cos(qa)*qs,cos(qb),sin(qa)*qs);
  if(gk>0.){vec3 P=Q*vec3(22.,88.,22.);float a1=fbm(P+zeit*.004),a2=fbm(P*vec3(2.7,2.3,2.7)+a1*4.),a3=fbm(P*vec3(8.,6.5,8.)+a2*5.-zeit*.01);c=texture2D(map,vUv+vec2((a2-.47)*.012+(a3-.47)*.0035,(a1-.47)*.0050+(a3-.47)*.0024)*gk*WIRBEL).rgb;gd=((a2-.47)*.6+(a3-.47))*gk;}
  c*=pow((c+.02)/(texture2D(map,vUv,5.).rgb+.02),vec3(KONTR));c*=1.+gd*GASD;
  #ifdef CIRRUS
   c=mix(c,vec3(.78,.90,1.),smoothstep(.55,.80,fbm(Q*vec3(6.,52.,6.)+3.)+gd*.25)*smoothstep(.40,.62,fbm(Q*3.+9.))*.55);
  #endif
  }
 #endif
 #ifdef BUMP
  float hx=texture2D(map,vUv+vec2(px.x,0.)).g-texture2D(map,vUv-vec2(px.x,0.)).g,hy=texture2D(map,vUv+vec2(0.,px.y)).g-texture2D(map,vUv-vec2(0.,px.y)).g;
  N=normalize(N-(Ta*hx*(1.-fk.z)+B*hy)*bump-Ta*(fk.y-.5)*fk.z*mix(3.4,2.1,nah));
  #ifdef KRATER
   if(nah>0.){vec3 k=krater(G*46.)*(1.-tief*.3)+krater(G*131.+7.)*.85;if(tief>0.)k+=krater(G*390.+3.)*tief*.8;k-=G*dot(G,k);N=normalize(N-k*nah*KRATER);}
  #endif
  if(nah>0.){float e=.0016,q0=fbm(G*170.);N=normalize(N-(Ta*(fbm((G+Ta*e)*170.)-q0)+B*(fbm((G+B*e)*170.)-q0))*nah*2.2);}c*=1.+kn*nah*.55;
 #endif
 float g=dot(G,L),d=max(dot(N,L),0.)*smoothstep(-.02,.06,g),gn=g;
 #ifdef ZWEI
  vec3 L2=normalize(sonne2-vP);float g2=dot(G,L2),d2=max(dot(N,L2),0.)*smoothstep(-.02,.06,g2);gn=max(g,g2);
 #endif
 vec3 o;
 #ifdef ERDE
  vec3 ex=texture2D(extra,vUv).rgb;vec2 gu=dFdx(vUv),gv=dFdy(vUv);float cb=max(.12,sin(vUv.y*3.14159)),fz=fk.z;
  float w1=mix(ex.g,fk.y,fz);vec2 pz=mix(px*1.5,vec2(1.6/16256.,1.6/8128.),fz);float wx=wolkeBei(vUv+vec2(pz.x,0.),gu,gv)-w1,wy=wolkeBei(vUv+vec2(0.,pz.y),gu,gv)-w1;
  vec2 zs=vec2(dot(L,Ta)/(6.28319*cb),dot(L,B)/3.14159)*.0030/max(.22,g);float sch=wolkeBei(vUv+zs*.8,gu*2.,gv*2.);
  w1=clamp(w1+kn*nah*w1*(1.-w1)*1.5,0.,1.);float wolke=smoothstep(0.,.88,w1);c*=1.+kn*nah*.45*(1.-ex.b);
  c=mix(c,c*.75+vec3(.0015,.0065,.015),ex.b);o=c*d*2.5*(1.-smoothstep(.12,.8,sch)*.62);
  // Sonne spiegelt sich im Meer: breiter, matter Schein, weil Wellen das Licht streuen
  vec3 H=normalize(L+E);float nh=max(dot(G,H),0.),wel=1.+kn*nah*1.2;o+=ex.b*(1.-wolke)*(1.-smoothstep(.12,.8,sch)*.7)*(pow(nh,220.)*.16+pow(nh,55.)*.085*wel+pow(nh,12.)*.02)*vec3(1.,.93,.82)*smoothstep(0.,.2,g);
  vec3 Nw=normalize(G-(Ta*wx+B*wy)*1.25);float dw=max(dot(Nw,L),0.)*smoothstep(-.05,.1,g);
  vec3 abend=mix(vec3(1.,.60,.36),vec3(1.),smoothstep(0.,.24,g));
  o=mix(o*mix(vec3(1.,.72,.55),vec3(1.),smoothstep(0.,.2,g)),mix(vec3(.80,.90,1.04),vec3(1.30,1.31,1.32),w1*w1)*dw*abend+vec3(.004,.006,.01),wolke*.96);
  #ifdef ZWEI
   o=o*f1+(c*d2*2.5*(1.-wolke*.96)+mix(vec3(.80,.90,1.04),vec3(1.30,1.31,1.32),w1*w1)*max(g2,0.)*smoothstep(-.05,.1,g2)*wolke*.96)*f2;
  #endif
  o+=NACHT*pow(ex.r,1.6)*1.5*(1.-smoothstep(-.12,.05,gn))*(1.-wolke*.8);
 #else
  #ifdef ZWEI
   o=c*(d*f1+d2*f2)*HELL;
  #else
   o=c*d*HELL;
  #endif
  #ifdef KRATER
   o*=1.-.34*nah;
  #endif
 #endif
 #ifdef IO
  {float a=vUv.x*6.28319,b=(1.-vUv.y)*3.14159;vec3 O=vec3(-cos(a)*sin(b),cos(b),sin(a)*sin(b));float s=0.;for(int i=0;i<9;i++){float e=length(O-GLUT[i].xyz)/GLUT[i].w;s+=exp(-e*e*3.)*(.6+.8*fbm(O*170.+zeit*.05))+exp(-e*1.6)*.05;}o+=vec3(2.6,.62,.10)*s*(1.-.55*smoothstep(-.1,.25,g));}
 #endif
 #ifdef LAVA
  {float gl=smoothstep(.22,.55,c.r-1.6*c.b);o+=vec3(3.4,.85,.16)*gl*(.55+.9*fbm(G*120.+zeit*.06))*(1.-.5*smoothstep(-.1,.3,gn));} // Lava und Lichter der Fabriken leuchten von selbst
 #endif
 #ifdef GAS
  float mu=max(dot(G,E),0.);o*=1.-.5*FEIN+FEIN*fbm(vec3(vUv.x*60.,vUv.y*150.,zeit*.01));o*=.32+.78*pow(mu,.55);
 #endif
 #ifdef SATURN
  float k=-dot(vP,ringN)/dot(L,ringN);
  if(k>0.){float q=(length(vP+L*k)-RI)/(RA-RI);if(q>0.&&q<1.)o*=1.-.86*texture2D(ring,vec2(q,.5)).a;}
 #endif
 #ifdef LUFT
  vec4 lw=luftweg(auge/R,-E,L,length(auge-vP)/R);
  #ifdef ZWEI
   lw.rgb=lw.rgb*f1+luftweg(auge/R,-E,L2,length(auge-vP)/R).rgb*f2;
  #endif
  o=o*(1.-lw.a)+lw.rgb;
 #endif
 if(lampe.w>0.){vec3 l=lampe.xyz-vP;float a=length(l);o+=c*lampe.w*max(dot(N,l/a),0.)*(1.-smoothstep(-.05,.35,gn));} // Scheinwerfer der Erkundungsdrohne auf der Nachtseite
 gl_FragColor=vec4(o+c*.0006,1.);}`;
export const WELT_V = `varying vec3 vP;void main(){vP=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const LUFT_F = `precision highp float;varying vec3 vP;uniform vec3 auge,sonne;uniform float R;
#ifdef ZWEI
uniform vec3 sonne2,f1,f2;
#endif
${LUFTWEG}
void main(){vec4 l=luftweg(auge/R,normalize(vP-auge),normalize(sonne),1e6);
#ifdef ZWEI
l.rgb=l.rgb*f1+luftweg(auge/R,normalize(vP-auge),normalize(sonne2),1e6).rgb*f2;
#endif
gl_FragColor=l;}`;

// Planeten im Triga-System haben zwei Sonnen: o.zwei = Ort der zweiten Sonne, o.f1 und o.f2 die Lichtfarben
export function planet(o, tex, gruppe, fein) {
  const g = new T.Group(); g.position.copy(o.pos); gruppe.add(g);
  const kipp = new T.Group(); kipp.rotation.z = -o.tilt * grad; kipp.rotation.x = o.id === 'saturn' ? .16 : o.kippx || 0; const ringe = o.id === 'saturn' || !!o.ringe; g.add(kipp);
  const def = { HELL: { merkur: '2.3', mond: '2.0', mars: '2.1', venus: '1.35', jupiter: '1.6', saturn: '1.7', uranus: '1.5', neptun: '2.0', pluto: '1.8', io: '1.55', europa: '1.55', titan: '1.7' }[o.id] || o.hell || '2.0' }, RI = o.r * 1.24, RA = o.r * 2.3;
  if (o.bump) def.BUMP = 1; { const w = { jupiter: ['1.', '.38', '.30'], saturn: ['.40', '.65', '.12'], uranus: ['.5', '1.6', '.10'], neptun: ['.9', '.9', '.22'], venus: ['1.6', '1.5', '.16'] }[o.id] || o.wirbel; if (w) [def.WIRBEL, def.KONTR, def.GASD] = w; if (o.id === 'neptun') def.CIRRUS = 1; } { const k = { mond: '.40', merkur: '.40', mars: '.20', pluto: '.14' }[o.id]; if (k && o.bump) def.KRATER = k; } if (o.id === 'erde' || o.extra) def.ERDE = 1; if (o.nacht) def.NACHT = o.nacht; if (o.glut) def.LAVA = 1; if (o.zwei) def.ZWEI = 1; if (o.id === 'io') def.IO = 1; if (o.gas) { def.GAS = 1; def.FEIN = ['jupiter', 'saturn'].includes(o.id) ? '.14' : o.gasfein || '.0'; } if (o.atmoK) def.LUFT = 1; if (FEIN[o.id]) { def.KACHEL = 1; o.fein = fein.neu(); }
  if (ringe) { def.SATURN = 1; def.RI = RI.toFixed(2); def.RA = RA.toFixed(2); }
  const u = { map: { value: tex[o.id] }, extra: { value: tex[o.extra] || tex.erde_extra }, ring: { value: tex.ring }, bump: { value: (o.bump || 0) * 1.6 }, px: { value: new T.Vector2(1 / 2048, 1 / 1024) },
    atmo: { value: new T.Color(...(o.atmo || [1, 1, 1])) }, atmoK: { value: o.atmoK || 0 }, rot: { value: { erde: .05, mars: .12 }[o.id] || o.rot || 0 }, zeit: { value: 0 }, R: { value: o.r }, dick: { value: o.dick || 1 }, auge: { value: V() }, sonne: { value: o.pos.clone().negate() }, ringN: { value: V(0, 1, 0) }, lampe: { value: new T.Vector4() }, ...(o.zwei ? { sonne2: { value: o.zwei.clone().sub(o.pos) }, f1: { value: V(...o.f1) }, f2: { value: V(...o.f2) } } : {}), ...(o.fein ? { fein: fein.u.fein, ...o.fein } : {}) };
  const m = new T.Mesh(new T.SphereGeometry(o.r, 160, 100), new T.ShaderMaterial({ defines: def, uniforms: u, vertexShader: PLANET_V, fragmentShader: PLANET_F })); kipp.add(m); Object.assign(o, { mesh: m, u, g, kipp });
  if (o.atmoK) { const ra = o.r * o.dick; const a = new T.Mesh(new T.SphereGeometry(ra, 128, 80), new T.ShaderMaterial({ defines: o.zwei ? { ZWEI: 1 } : {}, uniforms: { auge: u.auge, sonne: u.sonne, atmo: u.atmo, atmoK: u.atmoK, rot: u.rot, R: u.R, dick: u.dick, ...(o.zwei ? { sonne2: u.sonne2, f1: u.f1, f2: u.f2 } : {}) }, vertexShader: WELT_V, fragmentShader: LUFT_F, side: T.BackSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); a.renderOrder = 2; g.add(a); o.luft = a; }
  if (ringe) {
    kipp.updateWorldMatrix(true, false); u.ringN.value.set(0, 1, 0).transformDirection(kipp.matrixWorld);
    const geo = new T.RingGeometry(RI, RA, 256, 1); geo.rotateX(-Math.PI / 2);
    kipp.add(o.ringM = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { ring: { value: tex.ring }, auge: u.auge, sonne: u.sonne, rn: u.ringN, ton: { value: V(...(o.rington || [1, 1, 1])) }, weg: u.ringWeg = { value: 0 } }, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: WELT_V,
      fragmentShader: `precision highp float;varying vec3 vP;uniform sampler2D ring;uniform vec3 auge,sonne,rn,ton;uniform float weg;${RAUSCHEN}
      void main(){float r=length(vP)/(1.+weg*1.6),q=(r-${RI.toFixed(2)})/${(RA - RI).toFixed(2)};vec4 c=texture2D(ring,vec2(q,.5));vec3 cw=texture2D(ring,vec2(q,.5),3.).rgb;c.rgb=cw*(dot(c.rgb,vec3(.3,.5,.2))/max(dot(cw,vec3(.3,.5,.2)),.02));
       vec3 L=normalize(sonne-vP),E=normalize(auge-vP),m=-vP;float t=dot(m,L),b=length(m-L*t),s=t>0.?smoothstep(${(o.r * .985).toFixed(2)},${(o.r * 1.01).toFixed(2)},b):1.;
       float seite=dot(E,rn)*dot(L,rn)>0.?1.:.45,fein=.82+.36*n3(vec3(r*.28,0.,0.))*.6+.2*n3(vec3(r*1.4,3.,0.));gl_FragColor=vec4(c.rgb*ton*1.9*fein*seite*(s*.985+.015)+vec3(2.2,.8,.2)*weg*(1.-weg)*c.a,c.a*.97*(1.-weg)*(1.-weg));}` })));
    const n = 9000, eis = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: o.eisfarbe || 0xcfc6b6, roughness: .8 }), n), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    for (let i = 0; i < n; i++) { const w = zufall(6.283), d = zufall(RA * .96, RI * 1.05), s = .2 + Math.pow(Math.random(), 5) * 2.4; M.compose(V(Math.cos(w) * d, zufall(1.6, -1.6), Math.sin(w) * d), q.setFromEuler(e.set(zufall(6), zufall(6), 0)), V(s, s * .7, s)); eis.setMatrixAt(i, M); }
    eis.frustumCulled = false; kipp.add(eis); o.eis = eis;
  }
  if (o.id === 'io') { // Vulkanwolken: Schirme aus Gas und Staub, die hochsteigen und rundherum herabrieseln
    const p = [[.05, 0], [.10, .45], [.22, .85], [.45, 1], [.72, .84], [.92, .48], [1, 0]].map(q => new T.Vector2(...q)), geo = new T.LatheGeometry(new T.SplineCurve(p).getPoints(40), 48), mat = new T.ShaderMaterial({ uniforms: { sonne: u.sonne, zeit: u.zeit }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 vUv;varying vec3 n,e,w,l;void main(){vUv=uv;l=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);w=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));gl_Position=projectionMatrix*p;}',
      fragmentShader: `precision highp float;varying vec2 vUv;varying vec3 n,e,w,l;uniform vec3 sonne;uniform float zeit;${RAUSCHEN}void main(){float r=1.-abs(dot(normalize(n),normalize(e))),a=atan(l.z,l.x),s=fbm(vec3(cos(a)*3.,sin(a)*3.,vUv.y*5.-zeit*.22)),t=smoothstep(-.25,.15,dot(w,normalize(sonne)));float d=(smoothstep(0.,1.,r)*.42+.10)*smoothstep(.18,.85,s)*2.*smoothstep(1.,.55,vUv.y)*smoothstep(1.,.86,r);vec3 c=mix(vec3(.05,.06,.10),vec3(.62,.70,.86),t)+vec3(1.6,.42,.08)*exp(-vUv.y*9.);gl_FragColor=vec4(c*d*.62,1.);}` });
    for (const [a, b, h] of GLUT) { const q = new T.Mesh(geo, mat), v = V(...ort(a, b)); q.position.copy(v).multiplyScalar(o.r * .998); q.quaternion.setFromUnitVectors(V(0, 1, 0), v); q.scale.set(h * o.r * .95, h * o.r, h * o.r * .95); q.renderOrder = 3; m.add(q); }
  }
  if (o.id === 'uranus') for (const [a, b, al] of [[1.62, 1.625, .16], [1.75, 1.755, .12], [1.99, 2.005, .3]]) { const geo = new T.RingGeometry(o.r * a, o.r * b, 220, 1); geo.rotateX(-Math.PI / 2); kipp.add(new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x9aa5ab, transparent: true, opacity: al, side: T.DoubleSide, depthWrite: false }))); }
}

// ---------- Raumstation ----------
function station() {
  const g = new T.Group(), st = o => new T.MeshStandardMaterial(o), w = st({ color: 0xd4d6d8, roughness: .5, metalness: .05, emissive: 0x0a0c10 }), d = st({ color: 0x9a9ea4, roughness: .5, metalness: .1, emissive: 0x08090c }), gold = st({ color: 0xa87a34, roughness: .4, metalness: .15 });
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#24345e'; x.fillRect(0, 0, 128, 512); x.strokeStyle = '#a79c74'; for (let i = 0; i <= 32; i++) { x.lineWidth = i % 4 ? 1 : 2.5; x.beginPath(); x.moveTo(0, i * 16); x.lineTo(128, i * 16); x.stroke(); } for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 512); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const p = st({ map: t, roughness: .3, metalness: .05, emissive: 0x040814, side: T.DoubleSide }), add = (geo, m, a, b, e, rx = 0, ry = 0, rz = 0) => { const q = new T.Mesh(geo, m); q.position.set(a, b, e); q.rotation.set(rx, ry, rz); g.add(q); return q; };
  const R = saat(5), traeger = new T.InstancedMesh(new T.CylinderGeometry(.008, .008, 1, 5), d, 220), M = new T.Matrix4(), q = new T.Quaternion(), A = V(), B = V(); let n = 0; const stab = (a, b) => { const l = a.distanceTo(b); M.compose(a.clone().lerp(b, .5), q.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, l, 1)); traeger.setMatrixAt(n++, M); };
  for (let i = 0; i < 24; i++) { const x0 = -2.4 + i * .2, e = [[-.07, -.07], [.07, -.07], [.07, .07], [-.07, .07]]; e.forEach(([y, z], k) => { stab(A.set(x0, y, z).clone(), B.set(x0 + .2, y, z).clone()); const f = e[(k + 1) % 4]; stab(A.set(x0, y, z).clone(), B.set(x0 + (i % 2) * .2, f[0], f[1]).clone()); }); } traeger.count = n; g.add(traeger);
  for (const s of [-1, 1]) for (const a of [1.35, 2.15]) for (const y of [-1, 1]) { add(new T.PlaneGeometry(.36, 1.5), p, s * a, y * .92, 0, .35); add(new T.CylinderGeometry(.012, .012, 1.6), d, s * a, y * .85, 0); }
  add(new T.CylinderGeometry(.13, .13, 1.5, 20), w, 0, -.16, .3, Math.PI / 2); add(new T.CylinderGeometry(.115, .13, .7, 20), w, .0, -.16, -.8, Math.PI / 2); add(new T.CylinderGeometry(.12, .12, .9, 20), w, .05, -.16, .62, 0, 0, Math.PI / 2); add(new T.CylinderGeometry(.09, .12, .22, 20), gold, 0, -.36, .3); for (let i = 0; i < 26; i++) add(new T.BoxGeometry(.03 + R() * .08, .02 + R() * .06, .03 + R() * .09), R() > .5 ? w : d, (R() - .5) * .3, -.16 + (R() - .5) * .3, -1 + R() * 2);
  for (const s of [-1, 1]) { const r = add(new T.PlaneGeometry(.26, 1.0), st({ color: 0xe9ebec, roughness: .6, side: T.DoubleSide }), s * .62, 0, -.55, Math.PI / 2 - .3); r; }
  return g;
}

// ---------- Himmel: Foto-Karte der Milchstraße plus scharfe Sterne ----------
// Farbabstimmung der Himmelskarte: hebt das Band der Milchstraße an, ohne die hellen Sterne auszubrennen, nimmt den Blaustich heraus und färbt das helle
// Zentrum warm, wie es wirklich aussieht. Der fast schwarze Himmel abseits davon bleibt dunkel (dort würde das Aufhellen nur die Kästchen der Bilddatei zeigen).
// weich = Helligkeit der Umgebung aus einer stark verkleinerten Fassung der Karte. hub = 0 lässt die Karte, wie sie ist (leuchtender Nebel im Triga-System).
export const HIMMELTON = /* glsl */`vec3 himmelton(vec3 c,float weich,float hub){if(hub<.01)return c;float l=dot(c,vec3(.3,.5,.2)),g=hub*mix(.55,1.,smoothstep(.0010,.0055,weich));
 vec3 n=mix(c,l*vec3(1.05,1.,.93),.42)*mix(vec3(.90,.96,1.10),vec3(1.16,1.,.80),smoothstep(.006,.07,weich));return n*g/(1.+n*g*.42);}`;
function himmel(tex) {
  const g = new T.Group(); g.scale.setScalar(1200);
  const ku = { map: { value: tex.milch }, k: { value: 1 }, hub: { value: 2.3 } };
  const kuppel = new T.Mesh(new T.SphereGeometry(100, 48, 32), new T.ShaderMaterial({ uniforms: ku, side: T.BackSide, depthWrite: false, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D map;uniform float k,hub;${HIMMELTON}void main(){vec3 c=texture2D(map,vUv).rgb,w=c;if(hub>.01)w=texture2D(map,vUv,5.).rgb;gl_FragColor=vec4(himmelton(c,dot(w,vec3(.3,.5,.2)),hub)*k,1.);}` })); kuppel.rotation.set(.9, .4, .5); kuppel.renderOrder = -20; g.add(kuppel);
  // Sterne: viele schwache, wenige helle (jede Größenklasse hat knapp dreimal so viele Sterne wie die nächsthellere), Farben nach Temperatur, dichter zur Milchstraße hin.
  // Jeder Punkt ist mindestens gut drei Bildpunkte groß und weich: So flimmert beim Drehen nichts. Die Sterne hängen an der Kuppel und drehen sich mit ihr.
  const n = 14000, p = new Float32Array(n * 3), f = new Float32Array(n * 3), s = new Float32Array(n * 2), R = saat(4711), gauss = () => { let a = 0; for (let i = 0; i < 4; i++) a += R(); return (a - 2) * 1.73; },
    far = [[1, .97, .92, .34], [.82, .89, 1, .24], [1, .91, .74, .20], [1, .80, .58, .12], [.70, .80, 1, .06], [1, .64, .44, .04]];
  for (let i = 0; i < n; i++) {
    let x, y, z; if (R() < .58) { const b = gauss() * .17, l = R() < .5 ? gauss() * 1.15 : R() * 6.28319; x = Math.cos(b) * Math.cos(l); y = Math.sin(b); z = Math.cos(b) * Math.sin(l); } else { y = R() * 2 - 1; const l = R() * 6.28319, q = Math.sqrt(1 - y * y); x = q * Math.cos(l); z = q * Math.sin(l); }
    p.set([x * 90, y * 90, z * 90], i * 3); const t = Math.min(8.6, -Math.log(1 - R() * .9999) / 1.03), hell = .015 * Math.pow(2.512, t * .88); let w = R(), c = far[0]; for (const q of far) { if (w < q[3]) { c = q; break; } w -= q[3]; }
    const satt = Math.min(1, .45 + t * .14); f.set([hell * (1 + (c[0] - 1) * satt), hell * (1 + (c[1] - 1) * satt), hell * (1 + (c[2] - 1) * satt)], i * 3); s.set([3.2 + Math.max(0, t - 2.2) * 1.55, t > 4.4 ? Math.min(.16, (t - 4.4) * .05) : 0], i * 2);
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('f', new T.BufferAttribute(f, 3)); geo.setAttribute('s', new T.BufferAttribute(s, 2));
  const sterne = new T.Points(geo, new T.ShaderMaterial({ uniforms: { dpr: { value: 1.5 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 f;attribute vec2 s;varying vec3 vF;varying vec2 vS;uniform float dpr,k;void main(){vF=f*k;vS=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s.x*dpr;}`,
    fragmentShader: `varying vec3 vF;varying vec2 vS;void main(){float r=length(gl_PointCoord-.5)*vS.x;gl_FragColor=vec4(vF*(exp(-r*r*1.25)+vS.y*exp(-r*.85)*smoothstep(vS.x*.5,vS.x*.28,r)),1.);}` })); sterne.renderOrder = -19; sterne.frustumCulled = false; kuppel.add(sterne);
  // Planeten sehen aus der Ferne wie helle Sterne aus
  const pn = Math.max(...SYSTEME.map(s => s.orte.length)), pp = new Float32Array(pn * 3), pf = new Float32Array(pn * 3), ps = new Float32Array(pn * 2), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('f', new T.BufferAttribute(pf, 3)); pg.setAttribute('s', new T.BufferAttribute(ps, 2)); const wandel = new T.Points(pg, sterne.material); wandel.renderOrder = -18; wandel.frustumCulled = false; g.add(wandel);
  g.planeten = kam => { const a = V(), c = new T.Color(); pf.fill(0); ORTE.forEach((o, i) => { a.copy(o.pos).sub(kam.position); const l = a.length(), px = o.r / l * 900, k = o.stern || o.form === 'loch' ? 0 : Math.max(0, 1 - px / 1.6) * Math.min(1, .35 + o.r / 300); a.multiplyScalar(85 / l); pp.set([a.x, a.y, a.z], i * 3); c.set(o.farbe); pf.set([c.r * k * 1.6, c.g * k * 1.6, c.b * k * 1.6], i * 3); ps[i * 2] = 4.6; ps[i * 2 + 1] = .05; }); for (const n of ['position', 'f', 's']) pg.attributes[n].needsUpdate = true; };
  g.sterne = sterne; g.kuppel = kuppel; let hell = 1, stark = 1; g.staerke = v => { stark = v; ku.k.value = v * hell; sterne.material.uniforms.k.value = v; };
  g.system = i => { hell = i ? .72 : 1; g.staerke(stark); ku.map.value = i ? tex.nebel : tex.milch; ku.hub.value = i ? 0 : 2.3; kuppel.rotation.set(...(i ? [.25, 2.1, -.3] : [.9, .4, .5])); }; return g; // im Triga-System steht ein leuchtender Nebel am Himmel
}

// ---------- Sonne ----------
// o.sternton färbt den Stern: [Farbe, wie stark die eigene Farbe der Oberfläche weicht]
export function sonne(o, tex, gruppe) {
  const g = new T.Group(); g.position.copy(o.pos); gruppe.add(g); o.g = g; const [ton, weiss] = o.sternton || [[1, 1, 1], 0], u = o.u = { map: { value: tex.sonne }, zeit: { value: 0 }, fern: { value: 0 }, auge: { value: V() }, ton: { value: V(...ton) }, weiss: { value: weiss } };
  o.mesh = new T.Mesh(new T.SphereGeometry(o.r, 128, 90), new T.ShaderMaterial({ uniforms: u, vertexShader: PLANET_V,
    fragmentShader: `precision highp float;varying vec2 vUv;varying vec3 vN,vP;uniform sampler2D map;uniform float zeit,fern,weiss;uniform vec3 auge,ton;${RAUSCHEN}
    void main(){vec3 N=normalize(vN),E=normalize(auge-vP);float mu=max(dot(N,E),0.);
     vec3 q=N*7.;float a=fbm(q+vec3(0.,zeit*.012,0.)),b=fbm(q*2.6+a*3.4-zeit*.02),k=fbm(N*42.+b*2.+zeit*.05),fi=abs(fbm(N*11.+a*4.)-.47);
     float t=texture2D(map,vUv+vec2(a-.5,b-.5)*.006).g;
     float na=1.-smoothstep(.2,1.3,length(auge-vP)/length(vP)),ko=fbm(N*130.+a*2.+zeit*.08),kf=na>0.?fbm(N*520.+ko*3.-zeit*.1)-.47:0.;float h=.40+t*.34+(b-.45)*.34+(k-.45)*.34+(ko-.47)*.42+kf*na*.6;h-=smoothstep(.045,.0,fi)*.12;float hell=smoothstep(.62,.95,h);
     float fl=smoothstep(.70,.80,fbm(N*2.6+3.7))*step(abs(N.y),.6);h*=1.-fl*.85;
     vec3 c=mix(vec3(.20,.018,.0),vec3(.95,.24,.02),smoothstep(.12,.55,h));c=mix(c,vec3(1.35,.68,.16),smoothstep(.5,.86,h));c+=vec3(1.5,1.05,.5)*hell*1.2;
     c*=mix(vec3(.62,.30,.13),vec3(1.32,1.28,1.2),pow(mu,.62));c+=vec3(1.,.30,.04)*pow(1.-mu,5.)*.9;c=mix(c*1.45,mix(vec3(3.4,1.5,.5),vec3(9.,8.2,7.),pow(mu,.38)),fern);gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.42,.40,.18))),weiss)*ton,1.);}` })); g.add(o.mesh);
  const cor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: { zeit: u.zeit, fern: u.fern, ton: u.ton, weiss: u.weiss }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec2 vQ;void main(){vQ=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec2 vQ;uniform float zeit,fern,weiss;uniform vec3 ton;${RAUSCHEN}
    void main(){float r=length(vQ)*5.;vec2 d=normalize(vQ+1e-5);float e=max(r-.985,0.);float n=fbm(vec3(d*2.4,zeit*.01)),m=fbm(vec3(d*22.,r*.6-zeit*.02)),w=fbm(vec3(d*6.+e*2.,e*5.-zeit*.05));
     float st=smoothstep(.34,.72,n);float a=exp(-e*mix(4.6,1.25,st))*(.05+st*.50)*(.55+m*.9)+exp(-e*26.)*.55+exp(-e*7.)*.14;
     float pr=smoothstep(.60,.78,fbm(vec3(d*5.,2.)))*smoothstep(.16,.0,e)*smoothstep(.40,.62,w);
     a*=smoothstep(5.,1.6,r)*mix(1.,exp(-e*1.7),fern);vec3 c=mix(vec3(1.,.86,.66),vec3(.93,.95,1.),clamp(e*.8,0.,1.))*a*mix(.62,1.0,fern)+vec3(1.4,.24,.05)*pr*1.4*(1.-fern);gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.42,.40,.18))),weiss)*ton,1.);}` })); cor.scale.setScalar(o.r * 10); cor.renderOrder = 1; g.add(cor); o.corona = cor;
}

function scheibe(f) { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); f(x, n); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
export const GLANZ = {
  get t() { if (this._t) return this._t; // weicher Lichtfleck mit Gleitkommawerten, sonst sieht man im Dunkeln Ringe
    const n = 128, b = new Uint16Array(n * n * 4), h = T.DataUtils.toHalfFloat; for (let i = 0; i < n * n; i++) { const u = (i % n + .5) / n * 2 - 1, v = (Math.floor(i / n) + .5) / n * 2 - 1, d = Math.hypot(u, v); b.set([h(1), h(1), h(1), h((Math.exp(-d * d * 9) * .75 + .25 * Math.exp(-d * 5)) * Math.max(0, 1 - d * d) ** 2)], i * 4); }
    const t = this._t = new T.DataTexture(b, n, n, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; },
  // Rauchballen: vier verschiedene, mit weichem Rand und innerer Struktur
  get rauch() { return this._r ||= scheibe((x, n) => { const h = n / 2, b = x.createImageData(n, n), s = (a, b, k) => { const f = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5; return f - Math.floor(f); }, g = (a, b, k) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (s(i, j, k) * (1 - p) + s(i + 1, j, k) * p) * (1 - q) + (s(i, j + 1, k) * (1 - p) + s(i + 1, j + 1, k) * p) * q; }; for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) { const k = (y >= h) * 2 + (z >= h), u = (z % h) / h, v = (y % h) / h; let f = 0, a = .5, m = 4; for (let o = 0; o < 5; o++) { f += a * g(u * m, v * m, k + o * 9); a *= .5; m *= 2; } const d = Math.hypot(u - .5, v - .5) * 2, al = Math.max(0, Math.min(1, (1 - d) * 1.9 - (1 - f) * .85)) * Math.max(0, 1 - d ** 3), l = 130 + f * 150 - (v - .5) * 90; b.data.set([l, l, l, al * 255], (y * n + z) * 4); } x.putImageData(b, 0, 0); }); },
};

export function glatt(g) { // gemeinsame Normalen für gleiche Punkte, damit keine Kanten zu sehen sind
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const s = m.get(k(i)) || m.set(k(i), V()).get(k(i)); s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); } for (const s of m.values()) s.normalize(); for (let i = 0; i < p.count; i++) { const s = m.get(k(i)); n.setXYZ(i, s.x, s.y, s.z); } return g;
}
export function felsGeo(seed, fein) {
  const g = new T.IcosahedronGeometry(1, fein), p = g.attributes.position, v = V(), R = saat(Math.floor(seed * 1000)), kr = Array.from({ length: 26 }, () => ({ d: V(R() - .5, R() - .5, R() - .5).normalize(), r: .10 + R() ** 3 * .5 }));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let n = Math.sin(v.x * 2.1 + seed) * Math.cos(v.y * 2.7 + seed * 2) * .2 + Math.sin(v.z * 5 + seed * 3) * Math.sin(v.x * 4.3) * .06 + Math.sin(v.y * 11 + seed) * Math.sin(v.z * 10 + v.x * 6) * .02; for (const c of kr) { const d = Math.acos(Math.min(1, v.dot(c.d))) / c.r; if (d < 1.35) n += d < 1 ? (d * d - 1) * c.r * .24 : (1.35 - d) * c.r * .16; } v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y * .8, v.z * 1.12); } return glatt(g);
}

export function baueWelt(szene, tex, r) {
  // dach hält alles, was im All zu sehen ist; welt ist das Sonnensystem. Andere Sternsysteme (js/triga.js) hängen sich daneben ein, gezeigt wird immer nur eines.
  const dach = new T.Group(); szene.add(dach); const welt = new T.Group(); dach.add(welt); const nach = {}, SOL = SYSTEME[0].orte, andere = []; let sys = 0; for (const o of ALLE) nach[o.id] = o;
  for (const o of ALLE) { const w = o.winkel * grad; o.pos = V(Math.cos(w) * o.dist, o.y, Math.sin(w) * o.dist); if (o.um) o.pos.add(nach[o.um].pos); }
  const hi = himmel(tex); szene.add(hi); const bahnen = new T.Group(); dach.add(bahnen);
  for (const o of ALLE) if (o.dist && !o.um && !['komet', 'asteroiden'].includes(o.id)) { const p = []; for (let i = 0; i < 1400; i++) { const a = i / 1400 * 6.28319; p.push(V(Math.cos(a) * o.dist, o.y, Math.sin(a) * o.dist)); } const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(p), new T.LineBasicMaterial({ color: 0x9fb4cc, transparent: true, opacity: .055, depthWrite: false })); l.o = o; l.visible = !o.sys; bahnen.add(l); }
  const fein = baueFein(r); sonne(nach.sonne, tex, welt); for (const o of SOL) if (tex[o.id] && o.id !== 'sonne') planet(o, tex, welt, fein);

  const monde = [], mond = (o, rr, d, c, v, p, y = 0) => { const m = new T.Mesh(new T.SphereGeometry(rr, 48, 32), new T.MeshStandardMaterial({ map: tex.mond, bumpMap: tex.mond, bumpScale: 2, color: c, roughness: 1 })); o.g.add(m); monde.push({ m, d, v, p, y }); };
  mond(nach.jupiter, 144.6, 28000, 0xb5aca0, .0006, 1.2, 900); mond(nach.jupiter, 132, 42000, 0x8d857d, .0004, 3.6, -1400); mond(nach.saturn, 42, 14500, 0xd8d6d2, .0009, 1.9, 700); mond(nach.neptun, 29.5, 2150, 0xe4d8d2, .008, 2, 250); mond(nach.pluto, 13.2, 190, 0xb0aaa8, .008, 2.1, 30);

  // Asteroidengürtel
  const A = nach.asteroiden, fern = new T.MeshStandardMaterial({ map: tex.mond, color: 0xa3978a, roughness: 1 }), nah = new T.MeshStandardMaterial({ map: tex.mond, bumpMap: tex.mond, bumpScale: 6, color: 0xb0a496, roughness: 1 }), geos = [1.3, 4.1, 7.7].map(s => felsGeo(s, 9)), klein = [2.2, 5.3, 8.1].map(s => felsGeo(s, 2)), gurt = new T.Group(); welt.add(gurt);
  const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
  for (let s = 0; s < 12; s++) { const im = new T.InstancedMesh(klein[s % 3], fern, 120), w0 = s / 12 * 6.28319; for (let i = 0; i < 120; i++) { const w = w0 + zufall(.5236), d = A.dist + zufall(6800, -6800), g = Math.pow(Math.random(), 4) * 130 + 8; M.compose(V(Math.cos(w) * d, zufall(1400, -1400), Math.sin(w) * d), q.setFromEuler(e.set(zufall(6), zufall(6), zufall(6))), V(g, g * zufall(1, .7), g)); im.setMatrixAt(i, M); } im.computeBoundingSphere(); gurt.add(im); }
  A.g = new T.Group(); A.g.position.copy(A.pos); welt.add(A.g); A.brocken = []; A.mesh = new T.Mesh(felsGeo(1.3, 34), nah); A.mesh.scale.setScalar(A.r); A.g.add(A.mesh);
  for (let i = 0; i < 70; i++) { const m = new T.Mesh(geos[i % 3], nah), v = V(zufall(1, -1), zufall(.5, -.5), zufall(1, -1)).normalize().multiplyScalar(zufall(70, 17)); m.scale.setScalar(i < 5 ? zufall(3, 1.4) : Math.pow(Math.random(), 2.5) * 1.1 + .08); m.position.copy(v); m.dreh = V(zufall(.16, -.16), zufall(.16, -.16)); A.g.add(m); A.brocken.push(m); }

  // Einzelne Brocken, die beim freien Flug vorbeiziehen: ein Würfel um das Schiff, der sich endlos wiederholt, im Gürtel dicht
  const FN = 132, FS = 520, feld = [0, 1, 2].map(k => { const im = new T.InstancedMesh(felsGeo([1.3, 4.1, 7.7][k], 4), nah, FN / 3); im.frustumCulled = false; dach.add(im); return im; }), fp = Array.from({ length: FN }, () => ({ p: V(Math.random(), Math.random(), Math.random()).multiplyScalar(FS), g: .25 + Math.pow(Math.random(), 4) * 4.2, a: V(zufall(1, -1), zufall(1, -1), zufall(1, -1)).normalize(), w: zufall(.5, .05) })), fq = V();
  function brocken(pos, t, frei = 1) { const d = Math.hypot(pos.x, pos.z), dicht = (sys ? .16 : Math.max(.16, 1 - T.MathUtils.smoothstep(Math.abs(d - A.dist), 6800, 14000))) * frei; let best = 1e9; for (let i = 0; i < FN; i++) { const f = fp[i], h = FS / 2, um = (a, b) => ((a - b) % FS + FS * 1.5) % FS - h; fq.set(um(f.p.x, pos.x), um(f.p.y, pos.y), um(f.p.z, pos.z)); let l = fq.length(); const da = i / FN < dicht, s = da ? f.g * T.MathUtils.smoothstep(h - l, 0, 70) : 0; if (l < 7 + s) { fq.multiplyScalar((7 + s) / Math.max(.01, l)); l = 7 + s; } if (s > .1) best = Math.min(best, l); (f.q ||= V()).copy(fq); f.s = f.weg > t ? 0 : s; M.compose(fq, q.setFromAxisAngle(f.a, t * f.w + i), V(f.s, f.s, f.s)); feld[i % 3].setMatrixAt(Math.floor(i / 3), M); } for (const f of feld) f.position.copy(pos), f.instanceMatrix.needsUpdate = true; return best; }
  const brockenTreffer = (p, r) => fp.find(f => f.s > .2 && f.q.distanceToSquared(p) < (f.s * 1.1 + r) ** 2), brockenZiel = v => { let b = null, w = .80; for (const f of fp) { if (!(f.s > .35)) continue; const l = f.q.length(), c = f.q.dot(v) / l - l * .0004; if (l < 170 && c > w) { w = c; b = f; } } return b; };

  // Komet: kleiner Kern, Gasschweif (blau, gerade) und Staubschweif (gelblich, gekrümmt)
  const K = nach.komet; K.g = new T.Group(); K.g.position.copy(K.pos); welt.add(K.g); K.zeit = { value: 0 };
  K.mesh = new T.Mesh(felsGeo(4.1, 34), new T.MeshStandardMaterial({ map: tex.mond, bumpMap: tex.mond, bumpScale: 6, color: 0x8f9396, roughness: .9 })); K.mesh.scale.setScalar(K.r); K.g.add(K.mesh);
  const weg = K.pos.clone().normalize(), biege = V(0, .22, .14), wegK = V();
  const koma = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: { zeit: K.zeit, d: { value: new T.Vector3(1, 0, 0) }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec2 vQ;void main(){vQ=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float;varying vec2 vQ;uniform float zeit,k;uniform vec3 d;${RAUSCHEN}void main(){float fl=length(d.xy);vec2 t=fl>1e-4?d.xy/fl:vec2(1.,0.);float r=length(vQ),u=dot(vQ,t),w=vQ.x*t.y-vQ.y*t.x;
     float rho=r-u*fl*.82,n=fbm(vec3(vQ*3.2-t*zeit*.05,zeit*.02)),j=fbm(vec3(vQ/max(r,1e-4)*2.6,r*5.-zeit*.12));
     float h=exp(-rho*9.5)*(.40+n*.8)*exp(-r*1.6)+exp(-rho*26.)*1.5+exp(-r*r*900.)*5.;h*=1.+(j-.45)*1.3*smoothstep(.5,.05,r);h*=smoothstep(1.,.55,r);
     vec3 c=mix(vec3(.20,.50,.44),vec3(.95,.98,.92),clamp(exp(-rho*17.)*1.5,0.,1.));gl_FragColor=vec4(c*h*.30*k,1.);}` })); koma.scale.setScalar(170); K.g.add(koma); K.koma = koma; K.kopf = kam => { koma.quaternion.copy(kam.quaternion); koma.material.uniforms.d.value.copy(wegK.copy(weg).applyQuaternion(koma.quaternion.clone().invert())); koma.material.uniforms.k.value = .32 + .68 * T.MathUtils.smoothstep(kam.position.distanceTo(K.pos) / K.r, 5, 34); };
  for (const [l, b0, b1, f, kr, st] of [[620, 3, 34, [.30, .52, .95], 0, 26], [460, 4, 70, [.95, .82, .62], .55, 9]]) for (let k = 0; k < 3; k++) {
    const geo = new T.PlaneGeometry(1, 1, 1, 40), p = geo.attributes.position, seite = V(0, 1, 0).applyAxisAngle(weg, k * 1.047 + kr); for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, s = p.getX(i) * 2 * (b0 + (b1 - b0) * t); const v = weg.clone().multiplyScalar(t * l).addScaledVector(biege, kr * t * t * l).addScaledVector(seite, s); p.setXYZ(i, v.x, v.y, v.z); }
    const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { zeit: K.zeit, f: { value: new T.Color(...f) } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv;uniform float zeit;uniform vec3 f;${RAUSCHEN}void main(){float x=(vUv.x-.5)*2.,y=vUv.y;float n=fbm(vec3(x*${st}.,y*2.5-zeit*.10,${k}.)),a=exp(-x*x*5.)*(1.-x*x);gl_FragColor=vec4(f*a*pow(1.-y,1.6)*(.25+n*n*2.6)*.24*smoothstep(0.,.07,y),1.);}` })); m.frustumCulled = false; K.g.add(m);
  }

  for (const o of SOL) if (tex[o.id] && ['jupiter', 'saturn'].includes(o.um)) { const p = nach[o.um], w = Math.atan2(-p.pos.z, -p.pos.x), m = o.pos.clone().sub(p.pos), s = Math.sin(Math.atan2(m.z, m.x) - w) > 0 ? -1 : 1; o.halt = m.normalize().applyAxisAngle(V(0, 1, 0), s * { io: .56, europa: .45, titan: .40 }[o.id]).normalize(); } // so steht der große Planet bei der Ankunft neben dem Mond
  for (const o of ALLE) { // Richtung, aus der das Schiff ankommt: Sonnenlicht fällt schräg von der Seite ein
    if (o.halt) continue; if (!o.dist) { o.halt = V(.8, .2, .55).normalize(); continue; }
    const s = o.pos.clone().negate(); s.y = 0; s.normalize(); o.halt = s.applyAxisAngle(V(0, 1, 0), o.id === 'komet' ? 1.5 : .95).add(V(0, { saturn: .5, jupiter: -.08 }[o.id] ?? .12, 0)).normalize();
  }
  // Schauseite: dreht den Planeten so, dass bei der Ankunft das Interessante zu sehen ist (u = Stelle auf der Karte)
  const SCHAU = { erde: .30, jupiter: .40, pluto: .47, mars: .27, neptun: .54, mond: .46, merkur: .87, venus: .5, uranus: .5, saturn: .5, io: .72, europa: .33, titan: .30 };
  const schau = o => { if (!SCHAU[o.id]) return; const d = o.halt.clone().applyQuaternion(o.kipp.quaternion.clone().invert()), f = SCHAU[o.id] * 6.28319; o.mesh.rotation.y = Math.atan2(Math.sin(f), -Math.cos(f)) - Math.atan2(d.z, d.x) - o.spin * 6; };
  const sta = station(); sta.scale.setScalar(.5); nach.erde.g.add(sta); sta.traverse(m => { m.castShadow = m.receiveShadow = false; });

  // Scharfe 4K-Karten erst laden, wenn ein Planet zum Ziel wird; höchstens zwei bleiben im Speicher
  const HD = ['sonne', 'merkur', 'venus', 'erde', 'mond', 'mars', 'jupiter', 'saturn', 'pluto', 'io', 'europa', 'titan'], geladen = new Map(), lader = new T.TextureLoader();
  async function scharf(o) {
    if (!HD.includes(o.id) || geladen.has(o.id)) return; const teile = o.id === 'erde' ? [['map', 'erde'], ['extra', 'erde_extra']] : [['map', o.id]], ein = { o, t: [] }; geladen.set(o.id, ein);
    for (const [k, n] of teile) try { const t = await lader.loadAsync(`tex/hd/${n}.jpg`); if (!geladen.has(o.id)) { t.dispose(); return; } if (n !== 'erde_extra') t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; r.initTexture(t); ein.t.push(t); o.u[k].value = t; if (k === 'map' && o.u.px) o.u.px.value.set(1 / 4096, 1 / 2048); } catch { }
    while (geladen.size > 2) { const [id, alt] = geladen.entries().next().value; geladen.delete(id); alt.o.u.map.value = tex[id]; if (alt.o.u.extra) alt.o.u.extra.value = tex.erde_extra; alt.o.u.px?.value.set(1 / 2048, 1 / 1024); alt.t.forEach(t => t.dispose()); }
  }
  const tmp = V();
  return { welt: dach, fein, brocken, brockenTreffer, brockenZiel, himmel: hi, nach, schau, scharf, bahnen, get sys() { return sys; },
    dazu(a) { andere.push(a); }, // ein weiteres Sternsystem: { g, schritt(dt, t, kam) }
    system(i) { sys = i; welt.visible = !i; andere.forEach((a, k) => { a.g.visible = i === k + 1; if (i !== k + 1) a.aus?.(); }); for (const l of bahnen.children) l.visible = l.o.sys === i; hi.system(i); },
    schritt(dt, t, kam) {
      if (dach.visible) fein.schritt(dt, ORTE, kam); if (sys) andere[sys - 1].schritt(dt, t, kam);
      hi.position.copy(kam.position); hi.planeten(kam); for (const l of bahnen.children) l.material.opacity = .038 * T.MathUtils.smoothstep(kam.position.distanceTo(l.o.pos), 3000, 14000); for (const o of ORTE) { if (o.u) o.u.auge.value.copy(kam.position).sub(o.pos); if (o.mesh && o.id !== 'asteroiden') o.mesh.rotation.y += o.spin * dt; if (o.u) o.u.zeit.value = t; }
      for (const S of ORTE) if (S.corona) { S.corona.quaternion.copy(kam.quaternion); S.u.fern.value = T.MathUtils.smoothstep(kam.position.distanceTo(S.pos), S.r * 2.4, S.r * 5.2); } K.zeit.value = t; K.kopf(kam);
      for (const m of monde) { const a = m.p + t * m.v; m.m.position.set(Math.cos(a) * m.d, m.y, Math.sin(a) * m.d); m.m.rotation.y = -a; }
      A.mesh.rotation.y += dt * .012; for (const b of A.brocken) { b.rotation.x += b.dreh.x * dt; b.rotation.y += b.dreh.y * dt; } for (const o of ORTE) if (o.eis) { o.eis.visible = kam.position.distanceTo(o.pos) < (o.id === 'saturn' ? 6500 : o.r * 2.6); o.eis.rotation.y += dt * .004; }
      const E = nach.erde; tmp.copy(E.halt).applyAxisAngle(V(0, 1, 0), -.30 + Math.sin(t * .02) * .04).multiplyScalar(48.2).addScaledVector(E.halt, E.r * E.hover - 54.6); tmp.y += 2.6; sta.position.copy(tmp); sta.rotation.set(.5, 1.1 + t * .01, .35);
    } };
}
