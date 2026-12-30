// Offline-Speicher der Web-App (Aurora vom Home-Bildschirm). Wird von js/app.js angemeldet, nicht in Claude und nicht in der iPad-App.
// app/fassung.json nennt jede Datei des Spiels mit Prüfsumme und Größe (erzeugt von werkzeug/app/offline.py beim Bereitstellen).
// app/dateien.json ist die kurze Liste für den Offline-Speicher der ersten Bauart: Er kopiert alles Genannte und schafft auf dem iPad nur wenig. Mit ihr holt er sich das neue Programm, danach übernimmt dieser hier.
// Eine Fassung wird erst benutzt, wenn sie vollständig da ist. Unverändertes bleibt liegen, wo es ist (wo: Pfad → Speicher): Früher wurde bei jeder neuen Fassung alles kopiert, das brach auf dem iPad ab.
const LISTE = 'app/fassung.json', STAND = 'aurora-stand', basis = new URL('./', self.location).href;
let aktiv; // { v, bytes, dateien: { pfad: [pruefsumme, bytes] }, wo: { pfad: speicher } } der gespeicherten Fassung, null = keine

const liesAktiv = async () => {
  if (aktiv === undefined) { try { const r = await (await caches.open(STAND)).match(basis + 'aktiv'); aktiv = r ? await r.json() : null; } catch { aktiv = null; } }
  return aktiv;
};
const ort = (a, n) => a.wo?.[n] || 'aurora-' + a.v;
const melde = async m => { for (const k of await self.clients.matchAll({ includeUncontrolled: true })) k.postMessage(m); };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const schreibe = async a => { await (await caches.open(STAND)).put(basis + 'aktiv', new Response(JSON.stringify(a), { headers: { 'Content-Type': 'application/json' } })); aktiv = a; };

self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(basis)) return;
  let pfad; try { pfad = decodeURIComponent(q.url.slice(basis.length).split(/[?#]/)[0]) || 'index.html'; } catch { return; }
  if (pfad === LISTE || pfad === 'app/dateien.json' || pfad === 'sw.js') return; // immer frisch aus dem Netz
  e.respondWith((async () => {
    const a = await liesAktiv();
    if (a && a.dateien[pfad]) { const r = await (await caches.open(ort(a, pfad))).match(basis + pfad); if (r) { const h = new Headers(r.headers); h.set('Cache-Control', 'no-cache'); return new Response(r.body, { status: 200, headers: h }); } } // sonst nähme der Browser nach einem Neustart noch zehn Minuten lang seine alte Kopie
    return fetch(q);
  })());
});

// Die Seite bittet mit { art: 'laden' } um die neueste Fassung und fragt nach, bis sie da ist: Das iPad beendet lange Arbeit im Hintergrund, dann geht es beim nächsten Mal weiter.
// Seiten der ersten Bauart schicken nur das Wort laden.
let laeuft = null;
self.addEventListener('message', e => {
  if (e.data !== 'laden' && e.data?.art !== 'laden') return; const nurKlein = !!e.data.nurKlein;
  e.waitUntil((async () => melde(await (laeuft ||= hole(nurKlein).catch(f => ({ art: 'fehler', text: String(f?.message || f) })).finally(() => { laeuft = null; }))))());
});

async function hole(nurKlein) {
  const a = await liesAktiv();
  let neu;
  try { const r = await fetch(basis + LISTE, { cache: 'no-store' }); if (!r.ok) throw 0; neu = await r.json(); if (!neu?.v || !neu.dateien) throw 0; }
  catch { return a ? { art: 'fertig', v: a.v } : { art: 'ohne' }; } // kein Netz oder keine Liste: weiter mit dem, was da ist
  if (a && a.v === neu.v) return { art: 'fertig', v: a.v };
  const geaendert = !!a && Object.keys(a.dateien).some(n => a.dateien[n][0] !== neu.dateien[n]?.[0]); // sonst wird nur ergänzt, was noch fehlte
  const schluessel = new Map(), hat = async (name, url) => { if (!schluessel.has(name)) schluessel.set(name, new Set((await (await caches.open(name)).keys()).map(k => k.url))); return schluessel.get(name).has(url); };
  const hier = 'aurora-' + neu.v, wo = {}, offen = []; let bytes = 0;
  for (const [n, [summe, b]] of Object.entries(neu.dateien)) {
    const url = basis + n; if (a?.dateien[n]?.[0] === summe && await hat(ort(a, n), url)) { wo[n] = ort(a, n); continue; }
    wo[n] = hier; if (!await hat(hier, url)) { offen.push(n); bytes += b; }
  }
  if (nurKlein && bytes > 25e6) return { art: 'gross' }; // so viel erst laden, wenn das Spiel selbst fertig geladen ist
  const ziel = await caches.open(hier), gesamt = neu.bytes || 1; let fertig = gesamt - bytes, i = 0, zuletzt = 0;
  const einer = async () => {
    while (i < offen.length) {
      const n = offen[i++], r = await fetch(basis + n, { cache: 'no-cache' }); if (!r.ok) throw new Error(n + ' ' + r.status);
      await ziel.put(basis + n, r); fertig += neu.dateien[n][1]; const t = Date.now(); if (t - zuletzt > 500) { zuletzt = t; melde({ art: 'laedt', teil: Math.min(1, fertig / gesamt), neu: geaendert }); }
    }
  };
  await Promise.all([einer(), einer(), einer(), einer()]);
  neu.wo = wo; await schreibe(neu); await raeume(neu).catch(() => { });
  return { art: 'fertig', v: neu.v, neu: geaendert };
}
// Was keine Datei der laufenden Fassung mehr braucht, fliegt raus
async function raeume(a) {
  const belegt = new Set(Object.values(a.wo));
  for (const k of await caches.keys()) { if (!k.startsWith('aurora-') || k === STAND) continue; if (!belegt.has(k)) { await caches.delete(k); continue; }
    const c = await caches.open(k); for (const q of await c.keys()) { const n = decodeURIComponent(q.url.slice(basis.length)); if (a.wo[n] !== k) await c.delete(q); } }
}
