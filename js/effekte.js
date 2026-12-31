// Bildnachbearbeitung (Überstrahlen, Blitz, Farbsaum), Staub, Raumsprung, Rauch, Linsenlichter.
import * as T from '../lib/three-r187.js';
import { RAUSCHEN, GLANZ, zufall } from './welt.js';
const V = (x, y, z) => new T.Vector3(x, y, z);

export class Bild {
  constructor(r) {
    this.r = r; const ok = r.extensions.has('EXT_color_buffer_half_float') || r.extensions.has('EXT_color_buffer_float'); this.typ = ok ? T.HalfFloatType : T.UnsignedByteType;
    const o = { type: this.typ, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.haupt = new T.WebGLRenderTarget(4, 4, { type: this.typ, samples: 4 }); this.stufen = [0, 1, 2, 3, 4, 5].map(() => new T.WebGLRenderTarget(4, 4, o)); this.leuchten = true;
    const v = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`, m = (f, u, x = {}) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: 'precision highp float;varying vec2 vUv;' + f, uniforms: u, depthTest: false, depthWrite: false, ...x });
    this.runter = m(`uniform sampler2D t;uniform vec2 px;uniform float erst;
      vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(24.));if(erst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.,3.2,l)+.006;}return c;}
      void main(){vec3 a=s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625;gl_FragColor=vec4(a,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, erst: { value: 0 } });
    this.rauf = m(`uniform sampler2D t;uniform vec2 px;uniform float k;vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}
      void main(){vec3 a=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.);gl_FragColor=vec4(a/16.*k,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, transparent: true });
    this.ende = m(`uniform sampler2D t,b;uniform float blitz,saum,zeit,bk,dunkel,scharf;uniform vec2 px;uniform vec3 blitzF,nebelF;uniform float nebel;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 q=vUv-.5;vec2 o=q*dot(q,q)*saum;vec3 c;
       if(saum>.001){c=vec3(0.);float zf=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);for(int i=0;i<6;i++){float f=(float(i)+zf)/6.;vec2 u=vUv-o*f*1.5;c+=vec3(texture2D(t,u-o*.12).r,texture2D(t,u).g,texture2D(t,u+o*.12).b)/6.;}}else{c=texture2D(t,vUv).rgb;if(scharf>.001){vec3 n=texture2D(t,vUv+vec2(0.,px.y)).rgb,s=texture2D(t,vUv-vec2(0.,px.y)).rgb,e=texture2D(t,vUv+vec2(px.x,0.)).rgb,w=texture2D(t,vUv-vec2(px.x,0.)).rgb;
         vec3 mn=min(c,min(min(n,s),min(e,w))),mx=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c*4.-n-s-e-w)*scharf,mn,mx);}}
       c+=texture2D(b,vUv).rgb*bk;c=mix(c,nebelF,nebel);c*=1.-dot(q,q)*.62;c+=blitzF*blitz*(.12+2.6*exp(-dot(q,q)*9.));c=aces(c*1.02);c=pow(c,vec3(1./2.2));c*=1.-dunkel;
       float z1=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+zeit)*43758.5),z2=fract(sin(dot(gl_FragCoord.xy,vec2(39.3468,11.135))+zeit*1.37)*24634.63);c+=(z1+z2-1.)/255.*(1.1+1.6*smoothstep(.02,.35,dot(c,vec3(.3,.5,.2))));gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, blitz: { value: 0 }, blitzF: { value: new T.Color(.72, .86, 1.1) }, saum: { value: 0 }, nebel: { value: 0 }, nebelF: { value: new T.Color(.62, .50, .46) }, zeit: { value: 0 }, bk: { value: .5 }, dunkel: { value: 1 }, scharf: { value: .22 }, px: { value: new T.Vector2() } });
    this.flaeche = new T.Mesh(new T.PlaneGeometry(2, 2), this.ende); this.flaeche.frustumCulled = false; this.s = new T.Scene().add(this.flaeche); this.k = new T.Camera(); this.u = this.ende.uniforms;
  }
  groesse(w, h) { this.haupt.setSize(w, h); let a = w >> 1, b = h >> 1; for (const s of this.stufen) { s.setSize(Math.max(2, a), Math.max(2, b)); a >>= 1; b >>= 1; } }
  _p(m, ziel) { this.flaeche.material = m; this.r.setRenderTarget(ziel); this.r.render(this.s, this.k); }
  zeichne(szenen) {
    const r = this.r; r.setRenderTarget(this.haupt); r.autoClear = false; r.setClearColor(0x000000, 1); r.clear();
    for (const [s, k] of szenen) { if (s !== szenen[0][0]) r.clearDepth(); r.render(s, k); }
    if (this.leuchten) {
      let q = this.haupt; this.stufen.forEach((s, i) => { const u = this.runter.uniforms; u.t.value = q.texture; u.px.value.set(1 / q.width, 1 / q.height); u.erst.value = i ? 0 : 1; this._p(this.runter, s); q = s; });
      for (let i = this.stufen.length - 1; i > 0; i--) { const s = this.stufen[i], u = this.rauf.uniforms; u.t.value = s.texture; u.px.value.set(1 / s.width, 1 / s.height); u.k.value = .85; this._p(this.rauf, this.stufen[i - 1]); }
    }
    this.u.t.value = this.haupt.texture; this.u.px.value.set(1 / this.haupt.width, 1 / this.haupt.height); this.u.b.value = this.stufen[0].texture; this.u.bk.value = this.leuchten ? .24 : 0; this._p(this.ende, null);
  }
}

