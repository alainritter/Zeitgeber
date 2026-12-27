/**
 * scene — gemeinsames Gerüst für die beiden three.js-Ansichten (Kugel und Mond): Renderer mit
 * durchsichtigem Grund, Größenanpassung und Zeichnen nur bei Bedarf (keine Dauerschleife, §8).
 */

import {
  ColorManagement,
  LinearSRGBColorSpace,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from 'three';

// Die Farben kommen fertig aus der Theme-Engine und sollen unverändert erscheinen.
ColorManagement.enabled = false;

export class View3D {
  readonly scene = new Scene();
  readonly camera: OrthographicCamera;
  readonly renderer: WebGLRenderer;
  /** Wird vor jedem Bild aufgerufen. */
  beforeRender: () => void = () => undefined;
  private frame = 0;

  /** `half`: halbe Kantenlänge des sichtbaren Quadrats in Szeneneinheiten. Wirft ohne WebGL. */
  constructor(
    readonly host: HTMLElement,
    readonly half: number
  ) {
    this.renderer = new WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    this.camera = new OrthographicCamera(-half, half, half, -half, 0.1, 20);
    this.camera.position.z = 10;
    host.prepend(this.renderer.domElement);
    new ResizeObserver(() => this.resize()).observe(host);
    this.renderer.domElement.addEventListener('webglcontextrestored', () => this.invalidate());
    this.resize();
  }

  get size(): number {
    return this.host.clientWidth;
  }

  invalidate(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  draw(): void {
    if (!this.size) return;
    this.beforeRender();
    this.renderer.render(this.scene, this.camera);
  }

  private resize(): void {
    if (!this.size) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.size, this.size, false);
    this.draw();
  }
}
