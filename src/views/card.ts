/**
 * card — gemeinsame Form der Modul-Karten: Nummer und Status, Aussage mit Sinnbild, Wertezeilen,
 * Hinweis. Die Module liefern nur Inhalt (`Card`), die Gestalt steht hier.
 */

import type { StoredLocation } from '../core/location';
import { utcOffsetMinutes } from '../core/time-engine';
import type { Lang, Translator } from '../i18n';

export interface CardContext {
  location: StoredLocation;
  now: Date;
  t: Translator;
  lang: Lang;
}

export interface Card {
  /** Kurzer Status oben rechts. */
  chip: string;
  /** Status im Akzent hervorheben: jetzt relevant. */
  hot?: boolean;
  title: string;
  /** Inneres eines 68×68-SVG, siehe `glyph`. */
  glyph: string;
  rows: [label: string, value: string][];
  note?: string;
  /** Hinweis im Akzent, z. B. veraltete Bahndaten. */
  alert?: string;
  /** Zusätzliches HTML unter den Zeilen (Bedienelemente, Listen). */
  extra?: string;
}

export function renderCard(key: string, index: number, name: string, c: Card): string {
  const rows = c.rows
    .map(([k, v]) => `<div class="card__row"><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('');
  return `
    <section class="card" data-info-card="${key}">
      <header class="card__head">
        <span class="micro">${String(index).padStart(2, '0')} — ${name}</span>
        <span class="tag${c.hot ? ' tag--hot' : ''}">${c.chip}</span>
      </header>
      <div class="card__main">
        <h3 class="card__title">${c.title}</h3>
        ${c.glyph}
      </div>
      <div class="card__body">
        <dl class="card__rows">${rows}</dl>
        ${c.extra ?? ''}
        ${c.alert ? `<p class="card__note card__note--alert">${c.alert}</p>` : ''}
        ${c.note ? `<p class="card__note">${c.note}</p>` : ''}
      </div>
    </section>`;
}

// --- Zeiten in der Zeitzone des Ortes ----------------------------------------

export const fmtClock = (d: Date | null, ctx: CardContext): string =>
  d
    ? new Intl.DateTimeFormat(undefined, {
        timeZone: ctx.location.timeZone,
        hour: '2-digit',
        minute: '2-digit',
      }).format(d)
    : '—';

export const fmtRange = (a: Date | null, b: Date | null, ctx: CardContext): string =>
  a && b ? `${fmtClock(a, ctx)} – ${fmtClock(b, ctx)}` : '—';

export function fmtSpan(minutes: number, t: Translator): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h === 0 ? `${m} ${t('unit.min')}` : `${h} ${t('unit.hour')} ${m} ${t('unit.min')}`;
}

/** „heute“, „morgen“, „in 5 Tagen“ nach Kalendertagen am Ort. */
export function fmtDaysAhead(at: Date, ctx: CardContext): string {
  const day = (d: Date): number =>
    Math.floor((d.getTime() / 60_000 + utcOffsetMinutes(d, ctx.location.timeZone)) / 1440);
  const n = day(at) - day(ctx.now);
  if (n === 0) return ctx.t('days.today');
  if (n === 1) return ctx.t('days.tomorrow');
  return n > 0 ? ctx.t('days.in', { n }) : ctx.t('days.ago', { n: -n });
}

// --- Sinnbilder ----------------------------------------------------------------

/** Rahmen für ein Sinnbild. Farben über Klassen: g-ink, g-dim, g-hair, g-acc, g-fill, g-fill-acc. */
export const glyph = (inner: string): string =>
  `<svg class="glyph" viewBox="0 0 68 68" aria-hidden="true"><circle class="g-dim" cx="34" cy="34" r="31" stroke-dasharray="1 3"/>${inner}</svg>`;

const polar = (r: number, turn: number): string => {
  const a = turn * 2 * Math.PI - Math.PI / 2;
  return `${(34 + r * Math.cos(a)).toFixed(1)} ${(34 + r * Math.sin(a)).toFixed(1)}`;
};

/** Bruchteil des 24-h-Kreises mit 12 Uhr oben, wie auf dem Zifferblatt. */
const turnOf = (d: Date, ctx: CardContext): number =>
  ((d.getTime() / 60_000 + utcOffsetMinutes(d, ctx.location.timeZone)) % 1440) / 1440 + 0.5;

/** Kleine 24-h-Uhr mit hervorgehobenen Fenstern und Zeiger auf jetzt. */
export function dayGlyph(
  windows: [Date | null, Date | null][],
  arcClass: string,
  ctx: CardContext
): string {
  const arcs = windows
    .map(([a, b]) => {
      if (!a || !b) return '';
      const t0 = turnOf(a, ctx);
      let span = turnOf(b, ctx) - t0;
      if (span < 0) span += 1;
      return `<path class="${arcClass}" stroke-width="4" d="M${polar(22, t0)}A22 22 0 ${span > 0.5 ? 1 : 0} 1 ${polar(22, t0 + span)}"/>`;
    })
    .join('');
  return glyph(
    `<circle class="g-hair" cx="34" cy="34" r="22" stroke-width="3"/>${arcs}<path class="g-ink" stroke-width="1.4" d="M34 34L${polar(26, turnOf(ctx.now, ctx))}"/><circle class="g-fill" cx="34" cy="34" r="2.5"/>`
  );
}

/** Ring mit Anteil 0…1. */
export const ringGlyph = (share: number, arcClass: string, inner = ''): string => {
  const len = 2 * Math.PI * 25;
  return glyph(
    `<circle class="g-hair" cx="34" cy="34" r="25" stroke-width="4"/><circle class="${arcClass}" cx="34" cy="34" r="25" stroke-width="4" transform="rotate(-90 34 34)" stroke-dasharray="${(len * Math.min(1, Math.max(0, share))).toFixed(1)} ${len.toFixed(1)}"/>${inner}`
  );
};
