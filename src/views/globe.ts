/**
 * globe — Ansicht `globe`: Standort-Kugel, Startansicht der App (three.js).
 *
 * Punktraster-Erde mit Tag-Nacht-Grenze; Sonne, Mond und Planeten stehen in ihrer wahren Richtung
 * um die Erde. Ziehen dreht die Kugel, Doppelklick stellt sie zurück. Beschriftungen sind HTML,
 * damit sie scharf bleiben und die Schrift der Oberfläche tragen.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  AmbientLight,
  Group,
  Line,
  LineBasicMaterial,
  LineDashedMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NormalBlending,
  Points,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type { GeoLocation } from '../core/astro-engine';
import type { BodyId } from '../core/bodies';
import { surfaceVector, type Vec3 } from '../core/sky-vector';
import { LAND_MASK } from '../data/land-mask';
import { escapeHtml } from './html';
import { View3D } from './scene';

const RAD = Math.PI / 180;
/** Kugelradius als Anteil der Kantenlänge; der Rest ist Platz für die Himmelskörper. */
const HALF = 0.5 / 0.38;
const R_ORBIT = 0.45 / 0.38;
const DOTS = 16_000;

const BODY_RADIUS: Record<BodyId, number> = {
  moon: 0.066,
  saturn: 0.043,
  jupiter: 0.052,
  mars: 0.036,
  venus: 0.043,
  mercury: 0.031,
};

interface GlobeColors {
  bg: string;
  ink: string;
  dim: string;
  faint: string;
  accent: string;
  bodies: Record<BodyId, string>;
}

export interface GlobeState {
  sun: Vec3;
  sunLabel: string;
  bodies: { id: BodyId; dir: Vec3; label: string; altitude: string; up: boolean }[];
  location: GeoLocation;
  place: string;
  colors: GlobeColors;
}

/** Gleichmäßig verteilte Kugelpunkte (Fibonacci-Gitter) mit Land-Kennung. */
function dotGeometry(): BufferGeometry {
  const mask = Uint8Array.from(atob(LAND_MASK), c => c.charCodeAt(0));
  const isLand = (lat: number, lon: number): number => {
    const row = Math.min(179, Math.max(0, Math.floor(90 - lat)));
    const i = row * 360 + (((Math.floor(lon + 180) % 360) + 360) % 360);
    return (mask[i >> 3] >> (7 - (i & 7))) & 1;
  };
  const position = new Float32Array(DOTS * 3);
  const land = new Float32Array(DOTS);
  const golden = 180 * (3 - Math.sqrt(5));
  for (let i = 0; i < DOTS; i++) {
    const lat = Math.asin(1 - (2 * (i + 0.5)) / DOTS) / RAD;
    const lon = ((i * golden) % 360) - 180;
    position.set(surfaceVector(lat, lon), i * 3);
    land[i] = isLand(lat, lon);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('land', new BufferAttribute(land, 1));
  return g;
}

const dotMaterial = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      sun: { value: new Vector3() },
      scale: { value: 1 },
      ink: { value: new Color() },
      dim: { value: new Color() },
      faint: { value: new Color() },
      accent: { value: new Color() },
    },
    vertexShader: `
      attribute float land;
      uniform vec3 sun, ink, dim, faint, accent;
      uniform float scale;
      varying vec4 tint;
      void main() {
        float k = dot(position, sun);
        float day = smoothstep(-0.01, 0.03, k);
        // Dämmerungsgürtel bis 18° unter dem Horizont im Akzent, danach Nacht.
        float dusk = smoothstep(-0.33, -0.28, k) * (1.0 - day);
        vec3 lit = mix(dim, ink, land);
        float litA = mix(0.2, 0.62, land) + 0.38 * clamp(k * 2.5, 0.0, 1.0);
        vec3 c = mix(mix(faint, accent, dusk), lit, day);
        float a = mix(mix(mix(0.24, 0.62, land), mix(0.35, 0.9, land), dusk), litA, day);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float rim = (mat3(modelViewMatrix) * position).z;
        tint = vec4(c, a * (0.4 + 0.6 * clamp(rim, 0.0, 1.0)));
        gl_PointSize = mix(1.3, 2.5, land) * scale;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec4 tint;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = tint.a * (1.0 - smoothstep(0.38, 0.5, d));
        if (a < 0.02) discard;
        gl_FragColor = vec4(tint.rgb, a);
      }`,
  });

