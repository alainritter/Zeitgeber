/**
 * Fähigkeit `civil-warnings` — amtliche Zivilschutz-Warnungen des Bundes
 * für den eigenen Landkreis (Spec §5, §10, §38.1).
 *
 * BBK-Dashboard-API, kein Schlüssel nötig, aggregiert bereits alle Quellen
 * (MOWAS/KATWARN/DWD/BIWAPP/Polizei) pro Kreis. Ohne Netz/Timeout: leere
 * Liste, kein Fehlertext — konsistent mit weather.ts (§10).
 */

import type { GeoLocation } from '../core/astro-engine';
import {
  arsFromAgs,
  nearestKreis,
  normalizeWarnings,
  severityColor,
  type CivilWarning,
} from '../core/civil-warnings';
import { glyph, type Card, type CardContext } from '../views/card';
import { escapeHtml } from '../views/html';

// warnung.bund.de sendet kein Access-Control-Allow-Origin — ein Browser-Fetch
// scheitert dort immer an CORS. Der eigene Server (api/warnings.ts) holt die
// Daten deshalb stellvertretend, genau wie api/cron.ts es für Push-Zustellung
// bereits tut.
const WARN_API = `${import.meta.env.BASE_URL}api/warnings`;

// Titel & Co. kommen von einer externen API (warnung.bund.de) — anders als die übrigen Karten,
// die nur aus dem eigenen i18n-Wörterbuch interpolieren, ist das hier echter Fremd-Content und
// muss vor dem Einsetzen in innerHTML maskiert werden (XSS-Härtung).
const KNOWN_SEVERITIES = ['Minor', 'Moderate', 'Severe', 'Extreme'] as const;

/** Aktive Warnungen für den Kreis am Standort. `type: 'Cancel'` (Entwarnung) wird herausgefiltert. */
export async function fetchCivilWarnings(loc: GeoLocation): Promise<CivilWarning[]> {
  const kreis = nearestKreis(loc);
  if (!kreis) return [];
  const ars = arsFromAgs(kreis.ags);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${WARN_API}?ars=${ars}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`http ${res.status}`);
    const data = await res.json();
    return normalizeWarnings(data);
  } catch {
    return [];
  }
}

export function warnCard(
  ctx: CardContext,
  warnings: CivilWarning[],
  kreisName: string | null
): Card {
  const { t, lang } = ctx;
  const items = warnings
    .map(w => {
      const title = w.i18nTitle[lang] ?? w.i18nTitle.de ?? w.id;
      // Laufzeit-Absicherung: `as CivilWarning[]` beim Parsen ist nur eine
      // Type-Assertion, kein Schutz gegen unerwartete API-Werte. Ein
      // unbekannter severity-Wert würde sonst als roher i18n-Key-String
      // (Fallback in createTranslator()) unmaskiert ins DOM gelangen.
      const severity = KNOWN_SEVERITIES.includes(w.severity as (typeof KNOWN_SEVERITIES)[number])
        ? w.severity
        : 'Moderate';
      return `
      <p class="warn__item">
        <span class="warn__sev" style="background:${severityColor(severity)}">${t(`warn.severity.${severity.toLowerCase()}`)}</span>
        <span class="warn__title">${escapeHtml(title)}</span>
      </p>`;
    })
    .join('');
  const n = warnings.length;
  const mark = n
    ? '<path class="g-acc" stroke-width="2.4" stroke-linecap="round" d="M34 25v10M34 41v.5"/>'
    : kreisName
      ? '<path class="g-acc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M27 33l5 5 9-10"/>'
      : '';
  return {
    chip: n ? t('warn.chipActive', { n }) : t(kreisName ? 'warn.chipNone' : 'warn.chipNa'),
    hot: n > 0,
    title: n ? t('warn.active') : t(kreisName ? 'warn.empty' : 'warn.onlyDe'),
    glyph: glyph(
      `<path class="g-ink" stroke-linejoin="round" d="M34 14l15 6v11c0 10-6.5 16-15 19-8.5-3-15-9-15-19V20z"/>${mark}`
    ),
    rows: kreisName ? [[t('warn.district'), escapeHtml(kreisName)]] : [],
    extra: items,
    note: t(kreisName ? 'warn.disclaimer' : 'warn.outsideDe'),
  };
}
