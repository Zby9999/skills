# Exporting derivatives: high-res stills, posters, clean variants, and Figma assets

How to produce crisp static images, multi-aspect crops, layer-cleaned variants, and poster compositions directly from an existing 3D scene without editing production code or screenshotting compressed video.

## Core principle: render from the live engine, never from baked video

Always render stills and posters by running the scene's live Three.js engine in headless Chromium at elevated resolution (`window.__pixelRatio`), never by grabbing frames from baked `.mp4` or `.avif` files.

**Why:**
1. Baked web assets cap pixel ratio at `1.5x` and strip film grain (`grain = 0`). Upscaling them for 4K posters or print turns ASCII characters and hero textures soft.
2. Because every scene obeys the unified engine contract (`renderAt`, design-frame `fit` scaling, overridable `__pixelRatio`, and runtime-mutable `feel`), raising `__pixelRatio` to `4.5` or `5.33` renders native 4K+ geometry, razor-sharp ASCII glyph textures, and active film grain in seconds with zero edits to production source files.

## Workflow 1: Multi-size 4K/2x still frames

1. **Pick the exact hero moment:** Choose a deterministic `(p, t, loop)` timestamp where the hero silhouette reads clearly and any one-shot intro/lead-in has settled (for example, `p = 1.0`, `loop = 2.0`, or past `LEAD_S` if the scene has a lead-in).
2. **Parity sanity check at 1x first:** Render a single 1x preview frame and visually compare it against the approved live workbench (or baked web output). Confirm framing, lighting, model/font loading, and active film grain (remember: stills *include* film grain, unlike web bakes).
3. **Compute native target pixel ratio:**
   - Suppose the scene's design canvas is `850 × 480` and you need a `3840 × 2168` (`850:480` site ratio) still: set `window.__pixelRatio = 3840 / 850` (`≈ 4.52`) before calling `create(canvas)`.
   - For taller or squarer target crops (for example `3:2`, `4:3`, `1:1`, `4:5`, `9:16`):
     - **Center-crop approach (default for consistent visual scale):** Render at high enough `__pixelRatio` (e.g., `5.33` so the shorter axis exceeds target height), then center-crop to each target aspect ratio. Always explicitly tell the user when non-native aspect ratios are center-cropped vs re-composed.
     - **Re-composed approach (when the user wants full hero breathing room in portrait, square, or extra-wide posters):** Resize the live canvas host to the exact target aspect ratio so design-frame cover scaling (`fit`, `uGrid`, `camera.fov`) re-frames the camera and keeps pixel/ASCII cell proportions intact, then optionally adjust camera distance/offset inside the headless script only. Never pad wide or non-native aspect ratios with cheap feathered black gradient masks to hide frame edges; adjust the 3D framing directly so real glass cubes extend naturally to the edges.
4. **Save high-quality outputs:** Export lossless PNG during capture; convert to high-quality JPEG (quality `95`) or PNG depending on destination size limits (e.g., Figma image upload limits).

## Workflow 2: Non-destructive clean variants (removing foreground clutter, toggling layers)

Static stills often reveal visual elements that feel great in motion but look distracting when frozen (for example, foreground glass cubes passing right over a hero object's surface).

Follow this strict order:

1. **Inspect the scene code first** to identify how the distracting element is generated (a separate cube group, a layer, an optical accent, or a transient time window).
2. **Prefer a naturally clean timestamp** if one exists in the loop without losing the hero pose.
3. **Otherwise override `feel` strictly inside the headless capture page** (for example, setting `feel.cubes.front = 0` or toggling an accent off right before `renderAt()`). Leave project source files untouched and uncommitted.
4. **Verify a small preview first:** Render one 16:9 preview PNG and inspect it directly to verify the unwanted element is gone, no black holes or broken depth masks remain, and background glow/ASCII parity still looks right. Only then batch-render all target sizes.
5. **Report exact deltas:** Tell the user how the element was removed and note any subtle side effects (for example, slightly reduced bloom glow right behind where foreground cubes used to sit).

## Workflow 3: Multi-scene posters and light/dark branded layouts

When composing one or more 3D scenes into a branded poster (such as a 16:9 hero collage with a wordmark/logo, or a print/social graphic):

1. **Build in a dedicated isolated branch or standalone HTML page** so the production landing layout stays untouched.
2. **Lock the canvas container to the exact target aspect ratio** (for example `16:9` at `3840 × 2160` export resolution) with clean background fill outside the frame if the preview window has a different ratio.
3. **Composite crisp vector/typography above WebGL:** Draw brand logos, hairlines, and framing strokes at native high DPR over the WebGL canvas (or via an HTML/Canvas2D overlay composited into the final export canvas) so typography never softens through 3D post-processing.
4. **Support theme variants cleanly via URL query** (for example default light gradient background with dark borders/logo vs `?theme=dark` preserving the original black composition) and add a one-click PNG export button backed by lossless high-res rendering.
5. **Verify the exported file itself:** Run a headless export at full target resolution (e.g., `3840 × 2160`), open and inspect the saved PNG, and confirm dimensions, background gradient, logo alignment, and absence of clipping or half-rendered frames.

## Workflow 4: Uploading still sets to Figma (when requested)

When the user asks to place multi-size stills into a Figma canvas:

1. **Inspect current canvas layout first:** Read the target section and existing rows before writing (users frequently reorganize or move sections between turns).
2. **Match existing row geometry and naming conventions:** Keep consistent `x` alignment, vertical row gaps, horizontal frame gaps, `@2x` display scaling (full pixel resolution stored in the image fill, displayed at half size in Figma frames), and clear names containing the scene, variant, aspect ratio, and exact pixel dimensions.
3. **Expand parent Section height if needed** without disturbing existing rows.
4. **Verify every single frame after upload:** Check programmatically that each frame's uploaded image pixel dimensions match the frame's title (catching off-by-one array indexing bugs common in shell loops) and inspect a Figma canvas screenshot confirming zero blank, black, or misplaced frames.
