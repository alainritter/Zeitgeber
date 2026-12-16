/**
 * Fähigkeit `weather-sky` — Wetterhimmel als abschaltbare Hintergrundebene (Spec §28, §12).
 *
 * Ein Standbild je Wetterszene und Lichtphase (public/weather/*.webp), langsam
 * verschoben (CSS), dazu leichte Live-Effekte: Regen, Schnee und Blitz auf einem
 * Canvas, Nebel als CSS. Die Lichtphase folgt der Sonnenhöhe (core/weather-scene).
 *
 * Leicht gehalten (§8): Der Canvas läuft nur bei Regen/Schnee/Sturm, mit 30 fps,
 * gedeckeltem Pixelverhältnis und pausiert bei verstecktem Tab. Bei „Bewegung
 * reduzieren" (§13) bleibt alles statisch. Fehlt ein Bild (z. B. offline und nicht
 * im Cache), bleibt die normale Theme-Fläche stehen — nie eine leere Ansicht (§10).
 */

import {
  adaptText,
  phaseMix,
  requiredScrim,
  scrimAlpha,
  skyImage,
  starAlpha,
  type LightPhase,
  type WeatherScene,
} from '../core/weather-scene';

export interface SkyState {
  scene: WeatherScene;
  /** Sonnenhöhe in Grad. */
  elevation: number;
  gustKmh: number;
  /** Niederschlag in mm je 15 min. */
  precipMm: number;
  /** Aktuelle Palette: Scrim-Farbe und Textfarbe für den Kontrast auf dem Bild. */
  bg: string;
  text: string;
  textDim: string;
}

const FADE_MS = 2000;
const FRAME_MS = 1000 / 30;
const FX_SCENES: WeatherScene[] = ['rain', 'snow', 'storm'];
const FINE_COLS = 48;
const FINE_ROWS = 27;
/** Textbereiche, die ihre Schriftfarbe lokal nach dem Bild dahinter wählen. */
const TONE_ZONES =
  '.info-card__head, .info-card__body > *, .sky__cell, .readout__legal, .readout__solar, .offset, .offset__explain, .locbar__cell, .brand__tag, .chip, .seg__btn';

interface Stage {
  el: HTMLElement;
  imgs: Record<LightPhase, HTMLImageElement>;
  /** 16×9-Stichprobe je geladenem Bild (Hex), für den Kontrast-Scrim. */
  samples: Partial<Record<LightPhase, string[]>>;
  /** Feineres Raster (FINE_COLS×FINE_ROWS) je Bild für die lokale Schriftfarbe. */
  fine: Partial<Record<LightPhase, string[]>>;
  scene: WeatherScene;
}

interface Particle {
  x: number;
  y: number;
  v: number; // px/s
  len: number; // Regenstrich bzw. Flockenradius
  phase: number;
}

/** cols×rows-Raster des Bilds als Hex-Farben; leer, wenn Canvas nicht lesbar ist. */
function sampleImage(img: HTMLImageElement, cols: number, rows: number): string[] {
  try {
    // Stufenweise halbieren: ein direkter Sprung aufs Zielraster trifft nur wenige Quellpixel
    // und übersieht helle Stellen zwischen den Abtastpunkten.
    let src: CanvasImageSource = img;
    let w = img.naturalWidth || 1024;
    let h = img.naturalHeight || 576;
    let ctx: CanvasRenderingContext2D | null = null;
    while (true) {
      const last = w <= cols * 2 && h <= rows * 2;
      w = last ? cols : Math.ceil(w / 2);
      h = last ? rows : Math.ceil(h / 2);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      ctx = c.getContext('2d');
      if (!ctx) return [];
      ctx.drawImage(src, 0, 0, w, h);
      src = c;
      if (last) break;
    }
    const d = ctx.getImageData(0, 0, cols, rows).data;
    const out: string[] = [];
    for (let i = 0; i < d.length; i += 4) {
      out.push(`#${[d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('')}`);
    }
    return out;
  } catch {
    return [];
  }
}

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

