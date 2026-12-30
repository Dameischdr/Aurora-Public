// Offline-Speicher der Web-App (Aurora vom Home-Bildschirm). Wird von js/app.js angemeldet, nicht in Claude und nicht in der iPad-App.
// app/dateien.json nennt jede Datei des Spiels mit Prüfsumme und Größe (erzeugt von werkzeug/app/offline.py beim Bereitstellen).
// Eine Fassung wird erst benutzt, wenn sie vollständig gespeichert ist. Bis dahin kommt alles wie gewohnt aus dem Netz.
const LISTE = 'app/dateien.json', STAND = 'aurora-stand', basis = new URL('./', self.location).href;
let aktiv; // { v, bytes, dateien: { pfad: [pruefsumme, bytes] } } der gespeicherten Fassung, null = keine

const liesAktiv = async () => {
  if (aktiv === undefined) { try { const r = await (await caches.open(STAND)).match(basis + 'aktiv'); aktiv = r ? await r.json() : null; } catch { aktiv = null; } }
  return aktiv;
};
const melde = async m => { for (const k of await self.clients.matchAll({ includeUncontrolled: true })) k.postMessage(m); };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(basis)) return;
  let pfad; try { pfad = decodeURIComponent(q.url.slice(basis.length).split(/[?#]/)[0]) || 'index.html'; } catch { return; }
  if (pfad === LISTE || pfad === 'sw.js') return; // immer frisch aus dem Netz
  e.respondWith((async () => {
    const a = await liesAktiv();
    if (a && a.dateien[pfad]) { const r = await (await caches.open('aurora-' + a.v)).match(basis + pfad); if (r) return r; }
    return fetch(q);
  })());
});

let laeuft = null;
self.addEventListener('message', e => { if (e.data === 'laden') e.waitUntil(laeuft ||= hole().catch(f => melde({ art: 'fehler', text: String(f?.message || f) })).finally(() => { laeuft = null; })); });

async function hole() {
  const a = await liesAktiv();
  let neu;
  try { const r = await fetch(basis + LISTE, { cache: 'no-store' }); if (!r.ok) throw 0; neu = await r.json(); if (!neu?.v || !neu.dateien) throw 0; }
  catch { return melde(a ? { art: 'fertig', v: a.v } : { art: 'ohne' }); } // kein Netz oder keine Liste: weiter mit dem, was da ist
  if (a && a.v === neu.v) return melde({ art: 'fertig', v: a.v });
  const ziel = await caches.open('aurora-' + neu.v), alt = a ? await caches.open('aurora-' + a.v) : null;
  const da = new Set((await ziel.keys()).map(k => k.url)), namen = Object.keys(neu.dateien), gesamt = neu.bytes || 1;
  let i = 0, fertig = 0, zuletzt = 0;
  const einer = async () => {
    while (i < namen.length) {
      const n = namen[i++], [summe, bytes] = neu.dateien[n], url = basis + n;
      if (!da.has(url)) {
        const schon = alt && a.dateien[n]?.[0] === summe ? await alt.match(url) : null; // unverändert: aus der alten Fassung übernehmen
        if (schon) await ziel.put(url, schon);
        else { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(n + ' ' + r.status); await ziel.put(url, r); }
      }
      fertig += bytes; const t = Date.now(); if (t - zuletzt > 500) { zuletzt = t; melde({ art: 'laedt', teil: Math.min(1, fertig / gesamt) }); }
    }
  };
  await Promise.all([einer(), einer(), einer(), einer()]);
  await (await caches.open(STAND)).put(basis + 'aktiv', new Response(JSON.stringify(neu), { headers: { 'Content-Type': 'application/json' } }));
  aktiv = neu;
  for (const k of await caches.keys()) if (k.startsWith('aurora-') && k !== STAND && k !== 'aurora-' + neu.v) await caches.delete(k);
  return melde({ art: 'fertig', v: neu.v, neu: !!a });
}
