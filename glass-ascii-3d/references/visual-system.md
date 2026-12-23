# Visual system and rendering pipeline

Shared visual universe and exact shader pass order for glass-cube sparkling-ASCII scenes. Every pass sits in a deliberate order; rearranging passes breaks highlights, chroma fringes, or subject legibility.

## World rules and depth hierarchy

- **Uniform backdrop, canonical ASCII world, and organic meteor-like glass:** Keep a consistent pure black void (`#000000`) filled with physically shaded transparent glass cubes and the canonical linear HDR sparkling-ASCII pass across a multi-scene series, matching baseline glass lighting, exposure, ASCII shader math, and 90s film contrast so sibling scenes read as one cohesive world. Tailor the glass cubes' spatial arrangement and flow grammar to each scene's narrative (converging ring, slow cosmic drift, directional stream, orbital counter-rotation, rising ribbon, etc.) with independent meteor-like tumble and drift (never rigid doors, frames, or geometric grids, and never frozen motionless after entrance), while treating the Step 2 ASCII shader itself as a shared visual constant rather than a per-scene reinvention.
- **Keep offline concept sketches out of WebGL shader math:** When you render Blender or Cycles concept stills to lock camera framing or hero materials, use those stills strictly for composition and hero look-dev. Never rewrite or compress the WebGL linear HDR glass/ASCII pipeline (such as display-referred tone compression or output squaring) to match an offline static sketch.
- **Keep ASCII glass behind the hero:** Place the glass-cube ASCII field primarily in the background. When a scene adds a separate foreground cube group to create depth parallax, route those cubes around the edges so they never cover or muddy the hero subject's silhouette or key details, and expose their count in `feel` so static exports can turn them off cleanly. Never paint artificial dark ellipses or vignette masks behind hero limbs to force contrast; let the natural ring void (`fieldRadius`) and opaque hero compositing separate foreground from background organically.
- **Hero isolation:** Render hero 3D models on separate Three.js layers into their own full-resolution render targets and composite them *after* the ASCII pass. Why: passing a detailed 3D subject through the coarse ASCII grid destroys its silhouette and surface craft.
- **Opaque black clear for glass transmission:** Always set `renderer.setClearColor(0x000000, 1)` (alpha `1`, never `0`) before rendering the glass layer. On Three.js r170+ and especially r180+, clearing with alpha `0` fills the internal transmission buffer with white and turns clear glass milky. Switch to transparent clear `setClearColor(0x000000, 0)` only when rendering isolated hero layers.

## Step 1: Physical glass foundation (build and verify before ASCII)

Build and visually approve everything in Step 1 with the ASCII pass switched OFF. Tuning ASCII before the physical glass reads clearly hides broken lighting, weak motion blur, and flat silhouettes.

### Studio lighting room (PMREM)

Clear glass on a black background disappears unless bright, high-contrast light panels reflect off its bevels. Never rely on generic bright gray room presets (they wash glass into plastic), and **keep exactly these 5 high-contrast panels** inside the black `20 × 20 × 20` interior box (`THREE.BackSide`, `0x000000`) rather than adding extra large studio flags or broad fill walls that wash the dark void into gray. Point each emissive-strength `MeshBasicMaterial` plane at the origin, then bake with `PMREMGenerator.fromScene(env, 0.02)`:

- **Warm key sun softbox (overhead-left):** `#fff6e8`, intensity `14`, position `(-4, 8, 3)`, size `6 × 4`.
- **Crisp rim strip (right):** `#ffffff`, intensity `4`, position `(8, 1, 4)`, size `0.6 × 9`.
- **Crisp rim strip (left):** `#ffffff`, intensity `3`, position `(-8, -2, 2)`, size `0.6 × 7`.
- **Faint floor bounce:** `#ffffff`, intensity `1.2`, position `(0, -8, 5)`, size `9 × 2`.
- **Soft front fill:** `#ffffff`, intensity `0.5`, position `(0, 1, 12)`, size `16 × 10`.

Add scene lights with `.layers.enableAll()` so they also illuminate isolated hero layers:

- Directional sun light (`#fff4e2`, default intensity `2.4`), rotated by `sunAngle` (default `-24` deg: `position.set(-sin(a)*10, cos(a)*10, 4)`).
- Optional subtle center/core `PointLight` (`#fff2e0`, distance `9`, decay `1.6`) to rim-light cubes around a central void.

