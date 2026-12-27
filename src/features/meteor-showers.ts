/**
 * Fähigkeit `meteor-showers` — Meteorschauer (Spec §21). Aktive und kommende Ströme mit
 * Höhepunkt, Rate und Radiant-Höhe; Mondlicht als Störfaktor. Vollständig offline.
 */

import { showerOverview, type ShowerStatus } from '../core/meteor-showers';
import { moonlightForecast } from '../core/outdoor';
import { glyph, type Card, type CardContext } from '../views/card';

const METEOR_GLYPH = glyph(
  '<path class="g-dim" stroke-dasharray="2 3" d="M8 50h52"/><path class="g-acc" stroke-linecap="round" d="M23.4 23.6L8.4 18.1M30 19V5M36.1 22.5L46.5 16.5"/><path class="g-ink" stroke-linecap="round" d="M26 20.3L14.5 3.9M33.5 19.9L42.5 4.3M23.4 28.4L12.1 32.5"/><circle class="g-acc" cx="30" cy="26" r="3.5"/><circle class="g-fill-acc" cx="30" cy="26" r="1.2"/>'
);

export function meteorCard(ctx: CardContext): Card {
  const { location, now, t } = ctx;
  const all = showerOverview(now, location);
  const main = all[0];
  const upcoming = all
    .filter(s => s !== main && s.daysToPeak >= 0)
    .sort((a, b) => a.daysToPeak - b.daysToPeak)
    .slice(0, 2);
  const moon = moonlightForecast(now, location);
  const date = (s: ShowerStatus): string =>
    new Intl.DateTimeFormat(undefined, { day: '2-digit', month: 'short' }).format(
      new Date(2000, s.shower.peak[0], s.shower.peak[1])
    );
  const rate = (s: ShowerStatus): string => `≈ ${s.shower.zhr} / h`;

  return {
    chip: main.active ? t('meteor.active') : t('days.in', { n: main.daysToPeak }),
    hot: main.active,
    title: t(main.shower.key),
    glyph: METEOR_GLYPH,
    rows: [
      [t('meteor.peak'), date(main)],
      [t('meteor.rate'), rate(main)],
      [
        t('meteor.radiant'),
        main.radiantUp
          ? t('meteor.radiantUp', { n: main.radiantAltitude })
          : t('meteor.radiantDown'),
      ],
      ...upcoming.map((s): [string, string] => [t(s.shower.key), `${date(s)} · ${rate(s)}`]),
    ],
    note: t('meteor.moon', {
      level: t(`outdoor.moon.${moon.level}`),
      pct: Math.round(moon.illumination * 100),
    }),
  };
}
