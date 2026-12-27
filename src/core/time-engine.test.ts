import { describe, expect, it } from 'vitest';
import { solarOffset } from './time-engine';

const offset = (iso: string, latitude: number, longitude: number, tz: string): number =>
  solarOffset(new Date(iso), { latitude, longitude }, tz).minutes;

describe('Sonnenzeit-Versatz', () => {
  it('ist positiv, wenn die Uhr der Sonne vorausgeht (Darmstadt, Winter und Sommerzeit)', () => {
    // Höchststand am 16.12.2026 um 12:21; in der Sommerzeit erst nach 13:20.
    expect(offset('2026-12-16T20:57:00Z', 49.87, 8.65, 'Europe/Berlin')).toBe(21);
    expect(offset('2026-08-01T10:00:00Z', 49.87, 8.65, 'Europe/Berlin')).toBeGreaterThan(80);
  });

  it('ist negativ, wenn die Sonne vor 12 Uhr am höchsten steht (Tokio)', () => {
    expect(offset('2026-11-03T03:00:00Z', 35.68, 139.69, 'Asia/Tokyo')).toBeLessThan(-30);
  });
});