**World-scale conversion (`PU`):** Baseline camera sits around `z = 14` (`fov ≈ 30`). If a scene uses a smaller camera distance `d`, define `PU = 14 / d` and scale glass thickness, cube scale, beam widths, and point-light decay (`PU ** -1.6`) so optical refraction matches the baseline world.

**Three.js r170 environment quirk:** A `MeshStandardMaterial` without its own `envMap` obeys `scene.environmentIntensity`, not `material.envMapIntensity`. Toggle `scene.environmentIntensity` per pass if the hero subject needs softer reflections than the glass cubes.

### Beveled glass cubes and glow specks

- **Glass cubes:** `InstancedMesh` of `RoundedBoxGeometry(1, 1, 1, 2, 0.06)` (`frustumCulled = false`, `DynamicDrawUsage`). Bevels are mandatory because sharp boxes miss specular grazing edges.
- **Glass material (`MeshPhysicalMaterial`):** Pure neutral white (`0xffffff`, avoiding purple/orange tint cast unless intentionally dialed), `metalness: 0`, `transmission: 1`, `roughness: 0.03`, `thickness: 0.8`, `ior: 1.5`, `dispersion: 6`, `iridescence: 0.12`, `iridescenceIOR: 1.3`, `iridescenceThicknessRange: [150, 400]`, `clearcoat: 1`, `clearcoatRoughness: 0.02`, `specularIntensity: 1`, `envMapIntensity: 3.5`, `attenuationColor: 0xffffff`, `attenuationDistance: 10`. Treat `dispersion ≈ 6`, `envMapIntensity ≈ 3.5`, sunbeam `beams ≈ 0.6` / `beamRainbow ≈ 0.7` / `beamBend ≈ 0.04`, and `bloom ≈ 0.4` as shared world constants so glass keeps crisp internal rainbow dispersion across every scene (do not dial them down 4x to 6x into flat monochrome glass).
- **Glow specks:** Companion smaller `InstancedMesh` (`RoundedBoxGeometry(1, 1, 1, 1, 0.1)`) using `MeshBasicMaterial` with per-instance HDR colors (tints `#ffffff`, `#fff6e6`, `#f2f8ff` multiplied above `1.0`) to drive crisp bloom sparks.
- **Readable faceted cube scale and continuous meteor-like tumble:** Keep primary glass cubes large enough to show beveled facets and internal refraction at the target resolution (at baseline `z = 14`, typical finished cube scale spans `~0.06` to `0.22` world units, never shrinking the bulk of the field into `~0.01` sub-pixel dust specks that dissolve into noisy dots under `4` to `5 px` ASCII cells). Give each cube continuous weightless tumble around its own random axis with an integer number of full revolutions per loop period (`angle = phase * TAU * k`), never small back-and-forth `sin()` pendulum rocking.
- **Deterministic motion, continuous transitions, and loop periodicity:** Use a seeded PRNG (such as Mulberry32 or LCG) and pure hash functions for all cube layouts, flight trajectories, and continuous edge inflows. Never call `Math.random()` or read wall-clock drift inside physics, or `renderAt()` baking and still reproduction break. Never use flat opacity fade-ins, opacity crossfades, or abrupt velocity snaps to bridge entrances, flow-mode shifts, clearance return, or settled loops; move cubes continuously through space and velocity so acceleration, deceleration, and state handoffs feel physically unbroken. Choose an explicit loop period (typically `10 s` with sector symmetry, or `30` to `48 s` with integer revolutions/laps per period) so the settled `p = 1` state repeats cleanly without seams.
- **Converging cluster plus endless edge stream (for gathering scenes):** When the glass field gathers around a central void, aim for a dense, finely faceted crystalline cloud rather than sparse oversized blocks (at baseline `z = 14`: ~`750` to `900` cluster cubes plus ~`400` to `600` edge-stream cubes, per-cube scale `0.14 + rand^2 * 0.36` multiplied by an overall `size` default around `0.38` to `0.45`, compact central void `fieldRadius ≈ 0.55` to `0.75`, generous ring thickness `clusterSpread ≈ 1.5` to `1.8`, and ~`50` to `80` small glow specks at scale `0.035..0.095 * 0.6`). Pair the scroll-driven main cluster with a clock-driven continuous edge stream so the frame edges never empty out:
  - *Main cluster:* Fly each cube along a quadratic Bezier arc from off-frame into an elliptical ring (`x * 1.15`, `y * 0.9`, spread in `z`) around `fieldRadius`, using cubic ease-out `e = 1 - (1 - u)^3`, a subtle repel dip as it nears the core (`1 - 0.18 * sin(PI * clamp01((u - 0.55) / 0.45))`), and arrival scale (`0.6 + 0.4 * e`). Advance each target ring spot by the current clock (`a = ring.a + t * spin`) instead of multiplying `t * spin` by `e` (multiplying by `e` turns the entrance into a spiral after the page has sat open).
  - *Edge stream:* Drive continuous lap cycles (`lapF = ft / lap + phase`) emerging just outside the left and right edges, flying inward along quadratic ease-out arcs, and tapering scale cleanly at birth and merge (`smooth(0, 0.08, tau) * (1 - smooth(reach * 0.8, reach, e))`).