export class WeatherSky {
  private root: HTMLElement;
  private stageHost: HTMLElement;
  private canvas: HTMLCanvasElement;
  private stars: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private stage: Stage | null = null;
  private state: SkyState | null = null;
  private scrim = 0;
  private zonePending = false;
  private particles: Particle[] = [];
  private raf: number | null = null;
  private lastFrame = 0;
  private flash = 0;
  private afterFlash = false;
  private nextFlashAt = 0;
  private reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private size = { w: 0, h: 0, dpr: 1 };

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'wsky';
    this.root.setAttribute('aria-hidden', 'true');
    this.root.hidden = true;
    this.stageHost = document.createElement('div');
    this.stageHost.className = 'wsky__stages';
    const fog = document.createElement('div');
    fog.className = 'wsky__fog';
    fog.innerHTML = '<span></span><span></span>';
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'wsky__fx';
    this.stars = document.createElement('canvas');
    this.stars.className = 'wsky__stars';
    const scrim = document.createElement('div');
    scrim.className = 'wsky__scrim';
    this.root.append(this.stageHost, fog, this.stars, this.canvas, scrim);
    parent.prepend(this.root);
    this.ctx = this.canvas.getContext('2d');

    new ResizeObserver(() => {
      this.resize();
      this.adaptZones();
    }).observe(this.root);
    // Die Spalten scrollen einzeln: Der Bereich wandert über das Bild, die Farbe muss folgen.
    document.addEventListener(
      'scroll',
      () => {
        if (this.zonePending || !this.enabled) return;
        this.zonePending = true;
        requestAnimationFrame(() => {
          this.zonePending = false;
          this.adaptZones();
        });
      },
      { capture: true, passive: true }
    );
    document.addEventListener('visibilitychange', () => this.syncLoop());
    this.reduceMotion.addEventListener('change', () => this.syncLoop());
  }

  setEnabled(on: boolean): void {
    this.root.hidden = !on;
    if (!on) {
      this.stopLoop();
      this.adaptZones();
    } else {
      this.resize();
      this.syncLoop();
    }
  }

  get enabled(): boolean {
    return !this.root.hidden;
  }

  /** Neuen Zustand übernehmen; billig genug für einen Aufruf pro Sekunde. */
  update(next: SkyState): void {
    if (!this.enabled) return;
    const sceneChanged = this.state?.scene !== next.scene;
    // Dichte von Regen/Schnee folgt dem Niederschlag in groben Stufen, nicht nur dem Szenenwechsel.
    const densityChanged =
      Math.round((this.state?.precipMm ?? 0) * 2) !== Math.round(next.precipMm * 2);
    this.state = next;
    if (sceneChanged || !this.stage) this.swapStage(next.scene);
    this.applyMix(next);
    this.root.dataset.scene = next.scene;
    this.root.style.setProperty('--wsky-drift', `${next.gustKmh > 40 ? 45 : 90}s`);
    if (sceneChanged || densityChanged) this.buildParticles();
    this.syncLoop();
  }

  // --- Bilder ---------------------------------------------------------------

  private swapStage(scene: WeatherScene): void {
    const el = document.createElement('div');
    el.className = 'wsky__stage';
    const imgs = {} as Record<LightPhase, HTMLImageElement>;
    const samples: Stage['samples'] = {};
    const fine: Stage['fine'] = {};
    for (const phase of ['day', 'twilight', 'night'] as LightPhase[]) {
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.style.opacity = '0';
      // Fehlt das Bild, bleibt die Ebene leer und die Theme-Fläche scheint durch (§10).
      img.addEventListener('error', () => img.remove());
      img.addEventListener('load', () => {
        samples[phase] = sampleImage(img, 16, 9);
        fine[phase] = sampleImage(img, FINE_COLS, FINE_ROWS);
        this.adaptZones();
      });
      img.src = `${import.meta.env.BASE_URL}${skyImage(scene, phase)}`;
      imgs[phase] = img;
      el.appendChild(img);
    }
    el.style.opacity = '0';
    this.stageHost.appendChild(el);
    const old = this.stage;
    this.stage = { el, imgs, samples, fine, scene };
    // Zwei Frames später einblenden, damit die Transition anspringt.
    requestAnimationFrame(() => requestAnimationFrame(() => (el.style.opacity = '1')));
    if (old) window.setTimeout(() => old.el.remove(), FADE_MS + 200);
  }

  private applyMix(state: SkyState): void {
    if (!this.stage) return;
    const mix = phaseMix(state.elevation);
    const { from, to, t } = mix;
    // Designter Scrim ist die Untergrenze; sichtbare Bilder können mehr verlangen,
    // damit der Text auf ihrem hellsten/dunkelsten Pixel AA erreicht.
    let scrim = scrimAlpha(mix, this.stage.scene);
    for (const phase of [from, to]) {
      const px = this.stage.samples[phase];
      if (px && px.length > 0 && (phase === from ? 1 - t : t) > 0) {
        scrim = Math.max(scrim, requiredScrim(px, state.bg, state.text));
      }
    }
    this.root.style.setProperty('--wsky-scrim', scrim.toFixed(3));
    this.scrim = scrim;
    this.adaptZones();
    this.root.style.setProperty('--wsky-stars', starAlpha(mix, this.stage.scene).toFixed(3));
    for (const [phase, img] of Object.entries(this.stage.imgs) as [
      LightPhase,
      HTMLImageElement,
    ][]) {
      let o = 0;
      if (from === to) o = phase === from ? 1 : 0;
      else if (phase === from) o = 1 - t;
      else if (phase === to) o = t;
      const s = o.toFixed(3);
      if (img.style.opacity !== s) img.style.opacity = s;
      // Unsichtbare Phasenbilder nicht mitanimieren (Akku, §8).
      img.style.animationPlayState = o > 0 ? 'running' : 'paused';
    }
  }

  /**
   * Schriftfarbe je Textbereich nach dem Bild dahinter: Die Zellen des feinen Rasters unter dem
   * Bereich (Cover-Abbildung, eine Zelle Rand für die Drift) bestimmen, ob `--text` und
   * `--text-dim` dort dunkler oder heller werden müssen, damit sie AA erreichen. Ein globaler Wert
   * kann das nicht leisten: Auf einem Foto mit Wolken und Blau liegt kein Grau überall über 4,5.
   * Aufrufen nach jedem Render (Karten werden neu gebaut), bei Scroll und Größenänderung.
   */
  adaptZones(): void {
    const st = this.state;
    const stage = this.stage;
    const zones = document.querySelectorAll<HTMLElement>(TONE_ZONES);
    const rr = this.root.getBoundingClientRect();
    const mix = st ? phaseMix(st.elevation) : null;
    const grids: string[][] = [];
    if (this.enabled && st && stage && mix && rr.width > 0 && rr.height > 0) {
      for (const phase of [mix.from, mix.to]) {
        const g = stage.fine[phase];
        if (g && g.length === FINE_COLS * FINE_ROWS && (phase === mix.from ? 1 - mix.t : mix.t) > 0)
          grids.push(g);
      }
    }
    if (grids.length === 0 || !st) {
      for (const el of zones) {
        el.style.removeProperty('--text');
        el.style.removeProperty('--text-dim');
        delete el.dataset.tone;
      }
      return;
    }
    // object-fit: cover — Bild füllt die Ebene, Überstand mittig beschnitten.
    const iw = 16;
    const ih = 9;
    const k = Math.max(rr.width / iw, rr.height / ih);
    const offX = (rr.width - iw * k) / 2;
    const offY = (rr.height - ih * k) / 2;
    const toCol = (x: number): number =>
      Math.min(
        FINE_COLS - 1,
        Math.max(0, Math.floor(((x - rr.left - offX) / (iw * k)) * FINE_COLS))
      );
    const toRow = (y: number): number =>
      Math.min(
        FINE_ROWS - 1,
        Math.max(0, Math.floor(((y - rr.top - offY) / (ih * k)) * FINE_ROWS))
      );
    for (const el of zones) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom < rr.top || r.top > rr.bottom) continue;
      const c0 = Math.max(0, toCol(r.left) - 1);
      const c1 = Math.min(FINE_COLS - 1, toCol(r.right) + 1);
      const r0 = Math.max(0, toRow(r.top) - 1);
      const r1 = Math.min(FINE_ROWS - 1, toRow(r.bottom) + 1);
      const px: string[] = [];
      for (const g of grids)
        for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) px.push(g[y * FINE_COLS + x]);
      // Ohne Übergang: Die Karten werden jede Sekunde neu gebaut, die globale Farb-Transition
      // (styles.css, `body *`) ließe sie sonst von der Palettenfarbe zur lokalen überblenden.
      el.dataset.tone = '';
      const text = adaptText(px, st.bg, this.scrim, st.text, 7);
      const dim = adaptText(px, st.bg, this.scrim, st.textDim, 4.5);
      if (text === st.text) el.style.removeProperty('--text');
      else el.style.setProperty('--text', text);
      if (dim === st.textDim) el.style.removeProperty('--text-dim');
      else el.style.setProperty('--text-dim', dim);
    }
  }

  // --- Effekte --------------------------------------------------------------

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    this.size = { w, h, dpr };
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.drawStars();
    if (this.state) this.buildParticles();
  }

  /** Statisches Sternenfeld, einmal gezeichnet (kein Loop); Sichtbarkeit und Funkeln regelt CSS. */
  private drawStars(): void {
    const { w, h } = this.size;
    const dpr = this.size.dpr;
    this.stars.width = Math.round(w * dpr);
    this.stars.height = Math.round(h * dpr);
    const ctx = this.stars.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / 2500);
    for (let i = 0; i < n; i++) {
      const big = Math.random() < 0.08;
      ctx.fillStyle = `rgba(255,255,255,${big ? 1 : rand(0.45, 0.9).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(rand(0, w), rand(0, h), big ? rand(1.4, 2) : rand(0.5, 1.1), 0, 6.2832);
      ctx.fill();
    }
  }

  private buildParticles(): void {
    this.particles = [];
    const s = this.state;
    if (!s || !FX_SCENES.includes(s.scene)) return;
    const area = this.size.w * this.size.h;
    const intensity = s.scene === 'storm' ? 3 : Math.min(Math.max(s.precipMm, 0.2), 3);
    if (s.scene === 'snow') {
      const n = Math.round((area / 5000) * Math.min(Math.max(s.precipMm * 4, 1.5), 4));
      for (let i = 0; i < n; i++) {
        this.particles.push({
          x: rand(0, this.size.w),
          y: rand(0, this.size.h),
          v: rand(40, 90),
          len: rand(1, 3),
          phase: rand(0, 6.28),
        });
      }
      return;
    }
    const n = Math.round((area / 9000) * (1 + intensity * 1.2));
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: rand(0, this.size.w),
        y: rand(0, this.size.h),
        v: rand(700, 1100),
        len: rand(10, 22),
        phase: 0,
      });
    }
  }

  private active(): boolean {
    return (
      this.enabled &&
      !document.hidden &&
      !this.reduceMotion.matches &&
      !!this.state &&
      FX_SCENES.includes(this.state.scene) &&
      this.size.w > 0
    );
  }

  private syncLoop(): void {
    if (this.active()) {
      if (this.raf == null) {
        this.lastFrame = 0;
        this.raf = requestAnimationFrame(t => this.frame(t));
      }
    } else {
      this.stopLoop();
    }
  }

  private stopLoop(): void {
    if (this.raf != null) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private frame(now: number): void {
    this.raf = requestAnimationFrame(t => this.frame(t));
    if (now - this.lastFrame < FRAME_MS) return;
    const dt = this.lastFrame ? Math.min((now - this.lastFrame) / 1000, 0.1) : FRAME_MS / 1000;
    this.lastFrame = now;
    const s = this.state;
    const ctx = this.ctx;
    if (!s || !ctx) return;
    const { w, h, dpr } = this.size;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Wind neigt den Regen (bis ca. 35°); Schnee driftet seitlich.
    const slant = Math.min(s.gustKmh / 60, 1) * 0.6;
    if (s.scene === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (const p of this.particles) {
        p.y += p.v * dt;
        p.x += Math.sin(now / 1500 + p.phase) * 20 * dt + slant * 60 * dt;
        if (p.y > h) ((p.y = -4), (p.x = rand(0, w)));
        if (p.x > w) p.x = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.len, 0, 6.2832);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(205,218,238,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const p of this.particles) {
        p.y += p.v * dt;
        p.x += p.v * slant * dt;
        if (p.y > h || p.x > w) ((p.y = -p.len), (p.x = rand(-h * slant, w)));
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.len * slant, p.y - p.len);
      }
      ctx.stroke();
    }

    if (s.scene === 'storm') this.drawLightning(ctx, now, dt);
  }

  /** Blitz: Aufhellung der ganzen Fläche, alle 8–20 s, kurz doppelt. */
  private drawLightning(ctx: CanvasRenderingContext2D, now: number, dt: number): void {
    if (this.nextFlashAt === 0) this.nextFlashAt = now + rand(8000, 20000);
    if (now >= this.nextFlashAt) {
      this.flash = 0.55;
      this.afterFlash = true;
      this.nextFlashAt = now + rand(8000, 20000);
    }
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(235,240,255,${this.flash.toFixed(3)})`;
      ctx.fillRect(0, 0, this.size.w, this.size.h);
      this.flash *= Math.pow(0.001, dt); // klingt in ~0,3 s ab
      if (this.flash < 0.12 && this.afterFlash && Math.random() < 0.3) {
        this.flash = 0.4; // genau ein Nachblitz
        this.afterFlash = false;
      }
    }
  }
}
