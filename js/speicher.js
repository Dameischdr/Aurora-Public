// Fortschritt dauerhaft sichern: sofort im Browser und, wenn das Spiel in Claude läuft, zusätzlich privat am Konto (nur für diese Person lesbar).
// Beide Stände werden zusammengeführt, damit nichts verloren geht. Wer den Fortschritt löscht, erhöht "epoche", dann gilt nur noch der neue Stand.
const NAME = 'aurora-1', einig = (a = [], b = []) => [...new Set([...a, ...b])], hoechst = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k] || 0); return o; };
export const lies = () => { try { return JSON.parse(localStorage.getItem(NAME)) || {}; } catch { return {}; } };
const geordnet = x => Array.isArray(x) ? x.map(geordnet).sort() : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, geordnet(x[k])])) : x, inhalt = s => { const { zeit, ...r } = s; return JSON.stringify(geordnet(r)); };
export function vereine(a, b) { // a = hier, b = vom Konto
  if (!b?.st) return a; if (!a?.st) return b; const ea = a.epoche || 0, eb = b.epoche || 0; if (ea !== eb) return ea > eb ? a : b;
  const [n, v] = (a.zeit || 0) >= (b.zeit || 0) ? [a, b] : [b, a], p = n.st, q = v.st, ra = p.runde || 0, rb = q.runde || 0; // runde: Missionen wurden zurückgesetzt
  return { ...v, ...n, zeit: n.zeit, besucht: einig(a.besucht, b.besucht), st: { ...q, ...p, runde: Math.max(ra, rb), sterne: ra === rb ? hoechst(p.sterne, q.sterne) : { ...(ra > rb ? p : q).sterne }, best: hoechst(p.best, q.best), ausbau: hoechst(p.ausbau, q.ausbau), hilfe: Math.max(p.hilfe || 0, q.hilfe || 0), proben: einig(p.proben, q.proben), funde: einig(p.funde, q.funde), fremde: einig(p.fremde, q.fremde), kapitel: ra === rb ? einig(p.kapitel, q.kapitel) : [...((ra > rb ? p : q).kapitel || [])], rover: { ...q.rover, ...p.rover }, eier: { ...q.eier, ...p.eier }, rekord: (p.rekord?.punkte || 0) >= (q.rekord?.punkte || 0) ? p.rekord ?? null : q.rekord } };
}
// stand() liefert den jetzigen Fortschritt, nimm(s) übernimmt einen zusammengeführten
export function baueSpeicher(stand, nimm) {
  let doc = null, bekannt = null, zeit = lies().zeit || 0, laeuft = false, uhr = 0, pause = 1000, lage = 'sucht', melder = () => {}; const setze = l => { if (l !== lage) { lage = l; melder(); } };
  const jetzt = () => ({ ...stand(), zeit }), lokal = () => { try { localStorage.setItem(NAME, JSON.stringify(jetzt())); } catch { } };
  const sende = async () => { clearTimeout(uhr); uhr = 0; if (!doc || bekannt === null || laeuft) return; const s = JSON.parse(JSON.stringify(jetzt())), i = inhalt(s); if (i === bekannt) { setze('konto'); return; }
    laeuft = true; let gut = false; try { await doc.set(s); bekannt = i; gut = true; pause = 1000; setze('konto'); } catch { setze('fehler'); pause = Math.min(60000, pause * 2); } laeuft = false; if (!gut || inhalt(jetzt()) !== bekannt) uhr ||= setTimeout(sende, pause); };
  addEventListener('visibilitychange', () => { if (document.hidden) sende(); }); addEventListener('pagehide', sende);
  (async () => {
    try { const c = window.claude; if (!c?.use) return setze('geraet'); const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && user && await user.id(); if (!id) return setze('geraet'); doc = db.doc(`data/users/${id}/stand`);
      doc.onSnapshot(s => { if (s.metadata?.fromCache) return; const fern = s.exists ? JSON.parse(JSON.stringify(s.data())) : null; bekannt = fern ? inhalt(fern) : ''; if (laeuft) return; const v = vereine(jetzt(), fern); if (inhalt(v) !== inhalt(jetzt())) { zeit = v.zeit || zeit; nimm(v); lokal(); } sende(); }, () => setze('fehler'));
    } catch { setze('fehler'); } })();
  return { merke() { zeit = Date.now(); lokal(); if (doc) uhr ||= setTimeout(sende, 900); }, get lage() { return lage; }, set melder(f) { melder = f; } };
}