### Glass-only refracted sunbeams

Share one sunlight-weighted dispersion curve (`t`: `0` violet to `1` red, weighted toward yellow, green, and cyan so highlights feel like warm sunlight rather than neon RGB) across sunbeams, starburst rays, and final edge prism fringes:

```glsl
float bump(float x, float c, float w){ float d = (x - c) / w; return max(0., 1. - d*d); }
vec3 spectrum(float t){
  float r = bump(t, .86, .26) + .7 * bump(t, .66, .16) + .12 * bump(t, .0, .1);
  float g = bump(t, .55, .24) + .3 * bump(t, .7, .14);
  float b = bump(t, .22, .24);
  return vec3(r, g, b);
}
float wobble(float x){ return sin(x) * .5 + sin(x * 2.3 + 1.7) * .3 + sin(x * 5.1 + .4) * .2; }
```

Render light shafts strictly inside glass so empty space remains pure black:

1. Place 4 to 6 slanted `PlaneGeometry(w, 30)` shafts on a dedicated `BEAM_LAYER` (skipped by the main camera), rotated by `sunAngle`.
2. Render `BEAM_LAYER` into a half-resolution `HalfFloatType` render target (`beamRT`).
3. In the beam fragment shader, keep each shaft bright neutral warm-white at its core with subtle chromatic edges by integrating 9 taps across `spectrum(t)` (`xs = x - (t - 0.5) * spread`, `c += w * exp(-xs * xs * 3.0) * (0.35 + 0.65 * exp(-xs * xs * 18.0))`), normalizing `c /= wsum`, multiplying by `vec3(1.0, 0.975, 0.94) * along * flick * uI * uS * 0.22` (`AdditiveBlending`, `depthWrite: false`). Normalizing by `wsum` prevents beams from tinting glass into heavy blue/orange blocks.
4. Inject into `glassMat.onBeforeCompile` immediately after `#include <transmission_fragment>`:
   - Compute screen UV `suv = gl_FragCoord.xy / uBeamRes`.
   - Compute normal offset `off = normalize(normal).xy * uBeamBend` (default `~0.04`).
   - Sample `uBeamTex` separately per channel (`suv - off * 0.8` for R, `suv - off` for G, `suv - off * 1.25` for B) so beams disperse into subtle rainbows through curved glass normals.
   - Add `beam * uBeamGain * material.transmission` (`uBeamGain ≈ 3.0`) to `totalDiffuse`.

### Velocity-buffer motion blur, glare cap, and bloom

Never use `AfterimagePass` for fast glass motion; it produces stepped frame-echo ghosts. Use a real screen-space velocity pass:

1. **Previous matrices:** Attach a `DynamicDrawUsage` `InstancedBufferAttribute` (`prevInstanceMatrix`, 16 floats) to each moving `InstancedMesh`. Copy current matrices before updating positions; on `setRunning(true)` after a pause, reset so stale frames never streak.
2. **Velocity pass (`velRT`, half-res `HalfFloatType`):** Render layer 0 with an override shader computing clip-space delta `(vCur.xy / vCur.w - vPrev.xy / vPrev.w) * 0.5`, clamped to `[-0.25, 0.25]`.
3. **Neighbor-dilated blur pass:** At each pixel, inspect an 8-direction × 2-ring neighborhood (`0.25 * uMaxPx` and `0.5 * uMaxPx`) and take the largest velocity vector so blur streaks reach past a moving cube's silhouette. Guard against `NaN`/`Inf`. Scale by `uShutter` (default `1.5`), cap length at `uMaxPx * fit` (default `64`), early-exit below `0.75 px`, otherwise average 16 hash-jittered taps centered on `vUv`.
4. **Glare cap pass (before bloom):** Apply an exponential soft knee (`knee = uCap * 0.5`, default `uCap = 3.0`): when `m = max(r, g, b) > knee`, compress to `knee + (uCap - knee) * (1 - exp(-(m - knee) / (uCap - knee)))`. Why: prevents grazing sunlight highlights from exploding bloom into white blobs.
5. **`UnrealBloomPass`:** Defaults `strength ≈ 0.4`, `radius ≈ 0.4`, `threshold ≈ 0.8`. Call `bloom.setSize(Math.round(W / fit), Math.round(H / fit))` where `W = w * pr` and `H = h * pr` (do NOT divide by `fit * pr`, which halves bloom resolution at `pr = 1.5`) so glow radius stays crisp and proportional across window sizes.

