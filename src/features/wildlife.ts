/**
 * Fähigkeit `wildlife` — Dämmerungsaktivität (Spec §31.5).
 *
 * **Bewusste Abgrenzung:** die Solunar-Theorie wird nicht umgesetzt (§31.5, §4) — nur die gut
 * dokumentierte erhöhte Dämmerungsaktivität wird dargestellt.
 */

import { dayAnchor, sunPosition, sunTimes } from '../core/astro-engine';
import { moonlightForecast } from '../core/outdoor';
import { utcOffsetMinutes } from '../core/time-engine';
import { dayGlyph, fmtRange, type Card, type CardContext } from '../views/card';

export function wildlifeCard(ctx: CardContext): Card {
  const { location, now, t } = ctx;
  const times = sunTimes(dayAnchor(now, utcOffsetMinutes(now, location.timeZone)), location);
  const moon = moonlightForecast(now, location);
  const elevation = sunPosition(now, location).elevation;
  const phase = elevation >= -0.833 ? 'day' : elevation >= -6 ? 'twilight' : 'night';

  return {
    chip: t(phase === 'twilight' ? 'wildlife.active' : 'wildlife.calm'),
    hot: phase === 'twilight',
    title: t(`wildlife.phase.${phase}`),
    glyph: dayGlyph(
      [
        [times.civilDawn, times.sunrise],
        [times.sunset, times.civilDusk],
      ],
      'g-acc',
      ctx
    ),
    rows: [
      [t('wildlife.dawn'), fmtRange(times.civilDawn, times.sunrise, ctx)],
      [t('wildlife.dusk'), fmtRange(times.sunset, times.civilDusk, ctx)],
      [
        t('wildlife.moonlight'),
        `${t(`outdoor.moon.${moon.level}`)} · ${Math.round(moon.illumination * 100)} %`,
      ],
    ],
    note: t('wildlife.note'),
  };
}
