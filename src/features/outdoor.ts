/**
 * Fähigkeit `outdoor` — Restlicht (Spec §29). Vollständig offline: Resttageslicht, goldene und
 * blaue Stunde aus dem Sonnenstand. Mondlicht und Himmelsrichtung stehen in Mond- und Höhenfeld.
 */

import { dayAnchor, sunTimes } from '../core/astro-engine';
import { goldenBlueWindows, usableLight } from '../core/outdoor';
import { utcOffsetMinutes } from '../core/time-engine';
import { fmtClock, fmtRange, fmtSpan, ringGlyph, type Card, type CardContext } from '../views/card';

/** `pinned`: Der Pin-Schalter meldet sich per Delegation (`data-action="outdoor-pin"`), weil die
 * Karte jede Minute neu entsteht. */
export function outdoorCard(ctx: CardContext, pinned: boolean): Card {
  const { location, now, t } = ctx;
  const day = dayAnchor(now, utcOffsetMinutes(now, location.timeZone));
  const light = usableLight(now, location);
  const windows = goldenBlueWindows(day, location);
  const today = sunTimes(day, location);
  const total =
    today.civilDawn && today.civilDusk
      ? (today.civilDusk.getTime() - today.civilDawn.getTime()) / 60_000
      : 0;
  const share = light.state === 'polar-day' ? 1 : total ? light.minutes / total : 0;

  const title = {
    'polar-day': t('outdoor.polarDay'),
    'polar-night': t('outdoor.polarNight'),
    night: t('outdoor.dark'),
    day: '',
    twilight: '',
  }[light.state];
  const chip = { day: 'zone.day', 'polar-day': 'zone.day', twilight: 'band.twilight' } as Record<
    string,
    string
  >;

  let nextLight = today.civilDawn;
  if (nextLight && nextLight <= now) {
    nextLight = sunTimes(new Date(day.getTime() + 86_400_000), location).civilDawn;
  }

  return {
    chip: t(chip[light.state] ?? 'zone.night'),
    hot: light.state === 'twilight',
    title: title || t('outdoor.remaining', { dur: fmtSpan(light.minutes, t) }),
    glyph: ringGlyph(share, 'g-acc'),
    rows: [
      light.until
        ? [t('outdoor.lightEnds'), fmtClock(light.until, ctx)]
        : [t('outdoor.nextLight'), fmtClock(nextLight, ctx)],
      [
        t('outdoor.morningGolden'),
        fmtRange(windows.morningGolden.start, windows.morningGolden.end, ctx),
      ],
      [
        t('outdoor.eveningGolden'),
        fmtRange(windows.eveningGolden.start, windows.eveningGolden.end, ctx),
      ],
      [t('outdoor.morningBlue'), fmtRange(windows.morningBlue.start, windows.morningBlue.end, ctx)],
      [t('outdoor.eveningBlue'), fmtRange(windows.eveningBlue.start, windows.eveningBlue.end, ctx)],
    ],
    extra: `
      <button type="button" class="mrow mrow--pin" role="switch" aria-checked="${pinned}" data-action="outdoor-pin">
        <span class="mrow__label">${t('overlay.pin')}</span>
        <span class="mrow__switch" aria-hidden="true"></span>
      </button>`,
  };
}