// Sternenstaub: kleine Teilchen, die bei Tempo zu Strichen werden
export function baueStaub(szene) {
  const n = 420, p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set(a, i * 6); p.set(a, i * 6 + 3); e[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1));
  const m = new T.ShaderMaterial({ uniforms: { c: { value: V() }, v: { value: V() }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float e;uniform vec3 c,v;uniform float k;varying float a;void main(){float S=26.;vec3 q=mod(position*S-c,S)-S*.5;float d=length(q);a=smoothstep(13.,5.,d)*smoothstep(.5,2.,d)*(1.-e*.9)*k*.38;q-=v*e;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q,1.);}`,
    fragmentShader: `varying float a;void main(){gl_FragColor=vec4(vec3(.75,.88,1.)*a,1.);}` });
  const l = new T.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 3; szene.add(l); return { l, u: m.uniforms };
}

// Wolkenfetzen in der Lufthülle: dünne Schleier, die flach unter dem Schiff liegen und vorbeiziehen. Sie zeigen, wie schnell und wie tief es fliegt.
// Jeder Schleier liegt waagerecht zwischen Boden und Schiff, nie darüber, und wird durchsichtig, bevor er der Kamera nahe kommt: So hängt nie ein Ballen
// vor dem Sternenhimmel. Zum Horizont hin schieben sich die Schleier zu einem feinen Dunstband zusammen. Das Feld wiederholt sich endlos um das Schiff.
export function baueWolken(szene) {
  const n = 220, g = new T.InstancedBufferGeometry(), e = new T.PlaneGeometry(1, 1); g.index = e.index; g.setAttribute('position', e.attributes.position); g.setAttribute('uv', e.attributes.uv); g.instanceCount = n;
  const o = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) o[i] = Math.random(); g.setAttribute('o', new T.InstancedBufferAttribute(o, 4));
  const u = { map: { value: GLANZ.rauch }, c: { value: V() }, B: { value: 40 }, k: { value: 0 }, f: { value: new T.Color() }, oben: { value: V(0, 1, 0) }, hoehe: { value: 0 }, H: { value: 1 } }, m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    // q: Platz im Feld um das Schiff; die Höhe kommt nicht aus dem Feld, sondern liegt für jeden Schleier fest zwischen Boden und Schiff. Die Schleier sind lang gezogen
    // und liegen alle ungefähr in Windrichtung (entlang der Breitenkreise). Was von der Kamera aus über dem Rand des Planeten stünde, wird ausgeblendet.
    vertexShader: `attribute vec4 o;uniform vec3 c,oben;uniform float B,k,hoehe,H;varying vec2 u,p0;varying float a;void main(){vec3 q=mod(o.xyz*B-c,B)-B*.5;float d=length(q),s=H*.34*(.45+.55*o.w),lo=H*.12,hi=min(H,hoehe)-s*.9,hp=mix(lo,hi,fract(o.w*7.31+o.x*3.7));
      q+=oben*(hp-hoehe-dot(q,oben));vec3 t1=normalize(cross(oben,abs(oben.y)<.99?vec3(0.,1.,0.):vec3(1.,0.,0.))),t2=cross(oben,t1);float w=(fract(o.w*37.)-.5)*.5;vec2 p=mat2(cos(w),sin(w),-sin(w),cos(w))*(position.xy*vec2(7.,1.5)*s);
      vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);vec3 ob=mat3(viewMatrix)*oben;float hk=hoehe-dot(v.xyz,ob);v.xyz+=mat3(viewMatrix)*q;float dk=length(v.xyz),tief=-dot(v.xyz,ob)/dk,rand=sqrt(max(hk,0.)*.024/H);v.xyz+=mat3(viewMatrix)*(t1*p.x+t2*p.y);
      a=k*smoothstep(B*.5,B*.36,d)*smoothstep(0.,H*.15,hi-lo)*smoothstep(s*2.5,s*5.,dk)*smoothstep(rand*1.05,rand*1.6,tief)*(.4+.6*fract(o.w*13.7));p0=position.xy*2.;u=(uv+floor(vec2(mod(o.w*40.,2.),mod(o.w*20.,2.))))*.5;gl_Position=a>.004?projectionMatrix*v:vec4(2.,2.,2.,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform vec3 f;varying vec2 u,p0;varying float a;void main(){vec4 t=texture2D(map,u);float e=1.-dot(p0,p0),w=t.a*a*.24*e*e;gl_FragColor=vec4(f*(.35+t.rgb*.75)*w,w);}` });
  const l = new T.Mesh(g, m); l.frustumCulled = false; l.renderOrder = 5; l.visible = false; szene.add(l); const a = V(), f = new T.Color(), H = { mars: [.62, .36, .22], venus: [1, .82, .52], jupiter: [1, .80, .60], saturn: [1, .86, .62], uranus: [.72, .92, .95], neptun: [.55, .72, 1], pluto: [.5, .6, .8], titan: [1, .66, .32] };
  return { l, schritt(dt, o, k, h, pos, tempo) { const B = o ? Math.min(650, Math.max(40, o.r * .17)) : 40; l.visible = k > .02 && o.id !== 'pluto'; if (!l.visible) return; l.position.copy(pos); a.copy(pos).sub(o.pos); u.oben.value.copy(a).normalize(); const tag = Math.max(0, Math.min(1, -u.oben.value.dot(f0.copy(o.pos).normalize()) * 2.2 + .35)); a.set(((a.x % B) + B) % B, ((a.y % B) + B) % B, ((a.z % B) + B) % B); u.c.value.copy(a); u.B.value = B; u.hoehe.value = h; u.H.value = o.r * .012; u.k.value = k * (o.id === 'mars' ? .5 : 1); f.setRGB(...(H[o.id] || [1, 1.02, 1.06])).multiplyScalar(.05 + 1.15 * tag); u.f.value.copy(f); } };
}
const f0 = new T.Vector3();

// Raumsprung: Die Sterne ziehen sich zu langen Strahlen, ein Blitz, dann rast das Schiff durch einen leuchtend blauen Wirbel und fällt hart zurück ins All.
export function baueSprung(szene) {
  const g = new T.Group(); szene.add(g); const n = 2200, p = new Float32Array(n * 9), e = new Float32Array(n * 3), f = new Float32Array(n * 9), F = [[1, .97, .94], [.70, .84, 1.15], [.55, .74, 1.2], [.95, .96, 1.1]];
  // Jeder Stern besteht aus Kern, hellem Kopf und auslaufendem Schweif: e = 0 bleibt beim Stern, e = 1 schießt am Schiff vorbei
  for (let i = 0; i < n; i++) { const a = zufall(6.283), r = 1.6 + Math.pow(Math.random(), .75) * 60, z = Math.random(), h = .22 + Math.pow(Math.random(), 3) * 2.4, c = F[i % 4]; for (const k of [0, 1, 2]) { p.set([Math.cos(a) * r, Math.sin(a) * r, z], i * 9 + k * 3); f.set(c.map(q => q * h), i * 9 + k * 3); e[i * 3 + k] = k * .5; } }
  const ix = []; for (let i = 0; i < n; i++) ix.push(i * 3, i * 3 + 1, i * 3 + 1, i * 3 + 2);
  const geo = new T.BufferGeometry(); geo.setIndex(ix); geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('e', new T.BufferAttribute(e, 1)); geo.setAttribute('f', new T.BufferAttribute(f, 3)); const su = { lauf: { value: 0 }, lang: { value: 0 }, k: { value: 0 } };
  const linien = new T.LineSegments(geo, new T.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float e;attribute vec3 f;uniform float lauf,lang,k;varying vec3 vF;void main(){float z=fract(position.z+lauf)*300.-310.,q=z+e*max(lang,.35);float s=smoothstep(.0,30.,lang);vF=f*k*mix(1.,mix(.85,.10,e),s)*smoothstep(-310.,-250.,z)*(1.-smoothstep(-60.,-6.,z)*(1.-s));gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,min(q,-.4),1.);}`, fragmentShader: `varying vec3 vF;void main(){gl_FragColor=vec4(vF,1.);}` })); linien.frustumCulled = false; linien.renderOrder = 4; g.add(linien);
  // Tunnel: treibende Lichtwolken in Blau und Weiß, in sich verdreht, dazu feine Fäden, die nach vorn zusammenlaufen
  const tu = { zeit: { value: 0 }, k: { value: 0 }, dreh: { value: 0 }, glut: { value: 0 } }, biege = `vec3 b(vec3 q){float w=smoothstep(0.,-300.,q.z);q.x+=sin(q.z*.010+zeit*.7)*9.*w;q.y+=cos(q.z*.009+zeit*.55)*6.*w;return q;}`, tg = new T.CylinderGeometry(15, 15, 340, 80, 60, true); tg.rotateX(Math.PI / 2); tg.translate(0, 0, -140);
  const tunnel = new T.Mesh(tg, new T.ShaderMaterial({ uniforms: tu, side: T.BackSide, transparent: true, depthWrite: false, vertexShader: `varying vec3 vP;uniform float zeit;${biege}void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(b(position),1.);}`,
    fragmentShader: `precision highp float;varying vec3 vP;uniform float zeit,k,dreh,glut;${RAUSCHEN}
    float f2(vec3 p){return n3(p)*.62+n3(p*2.13+7.1)*.38;}
    void main(){float a=atan(vP.y,vP.x),t=-vP.z,z=log(1.+max(0.,t)*.06)*3.1,v=smoothstep(4.,190.,t);
     float d1=a+z*.42+dreh,d2=a+z*.30+dreh*.7;vec2 r1=vec2(cos(d1),sin(d1)),r2=vec2(cos(d2),sin(d2));
     float w=n3(vec3(r1*1.5,z*.7-zeit*1.7));
     float wolke=f2(vec3(r1*2.7+w*1.1,z*1.05-zeit*3.1+w*1.3)),fetz=f2(vec3(r2*6.5+w*.8,z*1.6-zeit*4.6)),faden=n3(vec3(r2*34.,z*.55-zeit*5.2));
     float hell=smoothstep(.40,.86,wolke),weiss=smoothstep(.56,.90,wolke*.62+fetz*.50);
     vec3 c=mix(vec3(.004,.016,.075),vec3(.030,.135,.56),smoothstep(.22,.72,wolke));c=mix(c,vec3(.17,.40,1.02),hell*.70);c=mix(c,vec3(.72,.90,1.30),weiss*.62);
     c+=vec3(.36,.58,1.1)*pow(faden,5.)*(.25+fetz*.8);c*=mix(.50,1.15,v);c+=vec3(.50,.72,1.30)*pow(v,2.8)*.70;c=mix(c,vec3(c.b*1.25,c.g*.62,c.r*.45+c.b*.06),glut);gl_FragColor=vec4(c,k);}` })); tunnel.frustumCulled = false; tunnel.renderOrder = 3; g.add(tunnel);
  const tor = new T.Mesh(new T.CircleGeometry(46, 48), new T.ShaderMaterial({ uniforms: tu, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `varying vec2 vQ;uniform float zeit;${biege}void main(){vQ=position.xy/46.;vec3 m=b(vec3(0.,0.,-304.));gl_Position=projectionMatrix*modelViewMatrix*vec4(m+vec3(position.xy,0.),1.);}`,
    fragmentShader: `precision highp float;varying vec2 vQ;uniform float zeit,k,dreh,glut;${RAUSCHEN}void main(){float r=length(vQ)*3.07,a=atan(vQ.y,vQ.x)+dreh+r*1.3;float n=n3(vec3(cos(a)*2.4,sin(a)*2.4,r*2.-zeit*2.2));vec3 c=vec3(.95,1.12,1.45)*exp(-r*1.9)*(.75+n*.5)+vec3(.36,.62,1.3)*exp(-r*.95)*(.55+n*.7);c=mix(c,vec3(c.b*1.2,c.g*.7,c.r*.5),glut);gl_FragColor=vec4(c*k,k*smoothstep(3.,1.0,r));}` })); tor.frustumCulled = false; tor.renderOrder = 3.5; g.add(tor);
  g.visible = false; return { g, su, tu, linien, tunnel };
}

