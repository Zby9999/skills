# Reference case studies (on-demand worked examples)

Load this file ONLY when you want to inspect an existing worked implementation of a specific pattern (motion grammar, hybrid Blender surgery, optical accent, or baking script) inside a local workspace that contains these scenes. Every rule needed to build a brand-new scene from scratch already lives in the five core reference files; treat these scenes as optional concrete examples, never as rigid templates to copy verbatim.

## Scene index by architectural pattern

| Scene | Primary archetype and techniques demonstrated | Standalone workbench | Production engine and SPEC | Bake script |
|---|---|---|---|---|
| **Partnership (Workspace)** | Converging 13-sector periodic glass ring + endless edge stream, frustum-marched paired hero approach, opt-in pixel-brace stylization contrasting a default 90s film hero, 8-ray spectral starburst with tip spill lighting, hero RT caching and screen-rect clipping | `landing/prototypes/workspace-bg/index.html` | `landing/src/components/landing/workspace/scene.ts`, `workspace-scene-feel.ts`, `WorkspaceBaked.tsx` | `landing/scripts/bake-workspace.mjs` |
| **Resolution** | Full-res Tripo body + surgical Blender optical lens replacement (`lens.glb`), secondary camera rendered inside the alpha-0 lens glass ellipse, `PU` world-scale conversion, geometric SDF targeting reticle without text labels, scroll hold windows | `anti-slop-storyboard/resolution/scene/` | `landing/src/components/landing/anti-slop/scenes/resolution.ts`, `resolution-feel.ts`, `ResolutionBaked.tsx` | `landing/scripts/bake-resolution.mjs` |
| **Intelligence** | Direct procedural Blender modeling (`anti-slop-storyboard/intelligence/blender/build_sample.py`), instanced emissive seam lamps with `RectAreaLight` bounce, multi-phase glass flow (radial pull -> fast leftward stream -> stop -> calm drift), ACES glass + AgX hero compositing, subframe motion blur | `anti-slop-storyboard/intelligence/scene/` | `landing/src/components/landing/anti-slop/scenes/intelligence.ts`, `intelligence-feel.ts`, `IntelligenceBaked.tsx` | `landing/scripts/bake-intelligence.mjs` |
| **Synthesis** | Full-res paired Tripo orbital docking (`station.glb`, `craft.glb`), rolling camera lock onto a spinning hero with counter-rotating sector-symmetric glass field, symmetry-axis cube tumbling for exact loop periodicity, opening clearance bubble around hero bodies | `anti-slop-storyboard/synthesis/scene/` | `landing/src/components/landing/anti-slop/scenes/synthesis.ts`, `synthesis-feel.ts`, `SynthesisBaked.tsx` | `landing/scripts/bake-synthesis.mjs` |
| **Malleability** | Hybrid Tripo + Blender articulated transformation (`car_t2.glb` with folding wheels, flush sliding arch covers, and hinged sill wings), progress-integrated directional wind-tunnel glass stream, retro flickering emissive headlights + default 90s film print | `anti-slop-storyboard/malleability/scene/` | `landing/src/components/landing/anti-slop/scenes/malleability.ts`, `malleability-feel.ts`, `MalleabilityBaked.tsx` | `landing/scripts/bake-malleability.mjs` |

## Shared playback and packing references

- **Coarse-to-fine `.pack` builder:** `landing/scripts/pack-entrances.mjs`
- **Live 24fps WebGL film grain + 4x4 linear supersampling canvas player:** `landing/src/components/landing/workspace/baked-picture.ts`
- **Progressive frame fetcher and pack decoder:** `landing/src/components/landing/baked-frames.ts`, `landing/src/components/landing/baked-packs.ts`
- **Shared WebGL renderer coordinator:** `landing/src/components/landing/shared-renderer.ts`

## How to use these references safely

1. **Read only the one scene matching your specific mechanism** (for example, check `malleability.ts` for articulated glTF node animation or `resolution.ts` for a picture-in-lens pass) rather than pulling all five engines into context.
2. **Reuse mechanisms, never scene-specific parameters or framing.** Always re-measure your own GLB anchors, camera FOV, lighting intensity, and timing beats for each new subject.
3. **Skip this file completely when running blind evaluations or working in repositories where these local paths do not exist.**
