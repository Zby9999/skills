# Standalone workbench and unified engine contract

Every 3D scene begins inside a standalone HTML workbench built on top of a pure, portable TypeScript engine. Designing the engine contract right from day one is what makes downstream web integration, headless baking, 4K still captures, and poster exports frictionless without touching scene code.

## Standalone workbench layout and why it stays separate

Never tune a new 3D scene directly inside a complex host application. Build a dedicated local directory containing:

```text
scene/
├── feel.ts          # Single source of truth SPEC + typed mutable defaults
├── kit.ts           # Shared math, seeded PRNG, design dimensions, pixelRatio()
├── <scene>.ts       # Pure Three.js scene engine (portable into host app as-is)
├── build.sh         # Bundles <scene>.ts -> <scene>.js via esbuild (three externalized)
├── index.html       # Full-window black workbench + transport bar + DialKit
└── vendor/dialkit/  # Vendored styles.css + browser.global.js
```

**Why separate from the host app:**
- Instant rebuilds (sub-second `esbuild`) without Next.js/bundler reloads or unrelated page layout shifts.
- Zero CSS/scroll interference while evaluating lighting, motion blur, and film grain.
- Direct layer-isolation switching (`Glass before ASCII`, `Velocity`, `Subject only`) without cluttering production UI.

### Layout rules for `index.html`

- **Full-window pure black background (`#000000`)**, `overflow: hidden`, subtle monospace transport UI (`#9aa0a8` text, `#23252a` hairlines).
- **Canvas locked to production aspect ratio and real CSS pixel size** (for example `aspect-ratio: 850 / 480; width: min(100%, 850px)` or the exact target slot size), framed by a subtle `1px dashed #23252a` outline.
- **Positioned to the left, clear of the DialKit panel:** Place DialKit at `position: 'top-right'` (~300 px wide), and lay out `#stage` in the space to its left (`inset: 0 300px 56px 0` or `justify-content: flex-start; padding-left: 24px`). Never center a wide frame right under the floating DialKit panel where sliders obscure the artwork.
- **Bottom transport bar (56 px tall):**
  - Play / Pause toggle button
  - Replay entrance button (resets `p = 0, loop = 0` and resumes playback)
  - Scrubbable `Entrance progress` range slider (`0` to `1`, step `0.001`) that plays forward and backward just like page scroll (dragging pauses playback so any moment can be inspected still)
  - Numeric progress readout (`0.00`)
  - Rolling median `draw X.Xms` performance counter (computed over the last 60 frames)
- **URL query support for headless inspection:** Support `?t=0.5` (starts paused at `p = 0.5`) and cache-bust the module import (`./<scene>.js?v=${Date.now()}`) so static servers never serve stale builds.

### Loading DialKit in standalone HTML

Use the tested vanilla browser build from `dialkit@2.2.1` (`dist/vanilla/browser.global.js` and `dist/vanilla/styles.css`), pinned to `2.2.1` so the panel exposes the clean built-in one-click Copy parameters button and predictable dark styling (avoid letting unpinned `npm install dialkit` pull a breaking major version like `3.x` whose chrome differs). Never edit, patch, or translate vendored DialKit library files (`browser.global.js` or `styles.css`), and never hide DialKit's native copy/preset buttons with CSS; localize only your own `SPEC` folder/control labels and bottom transport bar. Either install `dialkit@2.2.1` locally and copy those two files untouched into `./vendor/dialkit/` for offline reliability, or load them directly via CDN (`https://cdn.jsdelivr.net/npm/dialkit@2.2.1/dist/vanilla/styles.css` and `browser.global.js`). Similarly, pin `three@0.170.0` so transmission and shader chunks match the verified baseline. Mount and wire DialKit with:

```js
DialKit.createDialRoot({ position: 'top-right', theme: 'dark' });
const kit = DialKit.createDialKit('Scene', dialConfig, {
  id: 'scene-v1',
  persist: true,
  onAction: (path) => { if (path.endsWith(REPLAY)) restart(); },
});
readDial(kit.getValues());
kit.subscribe((raw) => { readDial(raw); applyBench(); });
```

