/**
 * sky-vector — Richtung eines Himmelskörpers im erdfesten Raum aus Höhe und Azimut am Ort.
 * Achsen wie in three.js: +Y Nordpol, +Z Nullmeridian am Äquator, +X 90° Ost.
 */

import type { GeoLocation, HorizontalCoords } from './astro-engine';

export type Vec3 = [number, number, number];

const RAD = Math.PI / 180;

/** Punkt der Einheitskugel über geografischer Breite/Länge. */
export function surfaceVector(latitude: number, longitude: number): Vec3 {
  const la = latitude * RAD;
  const lo = longitude * RAD;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}

export function skyDirection(h: HorizontalCoords, loc: GeoLocation): Vec3 {
  const la = loc.latitude * RAD;
  const lo = loc.longitude * RAD;
  const up = surfaceVector(loc.latitude, loc.longitude);
  const east: Vec3 = [Math.cos(lo), 0, -Math.sin(lo)];
  const north: Vec3 = [-Math.sin(la) * Math.sin(lo), Math.cos(la), -Math.sin(la) * Math.cos(lo)];
  const u = Math.sin(h.elevation * RAD);
  const e = Math.cos(h.elevation * RAD) * Math.sin(h.azimuth * RAD);
  const n = Math.cos(h.elevation * RAD) * Math.cos(h.azimuth * RAD);
  return [0, 1, 2].map(i => u * up[i] + e * east[i] + n * north[i]) as Vec3;
}
