# Web integration, baking, and progressive playback

How to ship a signed-off standalone workbench to a production web page with 1:1 visual fidelity, smooth scroll scrubbing, seamless infinite looping, fast first-visit loading, and safe GPU/memory budgets.

## Why bake instead of shipping live WebGL for every section

Multiple simultaneous Three.js scenes with physical glass transmission, half-float render targets, velocity buffers, bloom, and multi-million-triangle Tripo models saturate laptop GPUs and blow past mobile WebGL context limits (often 8 contexts total). Pre-rendering turns an expensive 3D render graph into:
- **Scroll-scrubbable entrance frames** (120 to 180 AVIF stills packed into one progressive file) driven forward and backward directly by scroll position.
- **A seamless loop video** (H.264 MP4) taking over once scroll completes the entrance.
- **A tiny live WebGL grain shader** re-injecting 24fps film grain and linear supersampling on top.

Keep a `?live` query flag in the host component so developers can compare live WebGL against the baked player 1:1 at any time.

## Scroll timing and viewport visibility rules

- **Center-based scroll range:** Drive entrance progress `p` from the scene container's vertical center relative to viewport height (`startAt = 125%` as the box enters from below, `doneAt = 55%` slightly above viewport center, total span `70%` of viewport height).
- **Keep core story beats inside the viewport:** Never let a critical reveal (model entry, lights starting to flash, docking approach, transformation start) finish while the box is still near or below the bottom viewport edge. If the opening beat plays too early during scroll, either:
  - Add a subtle lead-in framing segment (e.g., first 30% to 43% of entrance builds up space/approach so core action starts once box center clears the bottom 5% of the viewport), or
  - Apply a monotonic progress curve or deterministic scroll plateau (`holdSpan` measured in viewport height %, never wall-clock seconds, so fast scrolling never skips a pause beat).
- **Multi-scene focus budget:** On pages with stacked scenes, mount active players only for the `2` boxes nearest viewport center (with a 500 ms unmount grace period to avoid thrashing on micro-scrolls). Render each box's own `0000.avif` (before midpoint) or final entrance frame (after midpoint) underneath as a static `<img>` still, keeping the `<canvas>` invisible until its first frame draws so scrolling away and back never flashes black or grey.

## Mathematical loop periodicity (zero seam jumps)

A loop that jumps visibly every 10 seconds ruins the illusion. Design periodicity into the math *before* baking, and verify both seams: the **final entrance frame -> first loop frame** handoff (matching pose and velocity so scroll completion never stutters) and the **loop end -> loop start** wrap seam:

1. **Exact periodicity (best, zero crossfade needed):**
   - *Rotating rings or orbits:* Divide the cluster into `SECTORS` identical rotational copies (`k = i % SECTORS`, angle offset `k * 2π / SECTORS`). Set angular velocity to `2π / SECTORS / LOOP_S` and align tumble/bob frequencies to exact multiples of `2π / (SECTORS * LOOP_S)` so after `LOOP_S` seconds every cube lands on the exact pose of the next sector's cube.
   - *Linear streams or drifting fields:* Wrap cube positions modulo an integer number of box lengths off-screen, set rotation speeds to whole revolutions per `LOOP_S`, and drive periodic shimmer/sparkle clocks modulo `LOOP_S` or via smooth sinusoidal clocks.
   - *Loop motion blur wrap:* Compute the velocity blur of loop frame `0` from loop frame `N - 1` (the end of the loop) so motion blur continuity across the wrap point is exact.
2. **One-shot transition (`lead.mp4` + `loop.mp4`):** If the scene has post-entrance settle motion that should only play once (e.g., final acceleration, cleared lanes exiting view, glide easing in), bake a short `lead.mp4` played once after the entrance, handing off on `ended` into a mathematically periodic `loop.mp4`.
3. **1-second sRGB crossfade fallback:** When non-periodic wall-clock elements (random beam wobble, free sparkles) remain over an otherwise periodic motion base, crossfade the final `1 s` of the loop into the `1 s` immediately preceding loop start inside the capture page (8-bit sRGB canvas alpha blend).

## Headless baking recipe