### Minimal `build.sh`

Keep the workbench build a single deterministic `esbuild` call that externalizes Three.js (loaded by `<script type="importmap">` in `index.html` at the exact same version used by production, such as `three@0.170.0`):

```sh
#!/bin/sh
cd "$(dirname "$0")" && npx -y esbuild@0.24.2 <scene>.ts --bundle --format=esm \
  --external:three --external:'three/addons/*' \
  --define:process.env.NODE_ENV='"development"' \
  --outfile=<scene>.js --log-level=warning
```

## DialKit `SPEC` contract (single source of truth)

Define every tunable scene parameter once in `feel.ts`:

```ts
type Slider = readonly [label: string, value: number, min: number, max: number, step: number];
type Toggle = readonly [label: string, value: boolean];
type Select = readonly [label: string, { type: "select"; options: string[]; default: string }];
type Colour = readonly [label: string, value: string];
type Control = Slider | Toggle | Select | Colour;
```

- **Plain-language labels in the user's conversation language:** Every folder name and control label in `SPEC` must describe what the viewer sees in plain everyday words (for example: `"Frosting"`, `"Glass thickness"`, `"Rainbows inside glass"`, `"Background haze"`, `"Film grain size (px)"`). Keep code keys concise English (`roughness`, `thickness`, `dispersion`), never exposing shader uniforms or cryptic abbreviations to the panel.
- **Direct mutable read every frame:** Derive `defaults()` from `SPEC` into a mutable exported object (e.g. `sceneFeel`). The engine reads `sceneFeel` directly on every frame; DialKit subscribes and mutates `sceneFeel` in place so slider drags update immediately with zero React re-renders.
- **Mandatory `Workbench` folder at top of panel:** Include three workbench-only controls outside `SPEC`:
  1. `Entrance duration (s)` (default `7` to `9` seconds for comfortable live previewing)
  2. `Layer view` select (`Final`, `Glass before ASCII`, `Velocity buffer`, `Background only`, `Subject only` as applicable to the scene)
  3. `Replay entrance` action button
- **Collapse secondary groups only:** Collapse dense low-level tuning folders (`glass`, `sun`, `scatter`, `finish`, `lens`) with `_collapsed: true`, while keeping primary composition and look folders (such as `Workbench`, `motion`, `cubes`, `ascii`, hero framing) expanded by default so a human opening the workbench immediately sees active sliders rather than a wall of closed headers.
- **Persistence and default write-back:** Initialize DialKit with `{ id: "<scene>-v1", persist: true }` so tweaks survive reloads. Keep folder and control names stable while the user is tuning (renaming wipes saved localStorage entries). Whenever opening or re-enabling DialKit, confirm that panel defaults match the code defaults in `SPEC` (stale `localStorage` entries can silently override new defaults). Once the user approves a look, copy their tuned JSON values directly into `SPEC` defaults and verify in a fresh browser state so production and fresh profiles match 1:1.
- **Host app Dev-only gating:** If DialKit is also wired into a host web app, mount it strictly in development behind `?dials` so production never ships panel overhead or overrides tuned defaults.

## Unified engine contract (the foundation for baking and derivatives)

Every scene module (`<scene>.ts`) must expose a pure engine factory implementing this contract:

```ts
export type RenderAtArgs = {
  p: number;         // Entrance progress 0..1
  t: number;         // Scene clock in seconds
  pPrev: number;     // Previous frame progress (for velocity motion blur)
  tPrev: number;     // Previous frame clock
  loop?: number;     // Seconds elapsed since p reached 1 (0 during entrance)
  loopPrev?: number; // Previous loop clock
  spin?: number;     // Optional pinned clock for static-rotation captures
};

export type SceneEngine = {
  /** Live interactive tick driven by transport bar or page scroll. */
  draw(p: number, time: number, loopTime: number): void;
  /** Deterministic single-frame render with exact previous-frame motion blur. */
  renderAt(args: RenderAtArgs): HTMLCanvasElement;
  /** Switch debug visualization layer (0 = final, 1 = glass before ASCII, etc.). */
  view(mode: number): void;
  /** Free every geometry, material, texture, render target, and composer. */
  dispose(): void;
};
```