**Three.js `ShaderPass` texture gotcha:** `ShaderPass` deep-clones its initial `uniforms` object inside the constructor and breaks `WebGLRenderTarget.texture` references. Always initialize render-target and canvas texture uniforms to `{ value: null }` in the descriptor, then assign `pass.uniforms.tVel.value = velRT.texture` (and hero/glyph textures) *after* construction.

## Step 2: Sparkling ASCII pass (mandatory canonical formula)

Enable this pass only after Step 1 passes visual inspection. Once enabled in `Final` mode, keep ASCII active across the entire entrance (`p = 0 -> 1`); never crossfade it in mid-entrance with `smoothstep(progress)`, because half-mixed raw glass and ASCII muddies early frames.

Treat this pass as a **shared visual constant across scenes**. Reuse the glyph atlas setup and linear HDR fragment shader below verbatim:

- **Do NOT** insert display-space compression (such as `sqrt(m / (m + k))`) before the ramp or square/re-linearize the output (`d * d * k`), which crushes `sceneMix` and `haze` to black before ACESFilmic and kills the glowing glass volume.
- **Do NOT** suppress slot 7 (`■`) white diamond glints, drop `uGain` below `~2.0`, enlarge default `cell` past `4` to `5 px` into oversized legible text, box-blur the glyph atlas with multi-tap coverage filtering, or replace default source-hue color (`uMode = 0`, which preserves glass dispersion) with a custom flat gradient palette.

- **Glyph atlas (`CanvasTexture`, 8 slots × `64 × 64` px, `generateMipmaps = false`, `LinearFilter`):** `["", "·", "+", "*", "x", "X", "8", "■"]` drawn in `#ffffff` using `600 46px Menlo, ui-monospace, monospace` (`textAlign = "center"`, `textBaseline = "middle"`). Draw `·` as a crisp centered `10 × 10` rect (`i * 64 + 27, 27, 10, 10`) and `■` as a crisp inset solid rect (`i * 64 + 9, 9, 46, 46`); render the remaining glyphs with `fillText(ch, i * 64 + 32, 34)`.
- **Baseline defaults:** `cellCss = 4` to `5` (`uCell = cellCss * pr * fit`), `uMode = 0` (source hue; optional selectable `uMode = 1` warm heat ramp), `uGain = 2.6`, `uGamma = 0.75`, `uMin = 0.06`, `uBright = 1.4`, `uHaze = 0.25`, `uSpark = 0.04`, `uSparkRate = 2.5`, `uScene = 0.12`, `uGlyph = 0.7`. For seamless loops of period `LOOP_S`, pass wrapped `uTime = ((tau % LOOP_S) + LOOP_S) % LOOP_S` so sparkles repeat cleanly on the loop seam.

