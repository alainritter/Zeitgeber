/**
 * Fähigkeit `drone` — Flugfenster für Drohnen (Spec §31.4).
 *
 * EU-Betriebsregeln knüpfen an Tageslicht bzw. bürgerliche Dämmerung an. **Es gilt §5.3: zeigt
 * Lichtverhältnisse, keine Rechtsauskunft** — der Hinweis ist verpflichtend.
 */

import { dayAnchor, sunTimes } from '../core/astro-engine';
import { utcOffsetMinutes } from '../core/time-engine';
import { dayGlyph, fmtRange, fmtSpan, type Card, type CardContext } from '../views/card';

export function droneCard(ctx: CardContext): Card {
  const { location, now, t } = ctx;
  const times = sunTimes(dayAnchor(now, utcOffsetMinutes(now, location.timeZone)), location);
  // Lichtfenster: bürgerliche Dämmerung morgens bis abends (Sonne ≥ −6°).
  const from = times.civilDawn;
  const to = times.civilDusk;
  const open = from && to ? now >= from && now < to : times.noonElevation > 0;
  const rows: Card['rows'] = [
    [t('drone.lightWindow'), fmtRange(from, to, ctx)],
    [t('drone.daylight'), fmtRange(times.sunrise, times.sunset, ctx)],
  ];
  if (open && to) {
    rows.unshift([t('drone.closesIn'), fmtSpan((to.getTime() - now.getTime()) / 60_000, t)]);
  }
  return {
    chip: t(open ? 'drone.chipOpen' : 'drone.chipClosed'),
    hot: open,
    title: t(open ? 'drone.open' : 'drone.night'),
    glyph: dayGlyph([[from, to]], 'g-ink', ctx),
    rows,
    note: t('drone.legal'),
  };
}
