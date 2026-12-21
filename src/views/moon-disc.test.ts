import { describe, expect, it } from 'vitest';
import { moonDiscSvg } from './moon-disc';

describe('moonDiscSvg', () => {
  it('Neumond: keine beleuchtete Fläche', () => {
    expect(moonDiscSvg(0, false)).not.toContain('moon-disc__lit');
  });
  it('Vollmond: volle Kreisfläche', () => {
    expect(moonDiscSvg(0.5, false)).toContain('<circle class="moon-disc__lit"');
  });
  it('Zunehmende Sichel rechts, abnehmende gespiegelt', () => {
    expect(moonDiscSvg(0.1, false)).not.toContain('scale(-1 1)');
    expect(moonDiscSvg(0.9, false)).toContain('scale(-1 1)');
  });
  it('Südhalbkugel spiegelt', () => {
    expect(moonDiscSvg(0.1, true)).toContain('scale(-1 1)');
  });
  it('Sichel krümmt gegen, Gibbous mit dem Halbkreis', () => {
    expect(moonDiscSvg(0.1, false)).toMatch(/ 0 0 0 12 2Z/);
    expect(moonDiscSvg(0.4, false)).toMatch(/ 0 0 1 12 2Z/);
  });
});
