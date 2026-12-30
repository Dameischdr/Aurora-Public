// Bildwerk: entpackt die feinen Kartenkacheln neben dem Spiel und zerlegt sie in kleine Streifen, damit beim Fliegen kein Bild ausfällt.
// Läuft als eigener Arbeiter (Worker). Geht das nicht, macht entpacke() dieselbe Arbeit häppchenweise im Spiel.
// Ergebnis: Streifen zu 2048 x 128 Punkten mit zwei Kanälen. Die ersten 16 sind das Bild, die nächsten 8 alle verkleinerten Fassungen nebeneinander.
export const PX = 2048, HOCH = 128, GANZ = PX / HOCH, ZAHL = GANZ * 1.5;
// Wohin gehört ein Streifen? [Stufe, x im Streifen, y im Streifen, x im Ziel, y im Ziel, Breite, Höhe]
export const TEILE = Array.from({ length: ZAHL }, (_, s) => {
  if (s < GANZ) return [[0, 0, 0, 0, s * HOCH, PX, HOCH]]; const aus = [], y0 = (s - GANZ) * HOCH;
  for (let l = 1, g = PX / 2, x = 0; g >= 1; l++, x += g, g /= 2) if (y0 < g) aus.push([l, x, 0, 0, y0, g, Math.min(HOCH, g - y0)]); return aus;
});
export async function entpacke(daten, melde, pause) {
  const b = await createImageBitmap(new Blob([daten], { type: 'image/jpeg' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: PX, height: HOCH }) : new OffscreenCanvas(PX, HOCH), x = c.getContext('2d', { willReadFrequently: true });
  const klein = new Uint8Array(PX * PX / 2 * 2); // alle Verkleinerungen: 2048 breit, 1024 hoch
  for (let s = 0; s < GANZ; s++) {
    await pause?.(); x.drawImage(b, 0, -s * HOCH, PX, PX); const q = x.getImageData(0, 0, PX, HOCH).data, z = new Uint8Array(PX * HOCH * 2); for (let i = 0, j = 0; i < q.length; i += 4) { z[j++] = q[i]; z[j++] = q[i + 1]; }
    halbiere(z, 0, 0, PX, HOCH, klein, 0, s * HOCH / 2); melde(s, z);
  }
  b.close?.(); for (let g = PX / 2, x0 = 0; g > 1; x0 += g, g /= 2) { await pause?.(); halbiere(klein, x0, 0, g, g, klein, x0 + g, 0); }
  for (let s = GANZ; s < ZAHL; s++) melde(s, klein.slice((s - GANZ) * HOCH * PX * 2, (s - GANZ + 1) * HOCH * PX * 2));
}
// Mittelwert aus je vier Punkten. Quelle und Ziel sind beide 2048 Punkte breit.
function halbiere(q, qx, qy, b, h, z, zx, zy) {
  const W = PX * 2; for (let y = 0; y < h; y += 2) { let i = (qy + y) * W + qx * 2, j = (zy + y / 2) * W + zx * 2; for (let x = 0; x < b; x += 2, i += 4, j += 2) { z[j] = q[i] + q[i + 2] + q[i + W] + q[i + W + 2] + 2 >> 2; z[j + 1] = q[i + 1] + q[i + 3] + q[i + W + 1] + q[i + W + 3] + 2 >> 2; } }
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let reihe = Promise.resolve(); // eine Kachel nach der anderen
  self.onmessage = e => { const { nr, daten } = e.data; reihe = reihe.then(() => entpacke(daten, (s, d) => self.postMessage({ nr, s, d }, [d.buffer]))).then(() => self.postMessage({ nr, fertig: true }), f => self.postMessage({ nr, fehler: String(f) })); };
  self.postMessage({ bereit: typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined' });
}
