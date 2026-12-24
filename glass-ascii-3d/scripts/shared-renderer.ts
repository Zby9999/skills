import * as THREE from "three";

/**
 * Shares one THREE.WebGLRenderer (one canvas, one GL context) across multiple
 * live scenes on the same page so browsers stay well below WebGL context limits.
 *
 * When a different scene takes ownership via `present()`, the outgoing scene
 * redraws once and snapshots its frame onto a local 2D canvas so its box keeps
 * showing a crisp still until it becomes active again.
 */

export type SharedRenderer = {
  renderer: THREE.WebGLRenderer;
  /** Claim the shared canvas inside this scene's host element before rendering a frame. */
  present(): void;
  release(): void;
};

type Holder = { host: HTMLElement; still: HTMLCanvasElement; redraw: () => void };

let renderer: THREE.WebGLRenderer | null = null;
let users = 0;
let holder: Holder | null = null;
const FILL = "position:absolute;inset:0;width:100%;height:100%;display:block";

function sizeTo(r: THREE.WebGLRenderer, host: HTMLElement) {
  const w = Math.max(1, host.clientWidth);
  const h = Math.max(1, host.clientHeight);
  const now = r.getSize(new THREE.Vector2());
  if (now.x !== w || now.y !== h) r.setSize(w, h, false);
}

export function shareRenderer(host: HTMLElement, redraw: () => void): SharedRenderer {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.domElement.style.cssText = FILL;
  }
  const r = renderer;
  users++;
  const still = document.createElement("canvas");
  still.style.cssText = FILL + ";visibility:hidden";
  host.appendChild(still);
  const me: Holder = { host, still, redraw };

  return {
    renderer: r,
    present() {
      if (holder !== me) {
        const prev = holder;
        if (prev) {
          sizeTo(r, prev.host);
          prev.redraw();
          const c = r.domElement;
          prev.still.width = c.width;
          prev.still.height = c.height;
          prev.still.getContext("2d")?.drawImage(c, 0, 0);
          prev.still.style.visibility = "visible";
        }
        host.appendChild(r.domElement);
        still.style.visibility = "hidden";
        holder = me;
      }
      sizeTo(r, host);
    },
    release() {
      if (holder === me) {
        holder = null;
        if (r.domElement.parentElement === host) r.domElement.remove();
      }
      still.remove();
      if (--users === 0) {
        r.dispose();
        renderer = null;
      }
    },
  };
}
