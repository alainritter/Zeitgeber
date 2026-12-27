/**
 * Fähigkeit `comfort` — Hitze & Lüften (Home-Assistenz).
 *
 * Wann Rolläden runter (Verschattung senkrechter Fassaden) und wann lüften (kühle Zeiten). Reine
 * Geometrie offline; mit Temperaturdaten (Open-Meteo) verfeinert. Komfort-/Energieaussagen über
 * Wärme, keine Gesundheitsaussagen (§5).
 */

import { dayAnchor, type GeoLocation } from '../core/astro-engine';
import { shutterWindow, ventilationByGeometry, ventilationByTemperature } from '../core/comfort';
import { utcOffsetMinutes } from '../core/time-engine';
import { fetchTemperatures, type TemperatureForecast } from './weather';
import { fmtClock, fmtRange, glyph, type Card, type CardContext } from '../views/card';

// Temperaturdaten (Open-Meteo) werden separat vom allgemeinen Wetter-Cache
// gehalten und nur nachgeladen, solange die Comfort-Karte eingeschaltet ist.
let tempForecast: TemperatureForecast | null = null;

export async function refreshComfortTemps(location: GeoLocation): Promise<void> {
  tempForecast = await fetchTemperatures(location);
}

/** Uhrzeit am Ort als Gerätezeit-Datum: so liegen auch die Zeitstempel der Vorhersage vor. */
function wallClock(now: Date, timeZone?: string): Date {
  const shift = utcOffsetMinutes(now, timeZone) - utcOffsetMinutes(now);
  return new Date(now.getTime() + shift * 60_000);
}

const hhmm = (d: Date): string =>
  new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(d);

const degrees = (v: number): string =>
  `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(v)} °C`;

export function comfortCard(ctx: CardContext): Card {
  const { location, now, t } = ctx;
  const day = dayAnchor(now, utcOffsetMinutes(now, location.timeZone));
  const wall = wallClock(now, location.timeZone);
  const rows: Card['rows'] = [];
  let open: boolean;
  let title: string;

  // Die Vorhersage gilt nur für heute; auf Zeitreise zählt die Geometrie.
  const hours = tempForecast?.hours ?? [];
  const isToday = hours[0]?.time.toDateString() === wall.toDateString();
  const vent = isToday ? ventilationByTemperature(hours) : null;
  if (vent?.coolStart && vent.coolEnd) {
    const end = new Date(vent.coolEnd.getTime() + 3_600_000); // Stundenwert gilt bis zur nächsten
    open = wall >= vent.coolStart && wall < end;
    title = open
      ? t('comfort.until', { time: hhmm(end) })
      : wall < vent.coolStart
        ? t('comfort.from', { time: hhmm(vent.coolStart) })
        : t('comfort.over');
    rows.push(
      [t('comfort.window'), `${hhmm(vent.coolStart)} – ${hhmm(end)}`],
      [t('comfort.outside'), `≈ ${degrees(hours[wall.getHours()]?.temp ?? vent.minTemp)}`],
      [
        t('comfort.max'),
        `${degrees(tempForecast?.maxToday ?? vent.maxTemp)}${vent.peakHeat ? ` · ${hhmm(vent.peakHeat)}` : ''}`,
      ]
    );
  } else {
    const { eveningFrom, morningUntil } = ventilationByGeometry(day, location);
    const morning = !!morningUntil && now < morningUntil;
    open = morning || (!!eveningFrom && now >= eveningFrom);
    title = morning
      ? t('comfort.until', { time: fmtClock(morningUntil, ctx) })
      : open
        ? t('comfort.nowCool')
        : t('comfort.from', { time: fmtClock(eveningFrom, ctx) });
    rows.push(
      [t('comfort.evening'), fmtClock(eveningFrom, ctx)],
      [t('comfort.morning'), fmtClock(morningUntil, ctx)]
    );
  }
  const south = shutterWindow(day, location, 180);
  const west = shutterWindow(day, location, 270);
  rows.push(
    [t('comfort.facadeSouth'), fmtRange(south.start, south.end, ctx)],
    [t('comfort.facadeWest'), fmtRange(west.start, west.end, ctx)]
  );

  return {
    chip: t(open ? 'comfort.chipNow' : 'comfort.chipLater'),
    hot: open,
    title,
    glyph: glyph(
      `<path class="g-ink" d="M20 18h28v32H20zM34 18v32"/>${open ? '<path class="g-acc" stroke-linecap="round" d="M12 30h14a3 3 0 1 0-3-3M12 38h18a3 3 0 1 1-3 3"/>' : ''}`
    ),
    rows,
    note: t('comfort.note'),
  };
}