```glsl
uniform sampler2D tDiffuse, tGlyph;
uniform vec2 uRes, uGrid;
uniform float uTime, uOn, uCell, uMode, uGain, uGamma, uMin, uBright, uHaze, uSpark, uSparkRate, uScene, uGlyph;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float peak(vec3 c){ return max(c.r, max(c.g, c.b)); }
vec3 heat(float l){
  vec3 a = vec3(.35, .02, .02), b = vec3(.85, .08, .05), c = vec3(1., .45, .12), d = vec3(1., .85, .4), e = vec3(1.);
  if (l < .3) return mix(a, b, l / .3);
  if (l < .55) return mix(b, c, (l - .3) / .25);
  if (l < .8) return mix(c, d, (l - .55) / .25);
  return mix(d, e, (l - .8) / .2);
}

void main(){
  vec4 src = texture2D(tDiffuse, vUv);
  if (uOn < .5) { gl_FragColor = src; return; }
  vec2 px = vUv * uRes + uGrid;
  vec2 cell = floor(px / uCell);
  vec2 cuv = ((cell + .5) * uCell - uGrid) / uRes, d = vec2(uCell * .25) / uRes;
  vec3 c = texture2D(tDiffuse, cuv).rgb, s;
  s = texture2D(tDiffuse, cuv + d).rgb;               if (peak(s) > peak(c)) c = s;
  s = texture2D(tDiffuse, cuv - d).rgb;               if (peak(s) > peak(c)) c = s;
  s = texture2D(tDiffuse, cuv + vec2(d.x, -d.y)).rgb; if (peak(s) > peak(c)) c = s;
  s = texture2D(tDiffuse, cuv + vec2(-d.x, d.y)).rgb; if (peak(s) > peak(c)) c = s;
  float lum = peak(c);
  float l = pow(clamp(lum * uGain, 0., 1.), uGamma);
  float idx = l < uMin ? 0. : 1. + floor(clamp((l - uMin) / (1. - uMin), 0., .999) * 7.);
  float h = hash(cell + floor(uTime * uSparkRate + hash(cell * 1.7) * 10.));
  bool spark = l > uMin * 1.5 && h > 1. - uSpark;
  if (spark) idx = 7.;
  vec2 g = fract(px / uCell);
  float a = idx < .5 ? 0. : texture2D(tGlyph, vec2((idx + g.x) / 8., g.y)).a;
  vec3 col = uMode < .5 ? c / max(lum, 1e-3) * (.55 + .6 * l) : heat(l);
  if (idx > 6.5) col = vec3(1.) * (spark ? 1.8 : 1.3);
  vec3 haze = vec3(0.);
  for (int k = -4; k <= 4; k++) for (int m = -1; m <= 1; m++)
    haze += texture2D(tDiffuse, vUv + vec2(float(k) * uCell * 3., float(m) * uCell * 1.5) / uRes).rgb;
  haze /= 27.;
  float gm = spark ? 1. : uGlyph;
  vec3 glyphs = col * a * uBright * (.45 + .55 * l) * gm;
  gl_FragColor = vec4(src.rgb * uScene + haze * uHaze * (1. - uScene) + glyphs, 1.);
}
```

Why each piece matters:
- **Design-frame-locked grid (`uGrid`):** Anchors cells to the same world features at any container aspect ratio.
- **5-tap peak luminance:** Box-averaging loses thin bright glass bevels into black; peak sampling keeps specular edges alive.
- **Crisp white top squares (`idx > 6.5`):** Pushing solid `■` highlights and sparkles to pure white HDR (`1.3` / `1.8`) makes bright glints read as crisp diamond points rather than heavily tinted square blobs.
- **Linear show-through (`uScene ≈ 0.12`) and horizontal haze (`uHaze ≈ 0.25`):** Keeping ~12% of the linear physical glass render plus the 9 × 3 horizontal glow preserves 3D depth instead of flattening into noisy text.

## Step 3: Isolated hero compositing and subject treatments

Render each hero subject on its own layer into a full-resolution `HalfFloatType` target (`clearColor(0, 0)` with `scene.background = null`; optionally pre-render layer 0 with a `colorWrite: false` depth material when cubes should occlude parts of the hero).

When hero transforms and lighting are static between frames (e.g., once scroll settles), cache the hero render target behind a matrix + light + resolution signature and clip the compositing pass to each subject's projected screen bounding box plus effect margin (`softRadius` / `halationRadius` / `chroma` / cell glow).

### Default global subject treatment: 90s film photo print (grading under the look)

Use this treatment for realistic textured or matte hero objects so every scene reads as a different subject shot on the **same 90s film stock**, without forcing one rigid color preset onto contrasting materials. Separate the pass into three clean stages (**Input Transform -> Primary Grading -> Shared Show Look**) and never touch the glass background:

