/**
 * moon-sphere — der Mond in seiner heutigen Gestalt als beleuchtete Kugel (three.js).
 *
 * Die Phase entsteht nicht aus einer gezeichneten Sichel, sondern aus dem Licht: Eine Kugel mit
 * den großen Maria und Strahlenkratern an ihren wahren Stellen, beschienen aus der Richtung der
 * Sonne. Die Oberfläche wird beim Start gezeichnet, es wird kein Bild geladen (offline).
 */

import {
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';
import { View3D } from './scene';

const W = 1024;
const H = 512;

/** Maria: Breite, Länge (Ost positiv), Halbachsen in Grad, Deckkraft. */
const MARIA: [number, number, number, number, number][] = [
  [33, -16, 19, 17, 0.62], // Imbrium
  [28, 17, 11, 10, 0.62], // Serenitatis
  [8, 31, 14, 10, 0.66], // Tranquillitatis
  [17, 59, 8, 6, 0.7], // Crisium
  [-8, 51, 9, 13, 0.55], // Fecunditatis
  [-15, 35, 6, 6, 0.55], // Nectaris
  [-24, -39, 7, 7, 0.62], // Humorum
  [-21, -17, 12, 10, 0.5], // Nubium
  [-10, -23, 7, 6, 0.5], // Cognitum
  [18, -57, 17, 26, 0.55], // Oceanus Procellarum
  [2, -42, 14, 12, 0.45], // Insularum
  [57, 0, 34, 4, 0.42], // Frigoris
  [13, 4, 5, 4, 0.5], // Vaporum
];

/** Strahlenkrater: Breite, Länge, Radius in Grad, Strahlenlänge in Grad. */
const RAYS: [number, number, number, number][] = [
  [-43, -11, 2.2, 34], // Tycho
  [10, -20, 2.4, 13], // Copernicus
  [8, -38, 1.4, 9], // Kepler
  [24, -47, 1.3, 7], // Aristarchus
];

/** Reproduzierbarer Zufall, damit der Mond bei jedem Start gleich aussieht. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function surface(): { map: CanvasTexture; bump: CanvasTexture } {
  const make = (fill: string): CanvasRenderingContext2D => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d') as CanvasRenderingContext2D;
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, W, H);
    return ctx;
  };
  const map = make('#c4c5c8');
  const bump = make('#808080');
  const rnd = random(769);
  const x = (lon: number): number => ((lon + 180) / 360) * W;
  const y = (lat: number): number => ((90 - lat) / 180) * H;
  const deg = H / 180;

  const blob = (
    ctx: CanvasRenderingContext2D,
    lat: number,
    lon: number,
    rx: number,
    ry: number,
    stops: [number, string][]
  ): void => {
    ctx.save();
    ctx.translate(x(lon), y(lat));
    // Plattkarte: in hohen Breiten in der Länge strecken.
    ctx.scale((rx * deg) / Math.max(0.25, Math.cos((lat * Math.PI) / 180)), ry * deg);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  };

  // Hochland: feine Fleckung.
  for (let i = 0; i < 2600; i++) {
    const v = rnd() > 0.5 ? 255 : 60;
    const r = 0.8 + rnd() * 5;
    blob(map, Math.asin(rnd() * 2 - 1) * 57.3, rnd() * 360 - 180, r, r, [
      [0, `rgba(${v},${v},${v},0.075)`],
      [1, `rgba(${v},${v},${v},0)`],
    ]);
  }
  for (const [lat, lon, rx, ry, a] of MARIA) {
    // Mehrere versetzte Flecken ergeben einen unregelmäßigen Rand.
    for (let i = 0; i < 7; i++) {
      const k = i === 0 ? 1 : 0.45 + rnd() * 0.35;
      const dLat = i === 0 ? 0 : (rnd() - 0.5) * ry * 1.2;
      const dLon = i === 0 ? 0 : (rnd() - 0.5) * rx * 1.2;
      const o = i === 0 ? a : a * 0.45;
      blob(map, lat + dLat, lon + dLon, rx * k * 1.1, ry * k * 1.1, [
        [0, `rgba(74,77,84,${o})`],
        [0.7, `rgba(80,83,90,${o * 0.85})`],
        [1, 'rgba(90,93,100,0)'],
      ]);
    }
  }
  const crater = (lat: number, lon: number, r: number, depth: number): void => {
    blob(bump, lat, lon, r * 1.25, r * 1.25, [
      [0, `rgba(30,30,30,${depth})`],
      [0.62, `rgba(50,50,50,${depth})`],
      [0.8, `rgba(235,235,235,${depth})`],
      [1, 'rgba(128,128,128,0)'],
    ]);
    blob(map, lat, lon, r, r, [
      [0, `rgba(70,72,78,${depth * 0.28})`],
      [0.75, `rgba(80,82,88,${depth * 0.2})`],
      [0.92, `rgba(255,255,255,${depth * 0.25})`],
      [1, 'rgba(255,255,255,0)'],
    ]);
  };
  for (let i = 0; i < 900; i++) {
    const lat = Math.asin(rnd() * 2 - 1) * 57.3;
    const lon = rnd() * 360 - 180;
    const inMare = MARIA.some(
      ([la, lo, rx, ry]) => ((lat - la) / ry) ** 2 + ((lon - lo) / rx) ** 2 < 1
    );
    if (inMare && rnd() < 0.85) continue; // Maria sind jung und kraterarm
    crater(lat, lon, 0.5 + 4 * rnd() ** 5 + rnd(), 0.35 + rnd() * 0.5);
  }
  for (const [lat, lon, r, len] of RAYS) {
    for (let i = 0; i < 22; i++) {
      const a = rnd() * 2 * Math.PI;
      const l = len * (0.35 + rnd() * 0.65);
      map.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.12})`;
      map.lineWidth = 1 + rnd() * 2.5;
      map.beginPath();
      map.moveTo(x(lon), y(lat));
      map.lineTo(
        x(lon + (Math.cos(a) * l) / Math.cos((lat * Math.PI) / 180)),
        y(lat + Math.sin(a) * l)
      );
      map.stroke();
    }
    blob(map, lat, lon, r * 2, r * 2, [
      [0, 'rgba(255,255,255,0.75)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    crater(lat, lon, r, 0.9);
  }
  return { map: new CanvasTexture(map.canvas), bump: new CanvasTexture(bump.canvas) };
}

export class MoonSphere {
  private readonly view: View3D;
  private readonly light = new DirectionalLight(0xffffff, 4.2);
  private key = '';

  /** Wirft, wenn WebGL fehlt. */
  constructor(host: HTMLElement) {
    this.view = new View3D(host, 100 / 72);
    const { map, bump } = surface();
    map.anisotropy = 4;
    const moon = new Mesh(
      new SphereGeometry(1, 96, 64),
      new MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.3, roughness: 1 })
    );
    moon.rotation.y = -Math.PI / 2; // Länge 0 (Mitte der Vorderseite) zum Betrachter
    this.view.scene.add(moon, this.light, new AmbientLight(0xffffff, 0.16));
  }

  /** `elongation` in Grad; auf der Südhalbkugel steht der Mond auf dem Kopf. */
  update(elongation: number, southern: boolean): void {
    const key = `${elongation.toFixed(1)}|${southern}`;
    if (key === this.key) return;
    this.key = key;
    const e = (elongation * Math.PI) / 180;
    this.light.position.set(Math.sin(e) * 5, 0, -Math.cos(e) * 5);
    this.view.camera.rotation.z = southern ? Math.PI : 0;
    this.view.invalidate();
  }
}