// Rauch und Feuer beim Start
export function baueFunken(szene, n = 1100) {
  const p = new Float32Array(n * 3).fill(1e6), f = new Float32Array(n * 4), s = new Float32Array(n * 3), teil = Array.from({ length: n }, () => ({ l: 0 })); let zeiger = 0; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('f', new T.BufferAttribute(f, 4)); g.setAttribute('s', new T.BufferAttribute(s, 3));
  const m = new T.ShaderMaterial({ uniforms: { h: { value: 800 }, map: { value: GLANZ.rauch } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 f;attribute vec3 s;varying vec4 vF;varying vec3 vS;uniform float h;void main(){vF=f;vS=vec3(cos(s.y),sin(s.y),s.z);vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(500.,s.x*h/max(.1,-q.z));}`, fragmentShader: `uniform sampler2D map;varying vec4 vF;varying vec3 vS;void main(){vec2 q=gl_PointCoord-.5;q=vec2(q.x*vS.x-q.y*vS.y,q.x*vS.y+q.y*vS.x);if(dot(q,q)>.25)discard;q=q*.98+.5;float i=floor(vS.z+.5);vec4 t=texture2D(map,(q+vec2(mod(i,2.),floor(i/2.)))*.5);gl_FragColor=vec4(vF.rgb*t.rgb*t.a,t.a*vF.a);}` }); const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; szene.add(o);
  return { u: m.uniforms, weg() { g.dispose(); m.dispose(); }, neu(pos, v, farbe, gr, leben, a = 1, wachs = 0, brems = .5) { const i = zeiger = (zeiger + 1) % n, q = teil[i]; Object.assign(q, { p: pos.clone(), v: v.clone(), f: farbe, g: gr, l: leben, m: leben, a, w: wachs, b: brems, d: zufall(6.28), e: zufall(.5, -.5), i: i % 4 }); }, leeren() { for (const q of teil) q.l = 0; },
    schritt(dt) { for (let i = 0; i < n; i++) { const q = teil[i]; if (q.l <= 0) { if (p[i * 3] !== 1e6) { p[i * 3] = 1e6; s[i * 3] = 0; } continue; } q.l -= dt; q.v.multiplyScalar(Math.exp(-dt * q.b)); q.p.addScaledVector(q.v, dt); q.g += q.w * dt; q.d += q.e * dt; const k = Math.max(0, q.l / q.m), h = Math.min(1, (1 - k) * 12) * Math.pow(k, .8); p[i * 3] = q.p.x; p[i * 3 + 1] = q.p.y; p[i * 3 + 2] = q.p.z; s[i * 3] = q.g; s[i * 3 + 1] = q.d; s[i * 3 + 2] = q.i; f[i * 4] = q.f[0] * h; f[i * 4 + 1] = q.f[1] * h; f[i * 4 + 2] = q.f[2] * h; f[i * 4 + 3] = q.a * h; } for (const a of ['position', 'f', 's']) g.attributes[a].needsUpdate = true; } };
}

// Glühende Luft beim Wiedereintritt: eine Stoßwelle vor dem Schiff mit langem Schweif. -Z zeigt in Flugrichtung.
export function bauePlasma(szene, S) {
  const p = [[0, -3.7], [.8, -3.55], [1.6, -3.0], [2.25, -1.8], [2.6, 0], [2.7, 3], [2.4, 8], [1.6, 17]].map(q => new T.Vector2(...q)), geo = new T.LatheGeometry(new T.SplineCurve(p).getPoints(60), 72); geo.rotateX(Math.PI / 2);
  const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: { k: { value: 0 }, zeit: { value: 0 }, sanft: { value: 0 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'varying vec3 p,n,e;void main(){p=position;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',
    fragmentShader: `precision highp float;varying vec3 p,n,e;uniform float k,zeit,sanft;${RAUSCHEN}void main(){float l=p.z+4.,w=atan(p.y,p.x),r=pow(1.-abs(dot(normalize(n),normalize(e))),1.5);float s=fbm(vec3(cos(w)*3.2,sin(w)*3.2,l*.35-zeit*7.)),f=fbm(vec3(cos(w)*9.,sin(w)*9.,l*.6-zeit*13.));float a=(r*1.1+.20*exp(-l*.5)+.10)*(.10+smoothstep(.25,.75,s)*1.5)*(.35+f*1.3)*(exp(-l*.13)*1.5)*smoothstep(20.,8.,l);vec3 c=mix(vec3(1.5,.24,.10),vec3(2.4,1.15,.45),clamp(exp(-l*.32)*1.3+s*.35,0.,1.));c=mix(c,vec3(1.3,.35,.75),smoothstep(6.,14.,l)*.5);a*=k*mix(1.,exp(-l*.22)*(1.-smoothstep(.45,1.,r)),sanft);gl_FragColor=vec4(c*a*1.5,clamp(a*.75,0.,.8));}` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 8; m.scale.setScalar(S); szene.add(m); return m;
}

// Linsenlichter, wenn die Sonne im Bild ist
export function baueLinse(szene) {
  const stern = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.translate(n / 2, n / 2); for (let i = 0; i < 14; i++) { x.rotate(6.28319 / 14); const l = i % 2 ? 122 : 74, q = x.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(0, -2.2); x.lineTo(l, 0); x.lineTo(0, 2.2); x.fill(); } return new T.CanvasTexture(c); })();
  const teile = [[1, 1.15, [1, .9, .76], .42, GLANZ.t], [1, .8, [1, .93, .82], .5, stern], [.45, .07, [.5, .8, 1], .10, GLANZ.t], [-.3, .12, [1, .75, .5], .06, GLANZ.t], [-.8, .2, [.5, .75, 1], .05, GLANZ.t]].map(([t, g, f, k, map]) => { const s = new T.Sprite(new T.SpriteMaterial({ map, color: new T.Color(...f), transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false })); s.renderOrder = 20; szene.add(s); return { s, t, g, k }; }); let an = 0; const a = V(), b = V();
  return { schritt(dt, kam, frei) { a.set(0, 0, 0).project(kam); const da = frei && a.z < 1 && Math.abs(a.x) < 1.1 && Math.abs(a.y) < 1.1, w = Math.max(.28, Math.min(1, 2600 / kam.position.length())); an += ((da ? 1 : 0) - an) * Math.min(1, dt * 8); for (const q of teile) { q.s.visible = an > .01; if (!q.s.visible) continue; b.set(a.x * q.t, a.y * q.t, .5).unproject(kam).sub(kam.position).normalize().multiplyScalar(10); q.s.position.copy(kam.position).add(b); q.s.scale.setScalar(q.g * 10 * w); q.s.material.opacity = q.k * an; } } };
}