Run baking via headless Chromium (`playwright-core` with `--use-angle=metal --ignore-gpu-blocklist`) and `ffmpeg` (`libaom-av1` + `libx264`). Either point Playwright at the local dev server (`?live`) or bundle the scene with `esbuild` and serve it from a tiny Node HTTP server inside the bake script (essential when streaming 150MB+ local GLBs that exceed Playwright route limits). Verify custom fonts and models have finished loading before capturing frame 0.

### Pre-bake setup

- **Disable film grain (`feel.finish.grain = 0`):** Why: high-frequency random grain destroys AVIF/H.264 compression (roughly doubling file size) and looks frozen like printed paper when scrubbed. Re-inject live grain in the web player instead.
- **Render two resolution sets:**
  - `1.5x` set (for retina/large desktop boxes, e.g., `1275 × 720` for an `850 × 480` box, or `1800 × 930` for `1200 × 620`)
  - `1x` set (for phones and 1x displays, e.g., `850 × 480` or `1200 × 620`)
  - The player selects `1x` whenever `box.clientWidth * min(dpr, 1.5) <= x1.w * 1.05 && box.clientHeight * min(dpr, 1.5) <= x1.h * 1.05`, cutting mobile download and decode cost in half with zero visual drop.
- **Append `TAIL = 15` loop frames after entrance frames:** Capture entrance frames `0 .. N - 1`, then immediately save loop frames `1 .. 15` (at 30 fps = 0.5 s) as AVIF stills `N .. N + 14`.
  - **Why:** Calling HTML `<video>.play()` often stalls presentation for ~250 ms while its internal clock advances, causing a visible freeze and skip right where scroll ends. Playing those 15 AVIF tail frames on a wall clock bridges the gap seamlessly until `requestVideoFrameCallback` confirms `mediaTime * 30 >= tail() - 0.5`.

### Encoding matrix and hard-won gotchas

| Asset | Codec & flags | Why these exact flags |
|---|---|---|
| Entrance + tail stills (`0000.avif`..`NNNN.avif`) | `libaom-av1 -still-picture 1 -pix_fmt yuv444p -crf 32..41 -cpu-used 4` (8-way parallel) | **4:4:4 chroma is mandatory.** WebP and 4:2:0 chroma subsampling smear 1 px pixel-cell borders and chromatic fringes. |
| Loop video (static framing with fine pixel/ASCII edges) | `-vf scale=iw*2:ih*2:flags=neighbor -c:v libx264 -preset slow/veryslow -crf 28..32 -level:v 5.1 -pix_fmt yuv420p -movflags +faststart` | H.264 `yuv420p` halves chroma resolution; 2x nearest-neighbor scaling protects sharp 1 px colored ASCII edges. **`-level:v 5.1` is mandatory:** at ~3600 px wide, x264 otherwise selects Level 6, causing macOS hardware decoders to freeze a few seconds into playback. |
| Loop video (whole frame continuously turning/moving) | `-vf crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0 -c:v libx264 -preset slow -crf 20 -level:v 5.1 -pix_fmt yuv420p -movflags +faststart` | When the entire hero and background move every frame, doubling pixel count wastes bitrate and softens hero detail. Native even-pixel dimensions (e.g., `1275 -> 1274`) at CRF 20 stay much sharper at the same file size. |

Replace output directories atomically only after render and encode both succeed. Support `SETS=1x|1.5x`, `KEEP=<dir>`, and `REUSE=1` environment variables so re-tuning compression does not re-render WebGL frames.

## Coarse-to-fine binary packing (`.pack`) and progressive streaming

Fetching 120 to 180 individual AVIFs swamps browser connection queues and causes blank frames on first scroll. Pack each entrance folder into a single content-hashed binary (`<name>.<sha256-10>.pack`) before dev and build using the vendored CLI [`scripts/pack-entrances.mjs`](../scripts/pack-entrances.mjs) and pair it with [`scripts/baked-frames.ts`](../scripts/baked-frames.ts) (streamed pack store) and [`scripts/baked-picture.ts`](../scripts/baked-picture.ts) (live 24fps WebGL grain canvas):

- **Binary layout:** `[4-byte uint32LE headerLen][UTF-8 JSON {"f":[[frameIdx, byteLen], ...]}][concatenated AVIF bytes]`.
- **Progressive frame ordering:**
  1. Keyframes first: `[0, (optional holdAt frame), frames - 1]`.
  2. Coarse sweep: halving gaps `64, 32, 16, 8`. Record this byte offset as `coarse` (~10% of total bytes, enough for smooth early scrubbing across the whole entrance).
  3. Loop tail frames (`frames .. frames + 14`).
  4. Fine fill: halving gaps `4, 2, 1`.
