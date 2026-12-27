/**
 * Fähigkeit `wheel-of-year` — Jahreskreis (Spec §32.2). Exakte astronomische Zeitpunkte, reine
 * Zeitangabe ohne Deutung (§5.4).
 */

import { sunEclipticLongitude } from '../core/astro-engine';
import { wheelOfYear, type WheelEvent } from '../core/wheel-of-year';
import { fmtDaysAhead, glyph, type Card, type CardContext } from '../views/card';

/** Jahresrad: Wintersonnenwende oben, Zeiger auf der Ekliptiklänge der Sonne. */
function wheelGlyph(now: Date): string {
  const at = (r: number, longitude: number): string => {
    const a = ((longitude - 270 - 90) * Math.PI) / 180;
    return `${(34 + r * Math.cos(a)).toFixed(1)} ${(34 + r * Math.sin(a)).toFixed(1)}`;
  };
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315]
    .map(l => `<path class="${l % 90 ? 'g-dim' : 'g-ink'}" d="M${at(22, l)}L${at(30, l)}"/>`)
    .join('');
  const sun = at(23, sunEclipticLongitude(now));
  const [x, y] = sun.split(' ');
  return glyph(
    `${spokes}<path class="g-acc" stroke-width="2" d="M34 34L${sun}"/><circle class="g-fill-acc" cx="${x}" cy="${y}" r="3.5"/><circle class="g-fill" cx="34" cy="34" r="3"/>`
  );
}

export function wheelCard(ctx: CardContext): Card {
  const { now, location, t } = ctx;
  const fmt = (e: WheelEvent): string =>
    new Intl.DateTimeFormat(undefined, {
      timeZone: location.timeZone,
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(e.date);

  const year = now.getUTCFullYear();
  const events = [year - 1, year, year + 1].flatMap(wheelOfYear);
  const i = events.findIndex(e => e.date > now);
  const next = events[i];
  return {
    chip: fmtDaysAhead(next.date, ctx),
    title: t(next.key),
    glyph: wheelGlyph(now),
    rows: [
      [t('wheel.moment'), fmt(next)],
      ...[events[i - 1], events[i + 1], events[i + 2]].map((e): [string, string] => [
        t(e.key),
        fmt(e),
      ]),
    ],
    note: t('wheel.note'),
  };
}
