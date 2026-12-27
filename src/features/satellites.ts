/**
 * Fähigkeit `satellites` — TLE-Nachladung & ISS-Überflüge (Spec §20).
 *
 * Lädt aktuelle TLEs von CelesTrak (kostenlos). Bei Netzfehler bleiben die
 * Fallback-TLEs aktiv; ist das Bahnelement älter als 7 Tage, wird die
 * reduzierte Genauigkeit gemeldet (§10). Panel zeigt den nächsten ISS-Überflug.
 */

import { fmtClock, glyph, type Card, type CardContext } from '../views/card';
import {
  FALLBACK_TLES,
  getTles,
  nextPass,
  satellitePosition,
  setTles,
  type Tle,
} from '../core/satellites';

const CELESTRAK = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=TLE';

/** TLE-Textblock (3 Zeilen je Satellit) in Objekte parsen. */
function parseTle(text: string): Tle[] {
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trimEnd())
    .filter(Boolean);
  const out: Tle[] = [];
  for (let i = 0; i + 2 < lines.length; i += 3) {
    if (lines[i + 1].startsWith('1 ') && lines[i + 2].startsWith('2 ')) {
      out.push({ name: lines[i].trim(), line1: lines[i + 1], line2: lines[i + 2] });
    }
  }
  return out;
}

let inFlight: Promise<boolean> | null = null;

/**
 * Frische TLEs holen; bei Fehler Fallback behalten.
 * Ruft main.ts diese Funktion mehrfach kurz hintereinander auf (z. B. weil
 * Info-Karte "sat" und Layer "satellites" im selben Zug aktiviert werden),
 * teilen sich die Aufrufe einen laufenden Request statt doppelt zu fetchen.
 */
export function refreshTles(): Promise<boolean> {
  if (inFlight) return inFlight;
  inFlight = fetchTles().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function fetchTles(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(CELESTRAK, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`http ${res.status}`);
    const tles = parseTle(await res.text());
    if (tles.length === 0) throw new Error('empty');
    // ISS-Namensschlüssel erhalten, Rest übernehmen.
    setTles(tles.map(t => (t.name.includes('ZARYA') ? { ...t, nameKey: 'sat.iss' } : t)));
    return true;
  } catch {
    return false;
  }
}

export function satCard(ctx: CardContext): Card {
  const { location, now, t, lang } = ctx;
  const iss = getTles().find(s => s.nameKey === 'sat.iss') ?? FALLBACK_TLES[0];
  const state = satellitePosition(iss, now, location);
  const pass = nextPass(iss, now, location, 48);
  const age = Math.round(Math.abs(state?.tleAgeDays ?? 0));
  const weekday = pass
    ? new Intl.DateTimeFormat(lang, { timeZone: location.timeZone, weekday: 'short' }).format(
        pass.rise
      )
    : '';
  const max = pass ? `${pass.maxElevation}° MAX` : '';

  return {
    chip: state?.above
      ? t('sat.chipUp', { elev: Math.round(state.elevation) })
      : t('sat.chipBelow'),
    hot: !!state?.above,
    title: pass ? t('sat.nextPass', { day: weekday }) : t('sat.noPass'),
    glyph: glyph(
      `<path class="g-ink" d="M6 52h56"/><path class="g-acc" stroke-width="1.8" stroke-dasharray="3 3" d="M12 52Q34 22 56 52"/><g transform="translate(34 37) rotate(-10)"><path class="g-fill-acc" d="M-3-3h6v6h-6z"/><path class="g-ink" d="M-13-2h8v4h-8zM5-2h8v4H5z"/></g><text class="g-text" x="34" y="62">${max}</text>`
    ),
    rows: pass
      ? [
          [t('sat.rise'), fmtClock(pass.rise, ctx)],
          [t('sat.max'), `${fmtClock(pass.max, ctx)} · ${pass.maxElevation}°`],
          [t('sat.set'), fmtClock(pass.set, ctx)],
        ]
      : [],
    alert: age > 7 ? t('sat.stale', { days: age }) : undefined,
    note: t('sat.note'),
  };
}