/** Kugelkörper: Grundfarbe mit einem Hauch Licht auf der Tagseite und Schein am Rand. */
const coreMaterial = (): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: {
      sun: { value: new Vector3() },
      bg: { value: new Color() },
      ink: { value: new Color() },
      accent: { value: new Color() },
    },
    vertexShader: `
      varying vec3 n;
      varying float rim;
      void main() {
        n = normal;
        rim = 1.0 - clamp(normalize(mat3(modelViewMatrix) * normal).z, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 sun, bg, ink, accent;
      varying vec3 n;
      varying float rim;
      void main() {
        float k = dot(normalize(n), sun);
        vec3 c = mix(bg, ink, 0.09 * clamp(k, 0.0, 1.0));
        c = mix(c, accent, pow(rim, 3.0) * mix(0.1, 0.42, smoothstep(-0.3, 0.4, k)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

const ringPoints = (radius: number, steps = 180): Vector3[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * 2 * Math.PI;
    return new Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0);
  });

function graticule(): BufferGeometry {
  const p: number[] = [];
  const add = (from: Vec3, to: Vec3): void => void p.push(...from, ...to);
  for (let lat = -60; lat <= 60; lat += 30)
    for (let lon = 0; lon < 360; lon += 4)
      add(surfaceVector(lat, lon), surfaceVector(lat, lon + 4));
  for (let lon = 0; lon < 360; lon += 30)
    for (let lat = -90; lat < 90; lat += 4)
      add(surfaceVector(lat, lon), surfaceVector(Math.min(90, lat + 4), lon));
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  return g;
}

function glowTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export class Globe {
  private readonly view: View3D;
  private readonly earth = new Group();
  private readonly dots = new Points(dotGeometry(), dotMaterial());
  private readonly core = new Mesh(new SphereGeometry(0.992, 96, 64), coreMaterial());
  private readonly grid = new LineSegments(
    graticule(),
    new LineBasicMaterial({ transparent: true, opacity: 0.3 })
  );
  private readonly terminator = new Line(
    new BufferGeometry().setFromPoints(ringPoints(1.003)),
    new LineDashedMaterial({ dashSize: 0.045, gapSize: 0.035 })
  );
  private readonly rim = new Line(
    new BufferGeometry().setFromPoints(ringPoints(1)),
    new LineBasicMaterial({ transparent: true, opacity: 0.6 })
  );
  private readonly orbit = new Line(
    new BufferGeometry().setFromPoints(ringPoints(R_ORBIT)),
    new LineDashedMaterial({ dashSize: 0.015, gapSize: 0.045, transparent: true, opacity: 0.6 })
  );
  private readonly sun = new Mesh(new SphereGeometry(0.05, 32, 24), new MeshBasicMaterial());
  private readonly glow = new Sprite(
    new SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false })
  );
  private readonly light = new DirectionalLight(0xffffff, 3);
  private readonly bodies = new Map<BodyId, Mesh<SphereGeometry, MeshLambertMaterial>>();
  private readonly saturnRing = new Mesh(
    new RingGeometry(0.062, 0.092, 48),
    new MeshBasicMaterial({ side: DoubleSide, transparent: true, opacity: 0.85 })
  );
  private readonly labels: HTMLElement;
  private state: GlobeState | null = null;
  private center = { lat: 35, lon: 0 };
  /** Vom Nutzer gedreht: dann folgt die Ansicht nicht mehr dem Ort. */
  private turned = false;
  private locationKey = '';

  /** Wirft, wenn WebGL fehlt — der Aufrufer zeigt dann das Zifferblatt. */
  constructor(host: HTMLElement) {
    this.view = new View3D(host, HALF);
    this.labels = document.createElement('div');
    this.labels.className = 'globe__labels';
    this.labels.setAttribute('aria-hidden', 'true');
    host.append(this.labels);

    this.terminator.computeLineDistances();
    this.orbit.computeLineDistances();
    this.glow.scale.setScalar(0.42);
    this.earth.add(this.core, this.dots, this.grid, this.terminator, this.sun, this.glow);
    this.earth.add(this.light, this.light.target);
    for (const [id, r] of Object.entries(BODY_RADIUS) as [BodyId, number][]) {
      const mesh = new Mesh(
        new SphereGeometry(r, 32, 24),
        new MeshLambertMaterial({ transparent: true })
      );
      this.bodies.set(id, mesh);
      this.earth.add(mesh);
    }
    this.saturnRing.rotation.set(1.15, 0.3, 0);
    this.bodies.get('saturn')?.add(this.saturnRing);
    this.view.scene.add(this.earth, this.rim, this.orbit, new AmbientLight(0xffffff, 0.7));
    this.view.beforeRender = () => this.beforeRender();
    this.wire(host);
  }

  update(state: GlobeState): void {
    this.state = state;
    const key = `${state.location.latitude}|${state.location.longitude}`;
    if (key !== this.locationKey) {
      this.locationKey = key;
      this.turned = false;
    }
    if (!this.turned) this.center = this.home();

    const c = state.colors;
    const sun = new Vector3(...state.sun);
    for (const m of [this.dots.material, this.core.material]) {
      m.uniforms.sun.value.copy(sun);
      m.uniforms.ink.value.set(c.ink);
      m.uniforms.accent.value.set(c.accent);
    }
    this.dots.material.uniforms.dim.value.set(c.dim);
    this.dots.material.uniforms.faint.value.set(c.faint);
    this.core.material.uniforms.bg.value.set(c.bg);
    this.grid.material.color.set(c.faint);
    this.rim.material.color.set(c.ink);
    this.orbit.material.color.set(c.faint);
    this.terminator.material.color.set(c.accent);
    this.terminator.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), sun);
    this.sun.material.color.set(c.accent);
    this.sun.position.copy(sun).multiplyScalar(R_ORBIT);
    this.glow.material.color.set(c.accent);
    this.glow.position.copy(this.sun.position);
    // Additiv leuchtet nur auf dunklem Grund; auf hellem würde der Schein ausbleichen.
    const dark = new Color(c.bg).getHSL({ h: 0, s: 0, l: 0 }).l < 0.5;
    this.glow.material.blending = dark ? AdditiveBlending : NormalBlending;
    this.light.position.copy(sun).multiplyScalar(5);

    for (const b of state.bodies) {
      const mesh = this.bodies.get(b.id);
      if (!mesh) continue;
      mesh.position.set(...b.dir).multiplyScalar(R_ORBIT);
      mesh.material.color.set(c.bodies[b.id]);
      mesh.material.emissive.set(c.bodies[b.id]).multiplyScalar(0.55);
      mesh.material.opacity = b.up ? 1 : 0.4;
    }
    this.saturnRing.material.color.set(c.bodies.saturn);
    this.view.invalidate();
  }

  /** Aktuelles Bild für den Export; der Puffer ist nur direkt nach dem Zeichnen gültig. */
  snapshot(): HTMLCanvasElement {
    this.view.draw();
    return this.view.renderer.domElement;
  }

  private home(): { lat: number; lon: number } {
    const loc = this.state?.location;
    // Etwas Richtung Äquator versetzt, damit der Ort nicht genau in der Mitte klebt.
    return { lat: (loc?.latitude ?? 50) * 0.7, lon: loc?.longitude ?? 0 };
  }

  private beforeRender(): void {
    const { lat, lon } = this.center;
    this.earth.rotation.set(lat * RAD, -lon * RAD, 0);
    this.earth.updateMatrixWorld();
    const dpr = this.view.renderer.getPixelRatio();
    this.dots.material.uniforms.scale.value =
      dpr * Math.min(1.15, Math.max(0.6, this.view.size / 330));
    this.layoutLabels();
  }

  /** Beschriftet Ort, Sonne und die Körper über dem Horizont; Überlappungen weichen nach unten. */
  private layoutLabels(): void {
    const s = this.state;
    if (!s) return;
    const px = this.view.size / (2 * HALF);
    const mid = this.view.size / 2;
    const at = (v: Vector3): { x: number; y: number; z: number } => {
      const w = v.clone().applyMatrix4(this.earth.matrixWorld);
      return { x: mid + w.x * px, y: mid - w.y * px, z: w.z };
    };
    /** Vor der Scheibe oder seitlich daneben, also nicht von der Erde verdeckt. */
    const visible = (p: { x: number; y: number; z: number }): boolean =>
      p.z > 0 || Math.hypot(p.x - mid, p.y - mid) > px;

    const items: string[] = [];
    const place = at(new Vector3(...surfaceVector(s.location.latitude, s.location.longitude)));
    const taken: { x: number; y: number; right: boolean }[] = [];
    if (place.z > 0) {
      items.push(
        `<span class="globe__place" style="left:${place.x}px;top:${place.y}px"><b>${escapeHtml(s.place)}</b></span>`
      );
      taken.push({ x: place.x + 24, y: place.y - 24, right: true });
    }
    const marks = [
      { p: at(this.sun.position), label: s.sunLabel, sub: '', color: s.colors.accent, r: 0.05 },
      ...s.bodies
        .filter(b => b.up)
        .map(b => ({
          p: at((this.bodies.get(b.id) as Mesh).position),
          label: b.label,
          sub: b.altitude,
          color: s.colors.bodies[b.id],
          r: BODY_RADIUS[b.id],
        })),
    ]
      .filter(m => visible(m.p))
      .sort((a, b) => a.p.y - b.p.y);
    const line = 24;
    for (const m of marks) {
      const right = m.p.x <= mid; // Text zur Mitte hin, damit er im Feld bleibt
      const x = m.p.x + (right ? 1 : -1) * (m.r * px + 8);
      let y = m.p.y;
      for (let i = 0; i < 5; i++) {
        const hit = taken.find(q => Math.abs(q.x - x) < 90 && Math.abs(q.y - y) < line);
        if (!hit) break;
        y = hit.y + line;
      }
      taken.push({ x, y, right });
      items.push(
        `<span class="globe__label${right ? '' : ' is-left'}" style="left:${x}px;top:${y}px">${escapeHtml(m.label)}${m.sub ? `<i style="color:${m.color}">${m.sub}</i>` : ''}</span>`
      );
    }
    this.labels.innerHTML = items.join('');
  }

  private wire(host: HTMLElement): void {
    const canvas = this.view.renderer.domElement;
    let drag: { x: number; y: number; lat: number; lon: number } | null = null;
    const turnTo = (lat: number, lon: number): void => {
      this.turned = true;
      this.center = { lat: Math.max(-85, Math.min(85, lat)), lon };
      this.view.invalidate();
    };
    canvas.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, ...this.center };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const k = 180 / (this.view.size * 0.76);
      turnTo(drag.lat + (e.clientY - drag.y) * k, drag.lon - (e.clientX - drag.x) * k);
    });
    const end = (): void => void (drag = null);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    const reset = (): void => {
      this.turned = false;
      this.center = this.home();
      this.view.invalidate();
    };
    canvas.addEventListener('dblclick', reset);
    host.addEventListener('keydown', e => {
      const step: Record<string, [number, number]> = {
        ArrowLeft: [0, -10],
        ArrowRight: [0, 10],
        ArrowUp: [10, 0],
        ArrowDown: [-10, 0],
      };
      if (e.target !== host) return;
      if (e.key === 'Home') reset();
      else if (step[e.key]) {
        turnTo(this.center.lat + step[e.key][0], this.center.lon + step[e.key][1]);
      } else return;
      e.preventDefault();
    });
  }
}