1. **Input Transform (scene-referred linear boundary):** Render live Three.js hero subjects into full-resolution `HalfFloatType` targets and composite every hero-attached overlay (liquid highlights, condensation, fingerprints, steam plumes, indicator lights) onto this linear buffer *before* Step 3 optics and grading. When an exceptional scene uses offline pre-rendered 8-bit sRGB/AgX plates, decode sRGB to linear light and restore bright specular headroom at this boundary so downstream optics and halation see valid linear energy. Keep the hero buffer full-frame (use projected bounding-box clipping for caching only, never hardcoded UV cutoffs).
2. **Primary Grading (per-scene creative freedom, upstream of the look):** Grade each hero subject *under the look* using `exposure`, `warmth`, `tint`, `contrast`, and `saturation` (expose separate grading groups in `SPEC` when a scene has two contrasting heroes). Tailor this primary balance freely to the material and lighting mood so the subject feeds cleanly into the film stock:
   - *Warm organic / classic film starting point:* `exposure: -0.05` to `0.0`, `contrast: 1.05`, `saturation: 1.15`, `warmth: 0.50`, `tint: 0.05`.
   - *Cool metallic / industrial starting point:* `exposure: 0.0`, `contrast: 1.08` to `1.11`, `saturation: 0.81` to `0.90`, `warmth: -0.15` to `-0.20`, `tint: 0.28` to `0.70`.
   - *Hybrid warm-accent + steel starting point:* keep `warmth` moderate (`0.05` to `0.25`) and `tint` lightly green (`0.08` to `0.20`), letting primary lighting and albedo carry material contrast rather than diluting the film stock.
3. **Shared Show Look (Display Prep invariants + bounded optics, uniform across the full hero):** Keep the three Display Prep layers cohesive across every scene, applied uniformly across the entire hero silhouette (adapt materials upstream via lighting and Primary Grading rather than attenuating grain, softness, or halation per material with masks):
   - **Print Film Emulation (PFE, locked hue family):** Preserve `#2e4a42` cyan-green shadows and `#ffd9a0` warm highlights (`split` in `0.12` to `0.20`), `fade` in `0.015` to `0.03`, and `roll ≈ 0.03`. Keep **toe protection** (`smoothstep(0.02, 0.14, l)`) on the shadow split so deep blacks stay rich and neutral instead of turning muddy green. Call `color.set(hex).convertLinearToSRGB()` when loading hex pickers into `shadow` and `highlight` uniforms.
   - **Lens Optics (bounded per shot):** Keep horizontal chromatic fringe (`chroma` in `1.0` to `3.0 px`) and 8-tap radial soft focus (`soft` in `0.25` to `0.61`, `softRadius` in `1.2` to `1.5 px`) within this envelope to match focal length and hero detail without going raw-sharp or blurry.
   - **Emulsion Physics (locked invariants):** Keep energy-triggered red-orange halation (`vec3(1.0, 0.32, 0.14)`, `halation` in `0.25` to `0.40`, `halationRadius` in `6` to `7 px`, `halationThreshold` in `0.85` to `0.90`) and midtone-weighted 24fps non-grid `filmGrain` (`grain` in `0.03` to `0.045`, `grainSize ≈ 2.4`, `grainColor ≈ 0.30`).

```glsl
const vec3 LW = vec3(.299, .587, .114);

vec3 grade(vec3 c, Grade G, vec2 px, float uTime){
  // Stage 2: Primary Grading (upstream balance into the film stock)
  c *= exp2(G.exposure);
  vec3 d = c / (1. + c);
  d = mix(vec3(dot(d, LW)), d, G.saturation);
  d *= vec3(1. + .12 * G.warmth - .04 * G.tint, 1. + .08 * G.tint, 1. - .16 * G.warmth - .04 * G.tint);
  d = (d - .5) * G.contrast + .5;
  // Stage 3: Shared Show Look (PFE split-tone with toe protection, print curve, 24fps grain)
  float l = clamp(dot(d, LW), 0., 1.);
  float toe = smoothstep(.02, .14, l);
  d += ((G.shadow - dot(G.shadow, LW)) * (1. - l) * (1. - l) * toe + (G.highlight - dot(G.highlight, LW)) * l * l) * G.split * 2.;
  d = G.fade + clamp(d, 0., 1.) * (1. - G.fade - G.roll);
  d += filmGrain(px, G.grainSize, G.grainColor, uTime) * G.grain * (.35 + 2.6 * l * (1. - l));
  d = clamp(d, 0., .985);
  return d / (1. - d);
}

// Per-hero optical pass in scene-referred linear space (tHero is premultiplied HalfFloatType):
vec2 ch = vec2(G.chroma * uPR, 0.) / uRes;
vec4 hero = texture2D(tHero, vUv);
hero.r = texture2D(tHero, vUv + ch).r;
hero.b = texture2D(tHero, vUv - ch).b;
vec4 softAcc = vec4(0.), halAcc = vec4(0.);
for (int i = 0; i < 8; i++) {
  float a = float(i) * .7854 + .39;
  vec2 o = vec2(cos(a), sin(a)) * uPR / uRes;
  softAcc += texture2D(tHero, vUv + o * G.softRadius);
  vec4 hb1 = texture2D(tHero, vUv + o * G.halationRadius);
  vec4 hb2 = texture2D(tHero, vUv + o * G.halationRadius * .45);
  halAcc += max(hb1 - G.halationThreshold, 0.) + max(hb2 - G.halationThreshold, 0.);
}
hero = mix(hero, softAcc / 8., G.soft);
float ha = clamp(hero.a * G.opacity, 0., 1.);
if (hero.a > .001) col = col * (1. - ha) + grade(hero.rgb / hero.a, G, px, uTime) * ha;
col += vec3(1., .32, .14) * dot(halAcc.rgb, LW) / 16. * G.halation * G.opacity;
```

