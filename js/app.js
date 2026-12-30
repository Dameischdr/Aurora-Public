// Was das Spiel als App zusätzlich braucht: Der Bildschirm bleibt an, und als Web-App vom Home-Bildschirm speichert es sich für Flüge ohne Internet.
// In Claude ändert sich nichts. In der iPad-App (Ordner ios) liegen alle Dateien schon bereit, dort hält die App selbst den Bildschirm wach.
const wurzel = document.documentElement, eigen = !!window.AURORA_APP, alsApp = wurzel.classList.contains('app');

// Gelenkt wird durch Kippen, also ohne den Bildschirm zu berühren: Er soll dabei nicht ausgehen
if (!eigen && navigator.wakeLock) {
  let sperre = null, verboten = false;
  const wach = async () => {
    if (sperre || verboten || document.hidden) return;
    try { sperre = await navigator.wakeLock.request('screen'); sperre.addEventListener('release', () => { sperre = null; }); } catch (f) { if (f?.name === 'NotAllowedError' && !document.hidden) verboten = true; }
  };
  addEventListener('pointerdown', wach, { passive: true }); document.addEventListener('visibilitychange', wach);
}

// Offline-Speicher: nur für die Web-App vom Home-Bildschirm. sw.js lädt alle Dateien aus app/fassung.json und liefert sie danach ohne Netz aus.
// Neue Fassungen kommen von selbst: beim Öffnen und immer, wenn die App wieder nach vorn kommt. Auf dem Titelbild startet das Spiel dann gleich neu, im Flug erst bei der nächsten Pause.
// Zum Ausprobieren im Browser: localStorage.setItem('aurora-offline', '1')
let erzwungen = false; try { erzwungen = localStorage.getItem('aurora-offline') === '1'; } catch { }
const sicher = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
if (!eigen && (alsApp || erzwungen) && sicher && 'serviceWorker' in navigator && self === top) {
  const zeile = document.getElementById('offline'), los = document.getElementById('los'), titel = document.getElementById('titel'), sage = t => { if (zeile) { zeile.textContent = t; zeile.hidden = !t; } };
  const ladend = () => !!los?.disabled, aufTitel = () => !titel?.classList.contains('weg'); let reg = null, wartet = false, uhr = 0, neuDa = false, zuletzt = 0, letzte = 0;
  // höchstens zweimal in einer Minute neu starten, damit nie eine Schleife entsteht
  const neustart = () => { let n = []; try { n = JSON.parse(sessionStorage.getItem('aurora-neu') || '[]').filter(t => Date.now() - t < 60000); if (n.length > 1) return; sessionStorage.setItem('aurora-neu', JSON.stringify([...n, Date.now()])); } catch { } location.reload(); };
  const frage = () => { if (!reg?.active) return; letzte = Date.now(); reg.active.postMessage({ art: 'laden', nurKlein: ladend() }); };
  const suche = () => { wartet = true; frage(); clearInterval(uhr); uhr = setInterval(() => { if (!wartet) return clearInterval(uhr); if (Date.now() - Math.max(letzte, zuletzt) > 9000) frage(); }, 3000); }; // wird die Arbeit unterbrochen, geht es weiter
  navigator.serviceWorker.addEventListener('message', e => {
    const m = e.data || {}; zuletzt = Date.now();
    if (m.art === 'laedt') sage(m.neu ? 'Neue Fassung wird geladen …' : `Wird für Flüge ohne Internet gespeichert: ${Math.round(m.teil * 100)} %`);
    else if (m.art === 'fertig') { wartet = false; if (m.neu) { neuDa = true; if (aufTitel()) { sage('Neue Fassung geladen. Das Spiel startet neu.'); neustart(); } } else sage('Bereit für Flüge ohne Internet.'); }
    else if (m.art === 'gross') { wartet = false; }
    else if (m.art === 'fehler') sage('Speichern unterbrochen, es geht gleich weiter.');
    else if (m.art === 'ohne') { wartet = false; sage(''); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return; if (neuDa && (aufTitel() || !document.body.classList.contains('einsatz'))) { neustart(); return; }
    if (Date.now() - letzte > 30000) { reg?.update().catch(() => { }); suche(); }
  });
  (async () => {
    try {
      reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready;
      try { await navigator.storage?.persist?.(); } catch { }
      suche(); // eine kleine neue Fassung gleich, noch während das Spiel lädt; die ganze Sammlung erst danach
      if (ladend()) { const b = new MutationObserver(() => { if (!los.disabled) { b.disconnect(); suche(); } }); b.observe(los, { attributes: true, attributeFilter: ['disabled'] }); }
    } catch { }
  })();
}
