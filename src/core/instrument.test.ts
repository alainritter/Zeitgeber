import { describe, expect, it } from 'vitest';
import { dayAnchor, moonElongation, nextMoonPhases, sunPosition, sunTimes } from './astro-engine';
import { bodyStates, nextHorizonEvent } from './bodies';
import { lightBands } from './light-bands';
import { skyDirection, surfaceVector } from './sky-vector';

const DARMSTADT = { latitude: 49.87, longitude: 8.65 };
const near = (a: Date, iso: string, min: number): void =>
  expect(Math.abs(a.getTime() - Date.parse(iso)) / 60_000).toBeLessThan(min);

describe('Hauptphasen des Mondes', () => {
  it('trifft die Vollmonde und Viertel vom Dezember 2026 (USNO) auf unter eine Stunde', () => {
    const [first, full] = nextMoonPhases(new Date('2026-12-16T20:57:00Z'), 2);
    expect(first.key).toBe('moon.firstQuarter');
    near(first.at, '2026-12-17T05:43:00Z', 60);
    expect(full.key).toBe('moon.full');
    near(full.at, '2026-12-24T01:28:00Z', 60);
  });

  it('läuft über Neumond hinweg weiter', () => {
    const keys = nextMoonPhases(new Date('2026-12-25T00:00:00Z'), 4).map(p => p.key);
    expect(keys).toEqual(['moon.lastQuarter', 'moon.new', 'moon.firstQuarter', 'moon.full']);
    expect(moonElongation(nextMoonPhases(new Date('2026-12-25T00:00:00Z'), 1)[0].at)).toBeCloseTo(
      270,
      2
    );
  });
});

describe('Horizontdurchgänge', () => {
  const now = new Date('2026-12-16T20:57:00Z');

  it('liefert zum Stand passende Ereignisse', () => {
    for (const b of bodyStates(now, DARMSTADT)) {
      const ev = nextHorizonEvent(b.id, now, DARMSTADT);
      expect(ev?.kind).toBe(b.up ? 'set' : 'rise');
      expect(ev!.at.getTime()).toBeGreaterThan(now.getTime());
    }
  });

  it('Monduntergang in Darmstadt gegen Mitternacht', () => {
    near(nextHorizonEvent('moon', now, DARMSTADT)!.at, '2026-12-16T23:04:00Z', 12);
  });
});

describe('Lichtbänder', () => {
  it('decken den Tag lückenlos ab und sind symmetrisch aufgebaut', () => {
    const bands = lightBands(Date.parse('2026-12-15T23:00:00Z'), DARMSTADT);
    expect(bands.map(b => b.id)).toEqual([
      'night',
      'twilight',
      'blue',
      'golden',
      'day',
      'golden',
      'blue',
      'twilight',
      'night',
    ]);
    expect(bands[0].from).toBe(0);
    expect(bands[bands.length - 1].to).toBe(1440);
    bands.slice(1).forEach((b, i) => expect(b.from).toBe(bands[i].to));
  });

  it('kennen den Polartag', () => {
    const bands = lightBands(Date.parse('2026-06-21T00:00:00Z'), { latitude: 85, longitude: 0 });
    expect(bands).toEqual([{ id: 'day', from: 0, to: 1440 }]);
  });
});

describe('Kalendertag am Ort', () => {
  it('liefert kurz nach Mitternacht den laufenden Tag', () => {
    const now = new Date('2026-12-16T23:30:00Z'); // 17.12., 00:30 MEZ
    const t = sunTimes(dayAnchor(now, 60), DARMSTADT);
    expect(t.sunrise!.toISOString().slice(0, 10)).toBe('2026-12-17');
  });

  it('liefert abends in Los Angeles nicht den Folgetag', () => {
    const now = new Date('2026-12-17T02:00:00Z'); // 16.12., 18:00 PST
    const t = sunTimes(dayAnchor(now, -480), { latitude: 34.05, longitude: -118.24 });
    expect(t.sunrise!.toISOString().slice(0, 10)).toBe('2026-12-16');
  });
});

describe('Richtungen im erdfesten Raum', () => {
  it('Zenit zeigt vom Ort weg, Nordhorizont am Äquator zum Pol', () => {
    const zenith = skyDirection({ elevation: 90, azimuth: 0 }, DARMSTADT);
    surfaceVector(DARMSTADT.latitude, DARMSTADT.longitude).forEach((v, i) =>
      expect(zenith[i]).toBeCloseTo(v, 6)
    );
    const north = skyDirection({ elevation: 0, azimuth: 0 }, { latitude: 0, longitude: 40 });
    expect(north[1]).toBeCloseTo(1, 6);
  });

  it('ergibt für die Sonne von zwei Orten aus dieselbe Richtung', () => {
    const now = new Date('2026-06-21T12:00:00Z');
    const other = { latitude: 10, longitude: 30 };
    const a = skyDirection(sunPosition(now, DARMSTADT), DARMSTADT);
    const b = skyDirection(sunPosition(now, other), other);
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 2));
  });
});
