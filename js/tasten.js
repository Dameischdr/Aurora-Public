// Tastaturbelegung der Bedienelemente. Eine Tabelle für beides: das kleine Tastensymbol am Element und was die Taste auslöst.
const KNOEPFE = { los: 'Leertaste', direktlos: 'O', direkt: 'O', ueberspringen: 'Z', sprung: 'J', landen: 'B', naeher: 'N', kanone: 'F', rakete: 'X', rover: 'D', drohne: 'D', sonde: 'D', gang: 'Ö', tun: 'Leer', hupf: 'H', notruf: 'H', abbruch: 'Esc',
  mehr: 'E', rueck: 'R', rueckknopf: 'R', karteknopf: 'M', ansicht: 'C', logknopf: 'L', raetsel: 'Q', laut: 'T', eltern: 'I', menuknopf: '.', erkunden: ',', lzu: 'Esc', zu: 'Esc' };
const ROLLEN = ['A', 'V', 'G'], ORTSTASTEN = { sonne: '1', merkur: '2', venus: '3', erde: '4', mond: '5', mars: '6', asteroiden: '7', jupiter: '8', saturn: '9', uranus: '0', neptun: 'ß', pluto: 'P', komet: 'K', io: 'U', europa: 'Y', titan: 'Ü',
  alba: '1', fero: '2', liora: '3', orun: '4', karn: '5', fessel: '6', nox: '7', system0: 'Ä', system1: 'Ä' }; // im Triga-System gelten die Ziffern für die Ziele dort, Ä springt ins andere Sternsystem
const EIGEN = ['Leertaste', 'Leer', 'F', 'Esc']; // behandelt das Spiel selbst oder der Browser
const $ = id => document.getElementById(id), zeige = (b, t) => { b.dataset.taste = t; b.setAttribute('aria-keyshortcuts', t.startsWith('Leer') ? 'Space' : t === 'Esc' ? 'Escape' : t); };
const sichtbar = b => { if (b.disabled || !b.getClientRects().length) return false; const s = getComputedStyle(b); return s.visibility === 'visible' && s.pointerEvents !== 'none'; };
// Knöpfe im geschlossenen Menü und hinter Erkunden gehen per Taste trotzdem, wenn sie gerade erlaubt sind
const erreichbar = b => { if (sichtbar(b)) return true; if (b.disabled || b.hidden || getComputedStyle(b).display === 'none') return false; return b.parentElement.id === 'menue' ? sichtbar($('menuknopf')) : ['sonde', 'naeher', 'gang'].includes(b.id) && sichtbar($('erkunden')); };
const blitz = b => { b.classList.add('getippt'); setTimeout(() => b.classList.remove('getippt'), 160); };
export function baueTasten(leiste) { // leiste: Ort → Knopf
  const liste = new Map(), dazu = (b, t) => { zeige(b, t); const k = t.toLowerCase(); if (!EIGEN.includes(t)) liste.set(k, [...(liste.get(k) || []), b]); };
  for (const [id, t] of Object.entries(KNOEPFE)) dazu($(id), t);
  [...$('rollen').children].forEach((b, i) => dazu(b, ROLLEN[i])); for (const [id, b] of Object.entries(leiste)) dazu(b, ORTSTASTEN[id]);
  const konsole = [...$('konsole').children], reiter = [...$('reiter').children].filter(b => b.dataset.s); [...konsole.entries(), ...reiter.entries()].forEach(([i, b]) => zeige(b, String(i + 1)));
  const zahl = e => /^[1-9]$/.test(e.key) ? +e.key - 1 : -1, taste = e => e.key.toLowerCase();
  return {
    // Löst den sichtbaren Knopf zu dieser Taste aus
    druecke(e) { const b = (liste.get(taste(e)) || []).find(erreichbar); if (!b) return false; if (!e.repeat) { blitz(b); if (b.onpointerdown) b.onpointerdown({ preventDefault() { } }); else b.click(); } e.preventDefault(); return true; },
    konsole: e => konsole[zahl(e)] && sichtbar(konsole[zahl(e)]) ? zahl(e) : -1,
    fenster(e) { const i = zahl(e), b = $('logbuch').open ? reiter[i] : $('bericht').open ? $('bknoepfe').children[i] : null; if (!b || e.repeat) return; e.preventDefault(); b.click(); }
  };
}
addEventListener('keydown', () => document.documentElement.classList.add('tastatur'), { once: true, capture: true }); // in der App erscheinen die Tastensymbole erst mit einer Tastatur