- **Streaming prefetch strategy:**
  - Wait until page `load` and `requestIdleCallback` (skip prefetch under `navigator.connection.saveData` or `2g`).
  - Fetch HTTP `Range: bytes=0-<coarse-1>` for upcoming scenes within 3 viewports ahead (nearest first), then fetch remaining bytes once no currently visible player is actively reading.
  - Stream chunks via `response.body.getReader()`, resolving individual frame `Blob` promises the instant each frame's bytes arrive.
  - Keep compressed `Blob`s cached at module scope for the page's lifetime (so re-entering a scrolled-past box never re-downloads or flashes grey), while each mounted player keeps at most `KEEP = 12` decoded `ImageBitmap`s around `want` and calls `.close()` on distant bitmaps.
  - Gate `<video>.src` assignment behind `entrancesIn(dir)` (and optional progress threshold like `p >= 0.25`) so multi-megabyte loop videos never steal bandwidth from scroll-entrance packs.
  - **Throttled-network and cache-disabled verification:** Before sign-off, test the baked web page with network throttling enabled and browser cache disabled while scrolling forward and backward repeatedly across scenes. Confirm that entrance frames arrive before the scene reaches mid-viewport and that scrolling away and back never flashes blank or grey.

## Live-grain WebGL playback and artifact defenses

Draw entrance `ImageBitmap`s and `<video>` frames through a tiny raw WebGL1 shader canvas (with a 2D `imageSmoothingQuality = "high"` fallback when WebGL is unavailable):

1. **24 fps live grain re-injection:** Step grain time at `24 fps` (`0` under `prefers-reduced-motion: reduce`), redrawing the canvas only when the source frame changes or the 24 fps grain step advances.
   - *If the live scene added grain before ACES Filmic tone mapping:* Analytically invert sRGB and ACES Filmic (`unfit()` quadratic + inverse `ACES_OUT`/`ACES_IN` 3×3 matrices), substitute a calibrated near-black floor (`BLACK ≈ 0.0004`) where shadows crushed to 0 so pure blacks still receive subtle speckle, add matching linear noise, and re-apply ACES + sRGB.
   - *If the live scene added grain after tone mapping:* Apply the same multi-scale rotated value noise directly in display space weighted to midtones.
2. **4×4 linear-light supersampling (`uFoot > 1.01`):** Whenever a baked frame is drawn smaller than its native resolution (narrow windows or 1x screens), a single bilinear texture tap skips some 1 px gaps and doubles others, creating horizontal stripe moire on ASCII/pixel art. Detect downscaling (`uFoot = 1 / coverScale > 1.01`) and average a 4 × 4 sub-pixel grid in linear light (`decode -> average -> encode`).
3. **Even crop parity at 1:1 scale:** When the canvas matches the source at ~1:1 pixels, force `(SRC.w - W) % 2 === 0` and `(SRC.h - H) % 2 === 0` so centered cropping never lands on half-pixel boundaries and blurs vertical 1 px lines.
4. **WebGL context cleanup without breaking React dev remounts:** On player `dispose()`, release textures/buffers/programs immediately, then lose the GL context inside `setTimeout(() => { if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext(); })`. Waiting one tick survives React StrictMode double-mounts while freeing contexts promptly so mobile browsers stay well below the 8-context cap.

## Local-only assets and host deployment hygiene

- Keep multi-hundred-megabyte source GLBs and local storyboards excluded from git and production deploys (use `.vercelignore` / `.gitignore` and a build-time cleanup script that strips dangling local symlinks in `public/models/` once baked media replaces live loading).
- When multiple live WebGL scenes coexist under `?live`, guard with a single-active-frame arbiter (`one-scene-at-a-time`) and optionally share one `THREE.WebGLRenderer` (copying a 2D still snapshot before transferring the canvas to another box).
- On Apple GPUs, measure step timing via 1×1 `readRenderTargetPixels` syncs rather than `EXT_disjoint_timer_query_webgl2` (which reports unreliable per-pass timings on Apple silicon). Never read the default framebuffer when benchmarking; it blocks on display vsync.
