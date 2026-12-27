/**
 * Ansicht `dial` — das 24-Stunden-Instrument, Kern der Anwendung (Spec §22).
 *
 * Von außen nach innen:
 *  · Lünette mit Umschrift (Zeitzone, Koordinaten, Ort, Datum)
 *  · gesetzliche Skala, 12 Uhr oben, 5-Minuten-Teilung
 *  · Lichtring nach Sonnenhöhe (Tag, goldene/blaue Stunde, Dämmerung)
 *  · Sonnenzeit-Skala im Akzent, um den Versatz verdreht (§2)
 *  · Bogen von jetzt bis zum nächsten Lichtwechsel
 *  · Mitte: Platz für die Standort-Kugel (globe.ts), siehe DIAL_CENTER
 *
 * Reine Funktion von Zustand zu Bild, nicht an den Lebenszyklus gekoppelt — Voraussetzung für
 * Widgets und Wandmodus (§25). Farben als Hex statt CSS-Variablen, damit der Export (share.ts)
 * dasselbe Bild ergibt.
 */

import type { SunTimes } from '../core/astro-engine';
import type { DialOverlay } from '../core/dial-overlay';
import type { LightBand } from '../core/light-bands';
import { mixHex, type Palette } from '../core/theme-engine';
import type { Translator } from '../i18n';
import { escapeHtml } from './html';

const C = 420;
const VIEW = { min: -10, size: 860 };
const R_CENTER = 205;
/** Quadrat für die Kugel, als Anteil der Bildkante (HTML-Ebene und Export). */
export const DIAL_CENTER = {
  offset: (C - R_CENTER - VIEW.min) / VIEW.size,
  size: (2 * R_CENTER) / VIEW.size,
};

const R_TICKS = 382;
const R_NUMBERS = 316;
const R_LIGHT = 288;
const R_SOLAR = 262;
const R_OVERLAY = 246;
const R_SLEEP = 222;
const R_NEXT = 210;

export interface DialState {
  time: Date;
  tzOffsetMinutes: number;
  /** Kurzname der Zeitzone, z. B. „MEZ · UTC+1“. */
  zone: string;
  place: string;
  dateLabel: string;
  coordinates: string;
  /** false auf Zeitreise: dann steht am Zeiger nur die Uhrzeit. */
  live: boolean;
  /** Sonnenzeiten des Kalendertags am Ort. */
  times: SunTimes;
  bands: LightBand[];
  /** Gesetzliche minus Sonnenzeit, Minuten. */
  offsetMinutes: number;
  nextLight: Date | null;
  palette: Palette;
  a11yLabel: string;
  t: Translator;
  /** Persönlicher Rhythmus (§26.4), wenn Chronobiologie aktiv. */
  chrono?: { idealOnsetMin: number; idealWakeMin: number; msfScMin: number } | null;
  /** Angeheftetes Modul-Overlay (Bögen/Marker), wenn eines gewählt ist. */
  overlay?: DialOverlay | null;
}

/** Punkt auf Kreis; Winkel in Grad, 0 = oben, im Uhrzeigersinn. */
function polar(r: number, angleDeg: number): [string, string] {
  const a = (angleDeg - 90) * (Math.PI / 180);
  return [(C + r * Math.cos(a)).toFixed(1), (C + r * Math.sin(a)).toFixed(1)];
}

