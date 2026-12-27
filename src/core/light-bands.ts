/**
 * light-bands — der Kalendertag als Folge von Lichtabschnitten nach Sonnenhöhe. Grundlage für
 * Zifferblatt-Ring und Zeitachse; durch das Abtasten gelten Polartag und -nacht ohne Sonderfall.
 */

import { sunPosition, type GeoLocation } from './astro-engine';

type LightBandId = 'day' | 'golden' | 'blue' | 'twilight' | 'night';

export interface LightBand {
  id: LightBandId;
  /** Minuten seit Mitternacht am Ort. */
  from: number;
  to: number;
}

const STEP = 2;

/** Golden −4°…+6°, blau −6°…−4° wie in outdoor.ts, darunter Dämmerung bis −18°. */
const bandFor = (elevation: number): LightBandId =>
  elevation >= 6
    ? 'day'
    : elevation >= -4
      ? 'golden'
      : elevation >= -6
        ? 'blue'
        : elevation >= -18
          ? 'twilight'
          : 'night';

/** `dayStart`: Mitternacht am Ort als Epoch-Millisekunden. */
export function lightBands(dayStart: number, loc: GeoLocation): LightBand[] {
  const bands: LightBand[] = [];
  for (let m = 0; m < 1440; m += STEP) {
    const id = bandFor(sunPosition(new Date(dayStart + (m + STEP / 2) * 60_000), loc).elevation);
    const last = bands[bands.length - 1];
    if (last?.id === id) last.to = m + STEP;
    else bands.push({ id, from: m, to: m + STEP });
  }
  return bands;
}
