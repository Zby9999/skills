# Reference patterns and vendored scripts (on-demand)

Load this file ONLY when you need a concrete recipe for a recurring scene pattern (motion grammar, hybrid Blender optical surgery, multi-phase flow, articulated transforms, or progressive web playback). Every rule required to build a brand-new scene already lives in the five core reference files; reuse mechanisms from here, never hardcoded framing or parameters from another subject.

## Vendored runtime scripts

All reusable packing and playback utilities live inside this skill package with zero external repository dependencies:

| Module | Purpose | How to adopt |
|---|---|---|
| [`scripts/pack-entrances.mjs`](../scripts/pack-entrances.mjs) | Packs `entrance/` and `entrance-1x/` AVIF folders into single content-hashed coarse-to-fine `.pack` binaries and emits a typed `PACKS` manifest | Run via CLI (`--public`, `--out`, `--manifest`, `--shot <base>:<frames\|meta>`) or `--config shots.json` before dev/build |
| [`scripts/baked-picture.ts`](../scripts/baked-picture.ts) | WebGL1 canvas presenter that re-injects 24 fps ACES Filmic grain (`BLACK_FLOOR = 0.0004`) and 4x4 linear-light supersampling (`uFoot > 1.01`) with 2D fallback | Copy into your web app's player folder and pass `(src, w, h, time, { grain, exposure, fresh })` each draw |
| [`scripts/baked-frames.ts`](../scripts/baked-frames.ts) | Streams HTTP Range coarse-to-fine `.pack` binaries, caches compressed frame `Blob`s for the page lifetime, and gates loop video fetches behind `entrancesIn()` | Copy into your web app and initialize `createFrameStore(PACKS)` with your generated manifest |
| [`scripts/shared-renderer.ts`](../scripts/shared-renderer.ts) | Coordinates one shared `THREE.WebGLRenderer` across multiple live scenes, snapshotting outgoing scenes onto a local 2D still canvas | Copy when hosting multiple `?live` Three.js scenes on one page to stay under mobile WebGL context limits |
| [`scripts/check-hermetic.mjs`](../scripts/check-hermetic.mjs) | Verifies zero broken relative links and zero external workspace path leaks across the skill package | Run `node scripts/check-hermetic.mjs` after editing any skill file |

## Architectural pattern recipes

### 1. Converging sector-periodic ring and paired hero approach
- **When to use:** Two hero elements reaching toward a central contact point inside a swirling glass ring that must loop seamlessly.
- **Sector periodicity:** Partition main-cluster cubes across `S` rotational sectors (for example `S = 13`, angle offset `k * 2π / S`). Set ring angular speed to `2π / (S * LOOP_S)` and lock per-cube tumble and bobbing frequencies to integer multiples of `2π / (S * LOOP_S)` so after `LOOP_S` seconds every cube lands on the exact pose of the next sector's cube.
- **Frustum-marched paired reach:** Measure each hero's exact functional contact anchor (such as a fingertip) in local coordinates. Interpolate along the approach vector from just outside the frustum edge (`margin`) to exact anchor contact at `p = 1.0`, so changing hero scale never drifts the contact point.
- **Opt-in stylized contrast:** Render a stylized secondary hero (e.g., pixel-brace shading) into its own render target (`techRT`) and keep the primary hero in an isolated `HalfFloatType` target (`heroRT`) graded under the shared 90s film Show Look. Cache hero render targets when pose and lighting are unchanged during loop frames.

### 2. Hybrid Tripo body with surgical Blender optical lens (picture-in-lens)
- **When to use:** An organic or richly detailed Tripo mesh needs a mathematically clean glass lens, screen, or optical viewport showing a secondary reflection or inset view.
- **Surgical swap:** Keep the full-resolution Tripo body intact. In Blender, boolean-trim only the lens cavity, insert a smooth refractive lens mesh (`lens.glb`) sharing the body's world origin, and record the exact lens center and radius in world units (`PU` scale factor derived from bounding height).
- **Alpha-0 inset pass:** Render the lens glass opening with `alpha = 0` into the hero pass (or a dedicated mask) and composite a secondary camera render inside that exact screen-space ellipse before applying the shared 90s film Show Look so lens reflection and body share identical grain and halation.
- **Scroll hold windows:** When an optical beat needs a readable pause mid-scroll, map raw scroll progress through a monotonic curve with a flat plateau (`holdSpan` in viewport-height %) and encode `holdAt` into `meta.json` so `pack-entrances.mjs` fetches the hold keyframe in the coarse range.

### 3. Procedural Blender geometry with multi-phase glass flow
- **When to use:** Architectural, industrial, or precision-machined subjects where clean bevels, emissive seam slots, and exact symmetry matter more than organic sculpting.
- **Multi-phase flow continuity:** Drive cube positions from an analytic integral of velocity over entrance progress `p` (for example: radial gather -> fast directional sweep -> deceleration stop -> calm loop drift) rather than switching formulas discontinuously, keeping screen-space velocity motion blur smooth across phase transitions.
- **ACES glass + AgX hero compositing:** Keep the dark glass-cube world in ACES Filmic for punchy high-contrast highlights while rendering precision metallic or emissive seams cleanly in the isolated linear hero buffer before Show Look grading.
- **Subframe velocity blur:** For fast sweeps, pass `pPrev` and `tPrev` (one frame earlier) into `renderAt()` so velocity vectors match real motion even when baking non-sequential keyframes.

### 4. Rolling camera lock with counter-rotating glass field
- **When to use:** Orbital, aerial, or zero-gravity subjects where the camera locks onto a slowly spinning hero pair.
- **Symmetry-axis tumbling:** Align each glass cube's spin axis with its sector symmetry vector and quantize angular rates to whole turns per `LOOP_S` so the counter-rotating field wraps with zero seam jump.
- **Opening clearance bubble:** Around small opening silhouettes, apply a soft radial repulsion or scale-down envelope in view space so foreground glass cubes part cleanly around the subject during early entrance frames instead of blocking recognition.

### 5. Articulated glTF transformation with `lead + loop` playback
- **When to use:** Multi-part mechanical transformations (folding wheels, sliding panels, hinged wings) where entrance settle motion should play once before entering an infinite steady-state loop.
- **Named node rigging:** Separate moving sub-assemblies into named glTF nodes with pivots placed on real mechanical hinge axes in Blender. Drive node transforms from staged smoothstep sub-ranges of entrance progress `p` (retaining full high-poly meshes whenever the delivery target is baked video).
- **Progress-integrated wind-tunnel stream:** Advance longitudinal stream coordinates by integrating speed over `p` plus loop time so accelerating past the camera never teleports cubes backward when scrubbing in reverse.
- **One-shot lead handoff:** When settle motion finishes after scroll reaches `p = 1`, bake a short `lead.mp4` played once after the entrance frames, then switch seamlessly on `ended` to a mathematically periodic `loop.mp4`.

## How to use these patterns safely

1. **Pull only the single pattern matching your scene** rather than stacking unrelated accents (for example, do not add a starburst or pixel-brace shader unless the creative brief explicitly calls for one).
2. **Always re-measure on your own subject:** Recompute functional anchors, camera FOV, lighting balance, and upstream Primary Grading for each new model instead of copying numbers from another scene.
3. **Keep project-specific file maps outside the skill:** If a host repository wants a quick index of its own shipped scenes, record that mapping in the repository's own `AGENTS.md` or local docs, never inside this portable skill package.