**Look-parity check:** Inspect the final hero frame for neutral deep blacks (no green cast in dark crevices), recognizable cyan-green/warm-amber film separation in midtones and highlights, crisp red halation on bright specular edges, and uniform softness and 24fps grain across all hero materials. When working in a repository with shipped sibling scenes, compare keyframe stills side by side to confirm the new hero belongs to the same film stock.

### Non-grid 24fps film grain (mandatory formula)

Raw screen-aligned hash noise scaled up to multi-pixel grain creates a visible regular checkerboard grid. Always use 3-octave smooth value noise rotated off the pixel axes and stepped at 24fps:

```glsl
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + 1.), f.x), f.y);
}
vec3 filmGrain(vec2 px, float size, float colour, float uTime){
  float fr = floor(uTime * 24.);
  vec2 q = mat2(.8, -.6, .6, .8) * (px / size) + vec2(h12(vec2(fr, 1.7)), h12(vec2(fr, 9.2))) * 997.;
  float g = (vnoise(q) + vnoise(q * 2.17 + 17.3) * .6 + vnoise(q * .53 + 41.9) * .4) / 2. - .5;
  vec3 c = vec3(vnoise(q * 1.31 + 5.1), vnoise(q * 1.29 + 11.7), vnoise(q * 1.33 + 23.3)) - .5;
  return vec3(g) * 2.2 + c * colour * 1.6;
}
```

### Optional per-scene stylized treatment (opt-in only): pixel-brace stylization

This treatment is a **scene-specific special configuration**, not part of the default global style. Apply it only when a brief explicitly calls for a stylized digital or mechanical pixel-tile counterpart contrasting a realistic hero subject:

- **Clay shading pass:** Strip original UVs/textures and render the stylized model into its own `HalfFloatType` target (`techRT`) with a clean directional + Fresnel rim shader (`0.06 + 0.8 * dif + 0.3 * rim`, controllable light direction angle).
- **Cell quantization:** Anchor cells to `uGrid` and sample 5 taps per cell (`center` and `±0.3 * uCell`), accumulating alpha coverage `aSum` and weighted luminance `lSum`. Require `aSum > 2.2` so silhouettes stay sharp and completely opaque over black (nothing from the ASCII background leaks through).
- **Three-tier cell grammar** (`L = pow(clamp(lSum / aSum * uGain, 0., 1.), uContrast)`):
  1. **Bright (`L >= uHi`, default `0.45`):** Rounded inset solid tile (`sdRound`, `inset ≈ 0.12`, `radius ≈ 0.14`). Split into full ink (`#ffffff`) for top brightness and half-tone grey (`ink * 0.42`) for the lower `uHalf` (`0.35`) portion of the bright band.
  2. **Mid (`uLo <= L < uHi`, `uLo ≈ 0.30`):** 1px stroked rounded tile (`stroke: #757372`). When braces are enabled, draw the alternating `{` / `}` glyph inside in bright ink (`uInk * 0.85`, not dim stroke grey), inset cleanly within the inner stroke (`lp / (2.0 * h) * 1.15 + 0.5` masked by `step(sd, -sw)`).
  3. **Dark (`L < uLo`):** Bare monospace glyph from a 5-slot atlas `["·", ":", "+", "{", "}"]`, tinted from stroke toward ink as brightness rises.