### Four non-negotiable engine invariants

1. **Zero wall-clock nondeterminism inside the engine.** All animation, sparkle hashes, grain frames, beam flickers, and cube orbits must derive solely from `(p, t, loop)` passed into `draw()` or `renderAt()`. Calling `renderAt()` twice with the same arguments must produce the exact same pixels. Why: headless baking, loop-seam inspection, and 4K still reproduction all depend on exact frame replay.
2. **Design-frame cover scaling (`DESIGN`, `fit`, `uGrid`).** Compose the scene for one reference design frame (for example `1230 × 810` or `850 × 480` at baseline `fov`). When rendered into any other canvas aspect ratio or pixel size:
   - Compute `fit = Math.max(w / DESIGN.w, h / DESIGN.h)` and narrow vertical FOV (`2 * atan(tan(fov/2) * h / fit / DESIGN.h)`) so the viewport cover-crops the exact same composition without ever revealing unintended empty margins.
   - Offset every screen-space grid (ASCII cells, optional pixel-stylized cells) by `uGrid = ((DESIGN.w * fit - w) / 2 * pr, (DESIGN.h * fit - h) / 2 * pr)` so cells anchor identically across box sizes.
   - Scale all pixel-measured visual effects (cell sizes, stroke width, motion blur max px, streak length, soft focus/halation/chroma radii, grain size, bloom resolution) by `fit` and `pr`.
3. **Overridable pixel ratio (`__pixelRatio`).** In `kit.ts`, compute pixel ratio as `window.__pixelRatio ?? Math.min(1.5, window.devicePixelRatio || 1)`. Live web playback stays capped at `1.5` for GPU headroom, while headless still and poster scripts can raise `window.__pixelRatio` to `4.5` or `5.33` to render razor-sharp 4K native ASCII and 3D detail without touching a line of scene code.
4. **Headless console hook (`window.__proto`).** Expose on `window`:
   ```ts
   window.__proto = {
     engine,
     kit,
     feel: sceneFeel,
     view: (k) => kit.setValue("Workbench.Layer view", VIEWS[k]),
     frame: (p, loopTime = 0, time = 3 + p * introSec + loopTime) => {
       engine.renderAt({
         p, t: time,
         pPrev: p >= 1 ? 1 : Math.max(0, p - 1 / 120),
         tPrev: time - 1 / 60,
         loop: loopTime,
         loopPrev: Math.max(0, loopTime - 1 / 60),
       });
       return canvas.toDataURL("image/png");
     },
     pause: () => setPlaying(false),
   };
   ```
   And set `window.ready = true` once all GLB models, textures, and custom fonts finish loading.

## Verification checklist before exiting Stage 2

Run a headless Playwright script (never stealing window focus) against the local workbench server and inspect saved PNGs directly:

1. Capture `Layer view = Glass before ASCII` at `p = 0.5` and `p = 1.0`. Confirm clean beveled glass highlights, glass-only refracted rainbow shafts (zero glow haze on empty black background), and directional velocity motion blur.
2. Capture `Layer view = Final` at `p = 0`, `0.35`, `0.7`, `1.0`, and `p = 1.0, loopTime = 2.0`. Confirm:
   - Hero silhouette starts cleanly off-frame (if designed to enter) and reaches exact contact/target pose by `p = 1.0`.
   - Hero subject is crisp, un-chopped by background ASCII, and never occluded by stray foreground glass cubes.
   - Film grain looks organic and non-grid even at 100% zoom.
   - Canvas sits cleanly to the left of the DialKit panel with zero overlap and zero console or WebGL errors.
