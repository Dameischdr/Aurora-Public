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

// Offline-Speicher: nur für die Web-App vom Home-Bildschirm. sw.js lädt alle Dateien aus app/dateien.json und liefert sie danach ohne Netz aus.
// Zum Ausprobieren im Browser: localStorage.setItem('aurora-offline', '1')
let erzwungen = false; try { erzwungen = localStorage.getItem('aurora-offline') === '1'; } catch { }
const sicher = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
if (!eigen && (alsApp || erzwungen) && sicher && 'serviceWorker' in navigator && self === top) {
  const zeile = document.getElementById('offline'), sage = t => { if (zeile) { zeile.textContent = t; zeile.hidden = !t; } };
  navigator.serviceWorker.addEventListener('message', e => {
    const m = e.data || {};
    if (m.art === 'laedt') sage(`Wird für Flüge ohne Internet gespeichert: ${Math.round(m.teil * 100)} %`);
    else if (m.art === 'fertig') sage(m.neu ? 'Neue Fassung gespeichert. Sie startet beim nächsten Öffnen.' : 'Bereit für Flüge ohne Internet.');
    else if (m.art === 'fehler') sage('Speichern für Flüge ohne Internet unterbrochen. Beim nächsten Start geht es weiter.');
    else if (m.art === 'ohne') sage('');
  });
  (async () => {
    try {
      await navigator.serviceWorker.register('sw.js');
      const reg = await navigator.serviceWorker.ready;
      try { await navigator.storage?.persist?.(); } catch { }
      // erst speichern, wenn das Spiel selbst geladen ist, damit sich beides nicht bremst
      const los = document.getElementById('los'), start = () => reg.active?.postMessage('laden');
      if (los?.disabled) { const b = new MutationObserver(() => { if (!los.disabled) { b.disconnect(); start(); } }); b.observe(los, { attributes: true, attributeFilter: ['disabled'] }); } else start();
    } catch { }
  })();
}