- **HDR output brightness (`uBright`):** Multiply the final tile/glyph color by an HDR brightness gain (`uBright ≈ 2.4`, exposed in `SPEC`) before passing it through the subject's optional grade group and ACESFilmic tone mapping. Why: ACESFilmic compresses `1.0` linear down to dull light grey, so pushing bright tiles into HDR (`~2.4`) makes the white pixel squares pop crisply against the dark void.
- **Proximity spill light and outer glow:** If the scene has a bright optical focal event near the stylized subject, add Gaussian luminance boost `uTipI * exp(-sd2 * sd2)` to `L` *before* tier quantization so the tip brightens into solid tiles as the flash grows. Add a subtle 12-direction × 2-ring (`1.0` and `2.5` cells) outer glow (`uGlow ≈ 0.08`) around the subject silhouette.
- **Anti-striping sizing guard:** Ensure the rendered pixel cell size in device pixels stays well wider than the final pass's horizontal prism chromatic spread. If cells shrink too small, horizontal prism fringes bleed across the 1px vertical cell gaps while leaving horizontal gaps dark, making squares read as horizontal rows.

## Step 4: Optical focal accents and final lens finish

- **Optional optical focal accent (before final lens pass):** When the story reaches a peak contact or targeting beat, composite crisp optical accents in HDR space:
  - *Convergence starburst:* Tight warm-white Gaussian core (`vec3(1.0, 0.97, 0.92) * (exp(-r * r / 0.00015) * 3.0 + exp(-r * r / 0.002) * 0.4)` in aspect-corrected UV space) plus 8 thin rays of uneven deterministic length (`len = uLen * (0.5 + 0.5 * fract(sin(k * 12.9898) * 43758.5453))`, `w = 0.0012 + along * 0.012`), decaying smoothly with `exp(-perp * perp / (w * w)) * exp(-along / len)` (never a hard radial cutoff) and alternating even/odd strength (`1.0` vs `0.6`). Assign each ray its own single spectral tint `spectrum(fract(k * 0.37 + 0.1)) * 1.7` and blend from white at the center via `smoothstep(0.0, 0.03, along)` (never cycle the full rainbow along one ray, which looks like a neon pinwheel). Ramp in smoothly just before full contact (`lead` parameter) with gentle twinkle (`1.0 - twinkle * (0.5 + 0.5 * sin(t * 9.0) * sin(t * 5.3))`).
  - *Geometric targeting reticle:* Clean SDF crosshairs, nested rectangular frames, or marker highlights with subtle glow and chromatic shift, never text labels or numeric readouts.
- **Final lens pass (mandatory canonical formula, immediately before or incorporating `ACESFilmicToneMapping` + sRGB output):**
  - **Baseline defaults:** `uPrism = 0.004`, `uVig = 0.85`, `uExp = 0.0` (or linear `exposure = 1.0`), `uGrain = 0.02` (`finish.grain = 0` during web baking and re-injected live during playback; active in live workbenches and exported stills/posters), `uGrainSize ≈ 1.4` to `2.0`, `uGrainColor ≈ 0.3`. Do NOT shrink `uPrism` or `uVig` down to near-zero defaults.
  - **Scope rules:**
    1. Apply the 7-tap radial edge prism dispersion **only to the glass/ASCII background `tBg`** (never double-disperse the isolated hero layer, which already carries its own `chroma` fringe).
    2. Apply global exposure `exp2(uExp)` in **linear HDR space before tone mapping**, never after tone mapping (multiplying display values hard-clips highlights).
    3. Skip any optional 28-pair horizontal streak loop whenever `uStreak <= 0` (huge GPU win with identical pixels).
    4. Apply elliptical vignette and full-frame 24fps non-grid `filmGrain` across the entire frame (do NOT mask grain out in black areas with a brightness threshold; dark void needs faint organic texture).

```glsl
void main(){
  vec2 dc = vUv - .5, dir = dc * vec2(1., .35);
  vec3 bg = vec3(0.), wsum = vec3(0.);
  for (int i = 0; i < 7; i++) {
    float t = float(i) / 6.;
    vec3 w = spectrum(t);
    bg += texture2D(tBg, vUv - dir * uPrism * (t - .5) * 4.).rgb * w;
    wsum += w;
  }
  bg /= wsum;

  // Composite graded linear hero over bg here (or tone-map bg with ACESFilmic and hero with AgX/ACESFilmic):
  vec3 col = composeHeroOver(bg, vUv);
  col *= exp2(uExp);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  vec3 d = gl_FragColor.rgb;
  d *= mix(1., smoothstep(.95, .2, length(dc * vec2(1., 1.25))), uVig);
  float l = clamp(dot(d, vec3(.299, .587, .114)), 0., 1.);
  d += filmGrain(gl_FragCoord.xy, uGrainSize * uPR, uGrainColor, uTime) * uGrain * (.35 + 2.6 * l * (1. - l));
  gl_FragColor = vec4(max(d, 0.), 1.);
}
```
