# Concept direction and 3D asset preparation

How to choose a scene concept, source or build 3D hero models, fix AI scan defects, and rig models so tuning and animation stay predictable.

## Creative direction and originality boundaries

- **Source inspiration:** Start from classic sci-fi films (cyberpunk connections are a plus when fitting, never a hard requirement) or iconic art compositions. Avoid horror, gore, or grotesque visual tropes.
- **Borrow grammar, never IP:** Borrow camera framing, shot pacing, lighting mood, and silhouette rhythm. Design all hero objects as original models. Keep film stills, recognizable brand logos, movie titles, and decorative numeric/text readouts out of the rendered picture (subtle credit attribution belongs outside the scene canvas as muted page typography).
- **Three-beat narrative + seamless loop:** Structure every scene around a clear three-beat entrance tied to scroll progress `p` (`0 -> 1`) that resolves into an endless motion state at `p = 1`:
  1. **Establish / approach** (subject enters or reveals from off-frame or wide distance)
  2. **Focus / build tension** (camera move, alignment, transformation, or targeting beat)
  3. **Resolve / lock-in** (peak interaction or settled hero state that hands off cleanly into the continuous loop)

## Modeling decision rule: Tripo first, Blender for crisp geometry

1. **Default to image-guided Tripo models.** For organic forms, complex sculpted silhouettes, clothed/textured subjects, or retro industrial forms with rich surface curves, prepare strong reference images first and generate the GLB with Tripo.
2. **Keep full-resolution models when the scene will be baked.** Why: baked web delivery ships AVIF frames and MP4 video, never the 100MB+ GLB. Decimating a Tripo scan for "web load size" destroys surface details, smooth bevels, and close-up legibility for zero production benefit. Only optimize textures/meshes if the scene will ship strictly as live runtime WebGL.
3. **Use Blender (Blender MCP or headless Python scripts) only for clear geometric forms or surgical repairs:**
   - **Real-time GLB first; offline 2D image sequences only as a last resort:** Export Tripo and Blender hero models as `.glb` and render them live inside Three.js `HalfFloatType` targets by default. Real-time GLB rendering preserves full linear HDR highlights for 90s film halation, enables live lighting/camera tuning in DialKit, and supports lossless high-DPR poster/still exports in Branch B. Fall back to offline Cycles pre-rendered sprite sheets or sequences only when a scene genuinely requires complex fluid simulation or thick ray-traced glass refraction that Three.js cannot match live, and apply the sRGB-to-linear / halation-headroom rules in `references/visual-system.md` Step 3.
   - **Direct Blender generation:** Appropriate when the hero object has clean, crisp geometric shapes (stacked rectilinear modules, louvers, bezels, machined cylindrical barrels, fins, or mechanical wheels).
   - **Hybrid Tripo + Blender surgery:** Keep the full-resolution Tripo body for complex organic/curved surfaces, and replace only the specific localized failure zones in Blender:
     - *Close-up optical/engraved details* that Tripo textures blur: discard the scan's blurry region in the fragment shader or Boolean-cut it in Blender, and drop in a 1:1 high-segment procedural Blender lathe part plus crisp canvas-drawn lettering.
     - *Articulated or transforming sub-parts* (retractable wheels, flush sliding covers, hinged wings): Tripo meshes are triangle soup with open/overlapping shells that tear apart when animated. Cut clean openings along panel lines, build closed procedural moving parts with exact hinge/slide pivots, and export named glTF nodes driven by scroll progress `p` in code.
     - *Lumpy flat surfaces:* Apply bilateral normal smoothing in headless Blender rather than heavy decimation.

## Multi-angle inspection and measurement before wiring

Never drop an untrusted GLB directly into the main scene and guess offsets blind:

- **Inspect from 6 angles:** Render a quick multi-view contact sheet (front, back, left, right, top, 3/4) or run a lightweight local viewer page to verify proportions, texture sharpness, back-face holes, and close-up fidelity at target camera FOV.
- **Measure exact local coordinates:** When a scene needs precise alignment (lens center, docking collar, hinge axis, fingertip contact point), run a small measurement script (raycast or orthographic readback) to extract exact local coordinates and radii rather than eyeballing magic offsets.

## Anchor-based normalization and rigging

Normalize every loaded GLB immediately inside `GLTFLoader.load` so DialKit controls behave intuitively:

1. **Bake scene-graph transforms once:** Call `gltf.scene.updateMatrixWorld(true)`, clone mesh geometry, and apply `o.matrixWorld` so local coordinates are flat and predictable.
2. **Pin functional anchors, not bounding-box centers:** Translate the model's base/origin (e.g., wrist, chassis center, or mounting point) to `(0, 0, 0)`, align its primary axis, and measure its exact functional contact landmark (`tipLocal`, docking port, or focal point).
   - **Why:** In `pose()`, rotate and scale the model *around the contact landmark* (`root.position = target - rotate(tipLocal * size)`). That way, when a human adjusts size, tilt, yaw, or roll in DialKit, the contact point stays locked in place instead of drifting off target.
3. **Flip triangle winding when mirroring:** If a model is mirrored along one axis (e.g., `g.scale(1, 1, -1)` to turn a left part into a right part), swap index pairs `(ix[i+1], ix[i+2])` across every triangle. Without winding reversal, normals invert and faces cull inside-out.
4. **Compute exact off-frame start distances with frustum marching:** When subjects must start completely outside the viewport at `p = 0`, never hardcode arbitrary travel distances that break when framing or size changes. Project the camera's `THREE.Frustum` and march the posed subject backward along its approach vector in small increments (`0.1` units) until `frustum.intersectsBox` turns false, then cache that distance keyed by pose + camera parameters.
5. **Group paired subjects around their shared midpoint and compose strong diagonals:** When two elongated subjects reach toward a shared central contact point, inspect handedness and silhouette direction during the 6-angle check (mirroring with triangle winding reversal whenever opposing parts need matched silhouette reading), frame them along bold opposing diagonals entering from opposite corners rather than flat horizontal edges for stronger compositional tension, and expose a single shared `turn` control that rotates both around their meeting midpoint so relative alignment stays intact while framing is adjusted.
6. **Track and dispose GPU resources:** Collect every loaded texture, geometry, and material into disposal arrays so `engine.dispose()` leaks zero VRAM.
