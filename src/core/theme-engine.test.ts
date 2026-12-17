import { describe, it, expect } from 'vitest';
import { paletteForElevation, zoneForElevation, type Palette } from './theme-engine';
import { sunPosition } from './astro-engine';

/** Kontrastverhältnis nach WCAG 2.1 (Duplikat der internen Formel für den Test). */
function contrast(a: string, b: string): number {
  const lum = (h: string): number => {
    const parts = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const lin = (c: number): number => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    const [r, g, bl] = parts;
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
  };
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe('paletteForElevation — Lesbarkeit über den ganzen Tageslauf', () => {
  // Von hoch am Himmel bis tiefe Nacht, in feinen Schritten durch die Dämmerung.
  const elevations = [45, 12, 6, 4, 2, 1, 0, -1, -2, -4, -6, -12, -18, -45];

  it('Fließtext bleibt bei jeder Sonnenhöhe gut lesbar (>= AA)', () => {
    for (const el of elevations) {
      const { palette } = paletteForElevation(el);
      expect(contrast(palette.text, palette.bg), `text@${el}°`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('Text auf Akzentflächen bleibt lesbar', () => {
    for (const el of elevations) {
      const { palette } = paletteForElevation(el);
      expect(contrast(palette.onAccent, palette.accent), `onAccent@${el}°`).toBeGreaterThanOrEqual(
        3
      );
    }
  });

  it('Tag- und Nacht-Extreme behalten ihre Basisfarben', () => {
    expect(paletteForElevation(45).palette.text).toBe('#0B0C0E');
    expect(paletteForElevation(-45).palette.text).toBe('#F2F3F5');
  });

  it('nightness läuft monoton von Tag (0) nach Nacht (1)', () => {
    expect(paletteForElevation(20).nightness).toBe(0);
    expect(paletteForElevation(0).nightness).toBeCloseTo(0.5, 5);
    expect(paletteForElevation(-20).nightness).toBe(1);
  });

  it('zoneForElevation trifft die Dämmerungszonen', () => {
    expect(zoneForElevation(30).id).toBe('day');
    expect(zoneForElevation(2).id).toBe('goldenHour');
    expect(zoneForElevation(-3).id).toBe('civil');
    expect(zoneForElevation(-30).id).toBe('night');
  });
});

/** Mischung wie im Code (sRGB linear in t). */
function mix(a: string, b: string, t: number): string {
  const p = (h: string, i: number): number => parseInt(h.slice(i, i + 2), 16);
  const c = (i: number): string =>
    Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)
      .toString(16)
      .padStart(2, '0');
  return `#${c(1)}${c(3)}${c(5)}`;
}

/** Stützstellen des sichtbaren Verlaufs top→bottom. */
function skyStops(sky: { top: string; bottom: string }): string[] {
  return [0, 0.25, 0.5, 0.75, 1].map(t => mix(sky.top, sky.bottom, t));
}

/** Alle Kontrastpaare einer Palette; liefert Verstöße als Text. */
function violations(el: number): string[] {
  const { palette: p, sky } = paletteForElevation(el);
  const grounds = [p.bg, ...skyStops(sky), p.surface];
  const out: string[] = [];
  const check = (name: keyof Palette, fg: string, bgs: string[], min: number): void => {
    for (const bg of bgs) {
      const c = contrast(fg, bg);
      if (c < min) out.push(`${name}@${el.toFixed(1)}° ${fg} auf ${bg}: ${c.toFixed(2)} < ${min}`);
    }
  };
  check('text', p.text, grounds, 4.5);
  check('textDim', p.textDim, grounds, 4.5);
  check('accent', p.accent, grounds, 4.5);
  check('good', p.good, [p.bg, p.surface], 4.5);
  check('fair', p.fair, [p.bg, p.surface], 4.5);
  check('secondary', p.secondary, [p.bg, ...skyStops(sky)], 3);
  check('onAccent', p.onAccent, [p.accent], 4.5);
  return out;
}

describe('Kontrast über 24 Stunden', () => {
  it('jede Sonnenhöhe −90..90° in 0,5°-Schritten', () => {
    const bad: string[] = [];
    for (let el = -90; el <= 90; el += 0.5) bad.push(...violations(el));
    expect(bad.slice(0, 5)).toEqual([]);
  });

  const cases: [string, { latitude: number; longitude: number }, string][] = [
    ['Berlin 21.06.', { latitude: 52.52, longitude: 13.405 }, '2026-06-21'],
    ['Berlin 21.12.', { latitude: 52.52, longitude: 13.405 }, '2026-12-21'],
    ['Berlin 20.03.', { latitude: 52.52, longitude: 13.405 }, '2026-03-20'],
    ['Tromsø 21.06.', { latitude: 69.65, longitude: 18.96 }, '2026-06-21'],
  ];
  for (const [name, loc, day] of cases) {
    it(`echter Tageslauf ${name}`, () => {
      const bad: string[] = [];
      for (let m = 0; m < 1440; m++) {
        const d = new Date(Date.parse(`${day}T00:00:00Z`) + m * 60_000);
        bad.push(...violations(sunPosition(d, loc).elevation));
      }
      expect(bad.slice(0, 5)).toEqual([]);
    });
  }
});
