// Dunst um Planeten und Monde: Wer zu nah heranfliegt, prallt nicht ab, sondern taucht ein wie in eine dichte Wolke.
// Zwei Bildschichten: Der Dunst liegt hinter dem Schiff über der Welt, ein dünner Schleier noch einmal davor. So bleibt das eigene Schiff zu sehen.
// Die Stärke richtet sich nach der Kamera: Kurz über dem Boden ist alles zu, darunter bleibt es zu. Die Steuerung dazu steht in spiel.js (gleite).
import * as T from '../lib/three-r187.js';

const weich = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Farben: heller Dunst oben im Licht, dunkler Grund in der Tiefe. Alles andere leitet sich aus der Farbe des Himmelskörpers ab.
const FARBEN = {
  erde: [[.84, .91, 1], [.10, .20, .36]], venus: [[1, .86, .58], [.42, .22, .07]], mars: [[.88, .58, .40], [.30, .13, .07]], jupiter: [[.96, .84, .66], [.36, .18, .09]], saturn: [[1, .90, .66], [.40, .27, .11]],
  titan: [[1, .70, .34], [.36, .17, .04]], uranus: [[.72, .93, .95], [.08, .28, .34]], neptun: [[.56, .73, 1], [.04, .10, .36]], pluto: [[.72, .76, .84], [.16, .18, .26]], mond: [[.64, .64, .66], [.13, .13, .15]],
  merkur: [[.64, .59, .54], [.15, .13, .11]], io: [[.92, .82, .44], [.30, .20, .05]], europa: [[.86, .90, .94], [.14, .20, .28]], liora: [[.80, .95, .95], [.06, .28, .34]], orun: [[.80, .72, 1], [.16, .09, .38]], karn: [[1, .52, .26], [.26, .05, .02]],
};
// Kachelbares Rauschen: Rot grobe Ballen, Grün feinere Schlieren
function rauschbild(N = 256) {
  const d = new Uint8Array(N * N * 4), f = new Float32Array(N * N * 2); let s = 1234567; const zf = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 2; k++) for (let p = k ? 8 : 4, a = .5; p <= (k ? 128 : 64); p *= 2, a *= .5) {
    const g = new Float32Array(p * p); for (let i = 0; i < p * p; i++) g[i] = zf(); const m = N / p;
    for (let y = 0; y < N; y++) { const v = y / m, j = Math.floor(v), q = v - j, w = q * q * (3 - 2 * q), j1 = (j + 1) % p; for (let x = 0; x < N; x++) { const u = x / m, i = Math.floor(u), r = u - i, e = r * r * (3 - 2 * r), i1 = (i + 1) % p; f[(y * N + x) * 2 + k] += a * ((g[j * p + i] * (1 - e) + g[j * p + i1] * e) * (1 - w) + (g[j1 * p + i] * (1 - e) + g[j1 * p + i1] * e) * w); } }
  }
  for (let i = 0; i < N * N; i++) { d[i * 4] = Math.min(255, Math.max(0, (f[i * 2] - .5) * 1.9 + .5) * 255); d[i * 4 + 1] = Math.min(255, Math.max(0, (f[i * 2 + 1] - .5) * 2.1 + .5) * 255); d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export function baueNebel() {
  const V = () => new T.Vector3(), u = {
    rau: { value: rauschbild() }, kx: { value: V() }, ky: { value: V() }, kz: { value: V() }, auf: { value: V().set(0, 1, 0) }, sonne: { value: V().set(1, 0, 0) }, e1: { value: V().set(1, 0, 0) }, e2: { value: V().set(0, 1, 0) }, vor: { value: V().set(0, 0, -1) },
    f1: { value: new T.Color(1, 1, 1) }, f2: { value: new T.Color(.2, .2, .2) }, k: { value: 0 }, tief: { value: 0 }, tag: { value: 1 }, zeit: { value: 0 }, lauf: { value: 0 }, teil: { value: 1 }, blitz: { value: 0 }, blitzR: { value: V().set(0, -1, 0) }, glut: { value: 0 }, hoch: { value: 0 },
  };
  const m = new T.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation,
    vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: /* glsl */`precision highp float;varying vec2 q;uniform sampler2D rau;uniform vec3 kx,ky,kz,auf,sonne,e1,e2,vor,f1,f2,blitzR;uniform float k,tief,tag,zeit,lauf,teil,blitz,glut,hoch;
      void main(){vec3 d=normalize(kz+kx*q.x+ky*q.y);float c=dot(d,auf),dv=max(abs(dot(d,vor)),.2);vec2 p=vec2(dot(d,e1),dot(d,e2));
        // Schwaden: drei Schichten quer zur Flugrichtung, die auf das Schiff zukommen und vorbeiziehen
        float n=0.,g=0.;for(int i=0;i<3;i++){float ph=fract(lauf+float(i)/3.),w=sin(ph*3.14159);w*=w;n+=texture2D(rau,p*(mix(3.4,.22,ph)/dv)*.2+float(i)*vec2(.37,.61)+zeit*vec2(.006,.003)).r*w;g+=w;}n/=g;
        float fein=texture2D(rau,p*1.3+vec2(lauf*.6,zeit*.02)).g;
        // Lagen: waagerechte Schichten rund um das Schiff. Sie wandern mit der Höhe, daran sieht man, wo oben ist und ob es hinauf oder hinunter geht.
        vec3 t1=normalize(cross(auf,vor+auf.yzx*.03));float az=atan(dot(d,t1),dot(d,cross(auf,t1)));float lage=texture2D(rau,vec2(az*.3183,c*1.7-hoch)).g;
        n=clamp(n+(fein-.5)*.42+(lage-.5)*.5*smoothstep(.8,.35,abs(c)),0.,1.);
        // Dichte: zum Planeten und zum Horizont hin dichter, nach oben dünner. Ganz unten ist alles zu.
        float a=k/max(1.-k,.0002),op=1.-exp(-a*mix(1.,2.8,smoothstep(.5,-.4,c))*(.25+1.6*n)*1.5);
        // Licht: von oben und von der Sonne, in der Tiefe wird es dunkel
        float hell=tag*exp(-tief*2.1),oben=.6+.4*c,s=max(dot(d,sonne),0.),l=hell*oben*(.5+1.05*n);
        vec3 f=mix(f2,f1,clamp(l*1.15,0.,1.))*(.03+l*1.05);
        f+=f1*vec3(1.,.93,.82)*(pow(s,5.)*.5+pow(s,48.)*1.9)*tag*exp(-tief*5.);          // die Sonne scheint durch den Dunst
        f+=vec3(.75,.85,1.25)*blitz*(.10+2.6*exp(-(1.-dot(d,blitzR))*9.))*(.35+n);            // Wetterleuchten in der Tiefe der Gasriesen
        f+=vec3(1.,.34,.08)*glut*tief*(.25+.9*n*n)*smoothstep(.3,-.9,c);                       // Glut von unten (Schmiedewelt)
        float o=op*teil;gl_FragColor=vec4(f*o,o);}`,
  });
  const flaeche = () => { const f = new T.Mesh(new T.PlaneGeometry(2, 2), m); f.frustumCulled = false; return f; }, hinten = flaeche(), vorn = flaeche();
  // Beide Flächen teilen sich das Material. Vor dem Zeichnen stellt jede ihren Anteil ein.
  hinten.onBeforeRender = () => { u.teil.value = 1; m.uniformsNeedUpdate = true; }; vorn.onBeforeRender = () => { u.teil.value = N.schleier; m.uniformsNeedUpdate = true; };
  const a = V(), b = V(), c0 = new T.Color(); let kZeit = 0, blitzT = 3, drinT = 0;
  const N = {
    szene: new T.Scene().add(hinten), vorn: new T.Scene().add(vorn), kam: new T.Camera(), an: false, k: 0, tief: 0, tag: 1, drin: 0, schleier: 0, o: null, blitz: 0, f1: u.f1.value, f2: u.f2.value,
    // o: durchlässiger Himmelskörper in der Nähe oder null. kam: Weltkamera. pos: Schiff. v: Flugrichtung mal Tempo. sonne: Richtung zum Licht. frei: freier Flug (dann steigt der Dunst dem Schiff schon entgegen)
    schritt(dt, t, o, kam, pos, v, sonne, frei, melde) {
      let k = 0, tief = 0;
      if (o) {
        a.copy(kam.position).sub(o.pos); const l = a.length(), hr = Math.min(l, pos.distanceTo(o.pos)) / o.r - 1, g = o.dunst; a.divideScalar(l); // es zählt, wer tiefer ist: beim Eintauchen das Schiff, beim Auftauchen die Kamera dahinter
        // Höhe: ab der alten Mindesthöhe zieht es zu, knapp über dem Boden ist alles weiß. Wer steil und schnell kommt, dem steigt der Dunst rechtzeitig entgegen.
        k = weich(g, g * .12, hr); if (frei) { const sink = -v.dot(a), zeitBis = sink > .001 ? Math.max(0, hr - g * .12) * o.r / sink : 1e9; kZeit = Math.min(1, Math.max(kZeit - dt * 1.4, Math.min(kZeit + dt * 2.6, weich(1.5, .2, zeitBis) * weich(g * 9, g * 3, hr)))); k = Math.max(k, kZeit * .97); } else kZeit = 0;
        tief = weich(0, -.075, hr); u.hoch.value = hr * 30;
        if (k > .001) {
          u.auf.value.copy(a); u.sonne.value.copy(sonne).normalize(); u.tag.value = .04 + .96 * weich(-.22, .3, a.dot(u.sonne.value));
          const [h, d] = FARBEN[o.id] || [c0.set(o.farbe).toArray().map(x => .35 + x * .65), c0.set(o.farbe).toArray().map(x => x * .22)]; u.f1.value.setRGB(...h); u.f2.value.setRGB(...d); u.glut.value = o.glut ? 1 : 0;
          const tempo = v.length(); if (tempo > .01) b.copy(v).divideScalar(tempo); else b.set(0, 0, -1).applyQuaternion(kam.quaternion); u.vor.value.copy(b);
          u.e1.value.crossVectors(b, Math.abs(b.dot(a)) > .96 ? a.set(a.y, a.z, a.x) : a).normalize(); u.e2.value.crossVectors(b, u.e1.value);
          u.lauf.value = (u.lauf.value + dt * (.07 + Math.min(1.1, tempo / (o.r * .1)))) % 64; u.zeit.value = t % 600;
          // Blitze nur tief in Gasriesen
          if (o.gas && tief > .3) { blitzT -= dt; if (blitzT < 0) { blitzT = 1.2 + Math.random() * 4.2; N.blitz = .55 + Math.random() * .45; u.blitzR.value.set(Math.random() - .5, Math.random() * .6 - .55, Math.random() - .5).normalize().applyQuaternion(kam.quaternion); melde?.('blitz', N.blitz); } }
        }
        drinT = k > .98 ? drinT + dt : 0;
      } else { kZeit = 0; drinT = 0; }
      N.blitz *= Math.exp(-dt * 7); u.blitz.value = N.blitz * (.6 + .4 * Math.sin(t * 61)); N.o = o; N.k = k; N.tief = tief; N.drin = drinT; N.tag = u.tag.value; u.k.value = k; u.tief.value = tief; N.an = k > .001; N.schleier = .34 * k + .26 * tief;
    },
    // Kamera übernehmen: direkt vor dem Zeichnen, wenn ihre Lage und ihr Bildausschnitt feststehen (im Hochformat ist das Bild nach oben versetzt)
    richte(kam) { const e = kam.matrixWorld.elements, p = kam.projectionMatrix.elements; u.kx.value.set(e[0], e[1], e[2]); u.ky.value.set(e[4], e[5], e[6]); u.kz.value.set(-e[8], -e[9], -e[10]).addScaledVector(u.kx.value, p[8] / p[0]).addScaledVector(u.ky.value, p[9] / p[5]); u.kx.value.multiplyScalar(1 / p[0]); u.ky.value.multiplyScalar(1 / p[5]); },
  };
  return N;
}
