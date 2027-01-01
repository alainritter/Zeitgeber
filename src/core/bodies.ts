/**
 * bodies — Mond und die fünf mit bloßem Auge sichtbaren Planeten: Stand und nächster
 * Horizontdurchgang, für „Am Himmel“ und die Standort-Kugel. Unabhängig von den
 * abschaltbaren Ebenen der Himmelskarte.
 */

import { moonInfo, type GeoLocation, type HorizontalCoords } from './astro-engine';
import { planetPosition } from './planets';

export const BODY_IDS = ['moon', 'saturn', 'jupiter', 'mars', 'venus', 'mercury'] as const;
export type BodyId = (typeof BODY_IDS)[number];

/** Dargestellter Radius relativ zur Erdkugel; Kugel und Himmelskarte nutzen dieselben Verhältnisse. */
export const BODY_RADIUS: Record<BodyId, number> = {
  moon: 0.066,
  saturn: 0.043,
  jupiter: 0.052,
  mars: 0.036,
  venus: 0.043,
  mercury: 0.031,
};

const position = (id: BodyId, date: Date, loc: GeoLocation): HorizontalCoords =>
  id === 'moon' ? moonInfo(date, loc) : planetPosition(id, date, loc);

/**
 * Höhe, bei der ein Körper auf- oder untergeht. Beim Mond enthält die Höhe schon die Refraktion,
 * aber nicht die Horizontalparallaxe; bei den Planeten fehlt die Refraktion.
 */
const horizonOf = (id: BodyId): number => (id === 'moon' ? 0.7 : -0.567);

export interface HorizonEvent {
  kind: 'rise' | 'set';
  at: Date;
}

const STEP = 10 * 60_000;

/** Nächster Auf- oder Untergang innerhalb von 25 Stunden, sonst null (zirkumpolar). */
export function nextHorizonEvent(id: BodyId, now: Date, loc: GeoLocation): HorizonEvent | null {
  const above = (ms: number): number => position(id, new Date(ms), loc).elevation - horizonOf(id);
  let t0 = now.getTime();
  let h0 = above(t0);
  for (let i = 0; i < 150; i++) {
    const t1 = t0 + STEP;
    const h1 = above(t1);
    if (h0 > 0 !== h1 > 0) {
      const at = new Date(t0 + (STEP * h0) / (h0 - h1)); // lineare Interpolation im Schritt
      return { kind: h1 > 0 ? 'rise' : 'set', at };
    }
    t0 = t1;
    h0 = h1;
  }
  return null;
}

export interface BodyState extends HorizontalCoords {
  id: BodyId;
  up: boolean;
}

/** Alle Körper: sichtbare zuerst, dann nach Höhe. */
export function bodyStates(now: Date, loc: GeoLocation): BodyState[] {
  return BODY_IDS.map(id => {
    const { elevation, azimuth } = position(id, now, loc);
    return { id, elevation, azimuth, up: elevation > horizonOf(id) };
  }).sort((a, b) => b.elevation - a.elevation);
}
