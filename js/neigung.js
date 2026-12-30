// Lenken durch Kippen des Geräts. Aus den Lagewinkeln wird die Richtung „oben“ berechnet und auf den Bildschirm gedreht, damit es im Hoch- und Querformat gleich funktioniert.
const G = Math.PI / 180, klemm = (v, a, b) => Math.min(b, Math.max(a, v)), warte = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
const kurve = (g, tot, voll) => { const b = klemm((Math.abs(g) - tot) / (voll - tot), 0, 1); return Math.sign(g) * b ** 1.35; };
export function baueNeigung({ wechsel }) { // wechsel(an, grund): Lenkung schaltet um
  const finger = matchMedia('(any-pointer:coarse)').matches || navigator.maxTouchPoints > 0, Lage = window.DeviceOrientationEvent, Bewegung = window.DeviceMotionEvent;
  let recht = null, stand = '', roh = null, neu = true, r0 = 0, p0 = 0, rs = 0, ps = 0, dreh = '', rahmen = null, uhr = 0, hoert = false, lageT = 0;
  const bereit = (async () => { try { recht = await window.claude?.use?.('permissions') || null; stand = recht ? await recht.state('motion') : ''; } catch { recht = null; } })();
  const winkel = () => screen.orientation?.angle ?? window.orientation ?? 0;
  const hoere = e => { if (e.beta === null || e.gamma === null) return; const b = e.beta * G, g = e.gamma * G; lageT = performance.now(); da([-Math.cos(b) * Math.sin(g), Math.sin(b), Math.cos(b) * Math.cos(g)]); };
  const da = v => { roh = v; if (!N.an && !N.finger) { N.an = true; neu = true; clearTimeout(uhr); wechsel(true); } };
  // Ersatz, falls die Lage ausbleibt: Der Beschleunigungsmesser zeigt ebenfalls, wo oben ist. iPhone und iPad zählen dabei umgekehrt wie alle anderen.
  const vz = Lage?.requestPermission || Bewegung?.requestPermission || /iP(ad|hone|od)/.test(navigator.userAgent) ? -1 : 1; let ruck = null;
  const bewegt = e => { const g = e.accelerationIncludingGravity; if (!g || g.x === null || lageT && performance.now() - lageT < 1500) return; ruck = ruck ? [ruck[0] + (g.x - ruck[0]) * .25, ruck[1] + (g.y - ruck[1]) * .25, ruck[2] + (g.z - ruck[2]) * .25] : [g.x, g.y, g.z]; const l = Math.hypot(...ruck); if (l > 3) da(ruck.map(x => vz * x / l)); };
  // Gelauscht wird, bis es jemand abschaltet. Früher hörte das nach 1,8 Sekunden auf; beim ersten Start lädt das Spiel aber so lange, dass kein Signal durchkam, und das Kippen blieb für immer aus.
  const horche = an => { if (an === hoert) return; hoert = an; for (const [n, f] of [['deviceorientation', hoere], ['devicemotion', bewegt]]) (an ? addEventListener : removeEventListener)(n, f); };
  // Erlaubnis nur einmal gleichzeitig erfragen. iPhone und iPad fragen nach, wenn der Aufruf direkt aus einer Berührung kommt; ist sie schon erteilt, antworten sie sofort und still.
  let gesagt = false, frage = null, antwort = '', versuch = -1e9; const erlaubnis = () => { if (frage) return frage; const F = Lage?.requestPermission ? Lage : Bewegung?.requestPermission ? Bewegung : null; if (!F) return Promise.resolve(antwort = 'granted'); let p; try { p = Promise.resolve(F.requestPermission()); } catch (e) { p = Promise.reject(e); } frage = p.then(a => { frage = null; return antwort = a; }, e => { frage = null; throw e; }); return frage; };
  const spaeter = f => { clearTimeout(uhr); uhr = setTimeout(() => { let n = 0; const w = () => { if (N.an || N.finger) return; ++n < 90 ? requestAnimationFrame(w) : f(); }; w(); }, 2500); }; // erst urteilen, wenn die Seite wieder flüssig läuft
  function messe(d) { const c = Math.cos(d * G), s = Math.sin(d * G), x = roh[0] * c - roh[1] * s, y = roh[0] * s + roh[1] * c; return [Math.asin(klemm(-x, -1, 1)) / G, Math.atan2(roh[2], y) / G, y]; }
  // Welche Gerätekante oben ist, sagt die Schwerkraft. iPads melden die Bildschirmdrehung im Querformat teils falsch, darum zählt die Meldung nur, wenn das Gerät fast flach liegt.
  function richte() {
    const flach = Math.hypot(roh[0], roh[1]) < .45, quer = innerWidth > innerHeight, w = (winkel() + 360) % 360; let wahl = [0, 90, 180, 270]; if (flach) { wahl = quer ? [90, 270] : [0, 180]; if (rahmen === null && Math.hypot(roh[0], roh[1]) < .12 && wahl.includes(w)) { rahmen = w; return; } }
    const best = wahl.reduce((a, b) => messe(b)[2] > messe(a)[2] ? b : a); if (rahmen === null || !flach && messe(best)[2] > messe(rahmen)[2] + .3) rahmen = best;
  }
  const N = {
    an: false, finger: false, x: 0, y: 0, touch: finger, bereit,
    get geht() { return finger && !!Lage && stand !== 'unavailable' && stand !== 'denied'; },
    // Muss direkt aus einem Fingertipp kommen: Safari fragt sonst nicht nach der Erlaubnis
    async bitte() {
      if (N.finger || N.an || !N.geht) return N.an;
      try {
        if (recht && stand !== 'granted') { await warte(recht.request(['motion']), 60000); stand = await recht.state('motion'); if (!N.geht) { wechsel(false, 'nein'); return false; } } // nach dem Erlauben lädt Claude die Seite neu
        if (await warte(erlaubnis(), 60000) === 'denied') { wechsel(false, 'nein'); return false; }
      } catch { if (recht) { wechsel(false, 'stumm'); return false; } } // ohne Auskunft über das Recht: trotzdem zuhören, dann fragt Claude selbst nach
      horche(true); spaeter(() => wechsel(false, 'stumm')); return true;
    },
    // Ohne Nachfrage zuhören, sobald das Spiel geladen ist: Wo die Erlaubnis schon da oder nicht nötig ist, geht das Kippen damit von selbst an
    lausche() { if (recht && stand !== 'granted' || N.finger || !N.geht) return; horche(true); erlaubnis().catch(() => { }); },
    // Bei jeder Berührung: fehlt das Kippen noch, still nachholen
    leise() { if (recht || N.finger || N.an || !N.geht || antwort === 'granted' || performance.now() - versuch < 2500) return; versuch = performance.now(); erlaubnis().then(a => { if (a === 'granted') horche(true); else if (!gesagt) { gesagt = true; wechsel(false, 'nein'); } }, () => { }); },
    mitFingern(ja) { N.finger = ja; if (ja && N.an) { N.an = false; N.x = N.y = 0; wechsel(false); } if (ja) horche(false); },
    mitte() { neu = true; },
    lies(dt, schwelle = 0, parkt = false) { // liefert die Lenkung von -1 bis 1; schwelle: so viel Ausschlag wird noch ignoriert; parkt: gelenkt wird gerade nicht
      if (!roh) return N; const w = winkel() + (innerWidth > innerHeight ? 'q' : 'h'); if (w !== dreh) { dreh = w; neu = true; }
      if (rahmen !== null && Math.hypot(roh[0], roh[1]) > .45 && messe(rahmen)[2] < -.1) neu = true; if (neu) richte(); const m = messe(rahmen); // während des Kippens bleibt der Rahmen fest
      const [r, p] = m; if (neu) { neu = false; r0 = klemm(r, -20, 20); p0 = p; rs = ps = 0; }
      const k = 1 - Math.exp(-dt * 14); rs += (r - r0 - rs) * k; let dp = p - p0; if (dp > 180) dp -= 360; if (dp < -180) dp += 360; ps += (dp - ps) * k;
      let x = kurve(rs, 3.5, 24), y = kurve(-ps, 5, 21); if (parkt) { const f = Math.min(1, dt * .45); r0 = klemm(r0 + (r - r0) * f, -20, 20); p0 += dp * f; } // Nur solange das Schiff parkt, folgt die Mitte der Haltung. Im Flug steht sie fest: Wer geneigt hält, lenkt
      N.x = Math.abs(x) < schwelle ? 0 : x; N.y = Math.abs(y) < schwelle ? 0 : y; N.zeigX = klemm(rs / 24, -1, 1); N.zeigY = klemm(ps / 21, -1, 1); return N;
    }
  };
  return N;
}