/** Bogen im Uhrzeigersinn von a0 nach a1. */
function arc(r: number, a0: number, a1: number): string {
  const span = Math.min(a1 - a0, 359.9);
  const [x0, y0] = polar(r, a0);
  const [x1, y1] = polar(r, a0 + span);
  return `M${x0} ${y0}A${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

/** Tagesstunde → Winkel: 12:00 oben, im Uhrzeigersinn über 24 h. */
const hourToAngle = (h: number): number => ((h - 12) / 24) * 360;

export function renderDial(state: DialState): SVGElement {
  const { palette: p, tzOffsetMinutes: tz, times, t } = state;
  const faint = mixHex(p.textDim, p.bg, 0.3);
  const hair = mixHex(p.textDim, p.bg, 0.72);

  const hourOf = (d: Date): number => ((((d.getTime() + tz * 60_000) / 3_600_000) % 24) + 24) % 24;
  const angleOf = (d: Date): number => hourToAngle(hourOf(d));
  const clock = (d: Date): string => {
    const m = Math.floor(hourOf(d) * 60 + 1e-6);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };

  const out: string[] = [];
  const ring = (r: number, color: string, extra = ''): void =>
    void out.push(`<circle cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${color}" ${extra}/>`);
  const tick = (r0: number, r1: number, a: number, color: string, w: number, extra = ''): void => {
    const [x0, y0] = polar(r0, a);
    const [x1, y1] = polar(r1, a);
    out.push(
      `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${color}" stroke-width="${w}" ${extra}/>`
    );
  };
  const text = (
    r: number,
    a: number,
    content: string,
    size: number,
    color: string,
    extra = ''
  ): void => {
    const [x, y] = polar(r, a);
    out.push(
      `<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle" font-size="${size}" fill="${color}" ${extra}>${content}</text>`
    );
  };
  /** Rand in Grundfarbe, damit Schrift über Linien lesbar bleibt. */
  const halo = `paint-order="stroke" stroke="${p.bg}" stroke-width="5" stroke-linejoin="round"`;
  const hint = (name: string, content: string): string =>
    `<g class="dial__hint" data-name="${escapeHtml(name)}"><title>${escapeHtml(name)}</title>${content}</g>`;

  // --- Lünette ------------------------------------------------------------
  ring(414, hair, 'stroke-dasharray="1 3"');
  for (const a of [45, 135, 225, 315]) tick(404, 426, a, p.text, 1.5);
  for (const a of [84, 264])
    out.push(`<path d="${arc(410, a, a + 12)}" fill="none" stroke="${p.text}" stroke-width="4"/>`);
  const curved = (id: string, content: string): string =>
    `<text font-size="11" letter-spacing="3.4" fill="${faint}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${escapeHtml(content)}</textPath></text>`;
  out.push(
    `<defs><path id="dial-top" d="M28 350.9A398 398 0 0 1 812 350.9"/><path id="dial-bottom" d="M17.2 491A409 409 0 0 0 822.8 491"/></defs>`,
    curved(
      'dial-top',
      `${t('dial.legalTime')} · ${state.zone} · ${state.coordinates}`.toUpperCase()
    ),
    curved('dial-bottom', `${state.place} · ${state.dateLabel}`.toUpperCase())
  );

  // --- Gesetzliche Skala --------------------------------------------------
  ring(R_TICKS, hair);
  for (let i = 0; i < 288; i++) {
    const quarter = i % 3 === 0;
    tick(
      R_TICKS - (quarter ? 10 : 6),
      R_TICKS,
      i * 1.25,
      quarter ? p.textDim : faint,
      quarter ? 1 : 0.8
    );
  }
  for (let i = 0; i < 96; i++) {
    const a = i * 3.75;
    if (i % 24 === 0) tick(330, 362, a, p.text, 2.2);
    else if (i % 4 === 0) tick(338, 356, a, p.text, 1.2);
    else tick(344, 352, a, faint, 1);
  }
  for (let h = 0; h < 24; h++) {
    const major = h % 6 === 0;
    text(
      R_NUMBERS,
      hourToAngle(h),
      String(h).padStart(2, '0'),
      major ? 17 : 12.5,
      major ? p.text : p.textDim,
      `class="dial__num${major ? ' dial__num--major' : ''}"`
    );
  }

  // --- Lichtring ----------------------------------------------------------
  ring(R_LIGHT, hair);
  const bandStyle: Record<string, string> = {
    day: `stroke="${p.text}"`,
    golden: `stroke="${p.textDim}"`,
    blue: `stroke="${p.accent}" stroke-opacity="0.6"`,
    twilight: `stroke="${faint}" stroke-dasharray="2 5"`,
  };
  for (const b of state.bands) {
    if (b.id === 'night') continue;
    const d = arc(R_LIGHT, hourToAngle(b.from / 60), hourToAngle(b.to / 60));
    out.push(
      hint(
        t(`band.${b.id}`),
        `<path d="${d}" fill="none" stroke-width="16" ${bandStyle[b.id]}/><path d="${d}" fill="none" stroke="transparent" stroke-width="22"/>`
      )
    );
  }

  // --- Sonnenzeit-Skala, um den Versatz verdreht --------------------------
  const shift = state.offsetMinutes * 0.25;
  ring(R_SOLAR, hair);
  for (let h = 0; h < 24; h++) {
    const major = h % 6 === 0;
    const a = hourToAngle(h) + shift;
    tick(R_SOLAR - (major ? 9 : 4), R_SOLAR, a, p.accent, major ? 1.6 : 1);
    if (major) text(236, a, String(h).padStart(2, '0'), 12, p.accent, `class="dial__num"`);
  }
  if (Math.abs(state.offsetMinutes) >= 2) {
    // Bogen vom gesetzlichen Mittag zum Sonnenhöchststand, Pfeil in Richtung der Sonne.
    const [from, to] = shift > 0 ? [0, shift] : [shift, 0];
    const dir = Math.sign(shift);
    const [tx, ty] = polar(270, shift);
    out.push(
      hint(
        t('dial.solarNoon', { time: clock(times.solarNoon) }),
        `<path d="${arc(270, from, to)}" fill="none" stroke="${p.accent}" stroke-width="4"/>` +
          `<path d="M0 0L${-dir * 14} -8V8Z" transform="translate(${tx} ${ty}) rotate(${shift.toFixed(1)})" fill="${p.accent}"/>`
      )
    );
    text(
      333,
      dir * 3.6,
      `Δ ${Math.abs(state.offsetMinutes)} MIN`,
      11.5,
      p.accent,
      `class="dial__num" ${halo} style="text-anchor:${dir > 0 ? 'start' : 'end'}"`
    );
  }

  // --- Auf- und Untergang -------------------------------------------------
  for (const [at, key] of [
    [times.sunrise, 'dial.sunrise'],
    [times.sunset, 'dial.sunset'],
  ] as const) {
    if (!at) continue;
    const a = angleOf(at);
    const left = a < 0;
    const [x, y] = polar(276, a);
    const [lx, ly] = polar(226, a);
    tick(R_NEXT, 276, a, p.textDim, 1, 'stroke-dasharray="3 3"');
    out.push(
      hint(
        `${t(key)} ${clock(at)}`,
        `<circle cx="${x}" cy="${y}" r="4" fill="${p.text}"/><text x="${lx}" y="${ly}" dy="-6" text-anchor="${left ? 'end' : 'start'}" transform="rotate(${(left ? a + 90 : a - 90).toFixed(1)} ${lx} ${ly})" font-size="11.5" fill="${p.textDim}" class="dial__num" ${halo}>${clock(at)}</text>`
      )
    );
  }

  // --- Angeheftetes Modul: Bögen (Zeitfenster) und Marker (Zeitpunkte) -----
  for (const o of state.overlay?.arcs ?? []) {
    if (!o.from || !o.to) continue;
    const a0 = angleOf(o.from);
    let a1 = angleOf(o.to);
    if (a1 <= a0) a1 += 360; // Fenster über Mitternacht
    out.push(
      hint(
        t(o.labelKey),
        `<path d="${arc(R_OVERLAY, a0, a1)}" fill="none" stroke="${o.color}" stroke-width="6"/>`
      )
    );
  }
  for (const m of state.overlay?.markers ?? []) {
    if (!m.at) continue;
    const [x, y] = polar(R_OVERLAY, angleOf(m.at));
    const look = m.hollow
      ? `fill="${p.bg}" stroke="${m.color}" stroke-width="2.5"`
      : `fill="${m.color}"`;
    out.push(hint(t(m.labelKey), `<circle cx="${x}" cy="${y}" r="6" ${look}/>`));
  }

  // --- Persönlicher Rhythmus (§26.4) ---------------------------------------
  ring(R_SLEEP, faint, 'stroke-dasharray="1 7"');
  if (state.chrono) {
    const a0 = hourToAngle(state.chrono.idealOnsetMin / 60);
    let a1 = hourToAngle(state.chrono.idealWakeMin / 60);
    if (a1 <= a0) a1 += 360;
    const [x, y] = polar(R_SLEEP, hourToAngle(state.chrono.msfScMin / 60));
    out.push(
      hint(
        t('dial.sleepWindow'),
        `<path d="${arc(R_SLEEP, a0, a1)}" fill="none" stroke="${p.secondary}" stroke-width="9" stroke-opacity="0.6"/><circle cx="${x}" cy="${y}" r="5" fill="${p.secondary}"/>`
      )
    );
  }

  // --- Jetzt, mit Bogen bis zum nächsten Lichtwechsel ----------------------
  const now = angleOf(state.time);
  if (state.nextLight) {
    let to = angleOf(state.nextLight);
    if (to <= now) to += 360;
    const [x, y] = polar(R_NEXT, to);
    out.push(
      hint(
        t('dial.nextLight', { time: clock(state.nextLight) }),
        `<path d="${arc(R_NEXT, now, to)}" fill="none" stroke="${p.text}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="${p.bg}" stroke="${p.text}" stroke-width="2"/>`
      )
    );
  }
  tick(R_NEXT, 302, now, p.text, 2);
  const [dx, dy] = polar(302, now);
  const [mx, my] = polar(R_LIGHT, now);
  out.push(
    `<circle cx="${dx}" cy="${dy}" r="6" fill="${p.text}"/>`,
    `<circle cx="${mx}" cy="${my}" r="13" fill="${p.bg}" stroke="${p.accent}" stroke-width="2"/><circle cx="${mx}" cy="${my}" r="3.5" fill="${p.accent}"/>`
  );
  const sideways = Math.sin((now * Math.PI) / 180);
  const anchor = Math.abs(sideways) < 0.25 ? 'middle' : sideways > 0 ? 'start' : 'end';
  text(
    364,
    now,
    state.live ? `${t('time.now').toUpperCase()} ${clock(state.time)}` : clock(state.time),
    12.5,
    p.text,
    `class="dial__num dial__now" letter-spacing="1.5" ${halo} style="text-anchor:${anchor}"`
  );

  const host = document.createElement('div');
  host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.min} ${VIEW.min} ${VIEW.size} ${VIEW.size}" width="100%" height="100%" role="img" class="dial" font-family="'Martian Mono', monospace" aria-label="${escapeHtml(state.a11yLabel)}">${out.join('')}</svg>`;
  return host.firstElementChild as SVGElement;
}
