/**
 * Mondscheibe als SVG: beleuchteter Teil mit Terminator-Ellipse.
 * `ageFraction` 0..1 im synodischen Zyklus (0 = Neumond, 0.5 = Vollmond).
 * `flip` spiegelt die Scheibe (Südhalbkugel sieht den Mond gedreht).
 */

const R = 10;
const C = 12;

export function moonDiscSvg(ageFraction: number, flip: boolean): string {
  const f = ageFraction < 0.5 ? ageFraction : 1 - ageFraction;
  const mirrored = ageFraction >= 0.5 !== flip;
  const rx = Math.abs(Math.cos(2 * Math.PI * f)) * R;
  const crescent = f < 0.25;
  const lit =
    f < 0.01
      ? ''
      : f > 0.49
        ? `<circle class="moon-disc__lit" cx="${C}" cy="${C}" r="${R}"/>`
        : `<path class="moon-disc__lit" d="M${C} ${C - R}A${R} ${R} 0 0 1 ${C} ${C + R}A${rx.toFixed(2)} ${R} 0 0 ${crescent ? 0 : 1} ${C} ${C - R}Z"${mirrored ? ` transform="translate(24 0) scale(-1 1)"` : ''}/>`;
  return `<svg class="moon-disc" viewBox="0 0 24 24" aria-hidden="true"><circle class="moon-disc__dark" cx="${C}" cy="${C}" r="${R}"/>${lit}</svg>`;
}
