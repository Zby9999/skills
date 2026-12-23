---
name: glass-ascii-3d
description: Build, tune, bake, and export derivatives for glass-cube sparkling-ASCII 3D scenes with retro-graded hero subjects. Use when creating a new 3D scene workbench, tuning glass/ASCII/film shaders, preparing Tripo or Blender hero models, baking scroll-bound web animations, exporting high-res stills or posters from a scene, or explaining this 3D workflow to a human.
---

End-to-end playbook for building real-time Three.js 3D scenes set in a dark glass-cube sparkling-ASCII world with crisp, retro-graded hero subjects, tuned in a standalone workbench, optionally baked for smooth scroll-bound web playback, and reused cleanly for high-res stills and posters.

## Core working rules

Apply these rules on every branch. Each exists to prevent a specific failure mode.

1. **Match the user's language in plain speech.** Reply concisely in the user's conversation language. Write all workbench transport labels and `SPEC` folder/control labels in everyday words in that same language so a designer can tune the scene without decoding shader variables, while leaving third-party library chrome (such as DialKit's built-in buttons) unpatched.
2. **Preserve visual fidelity first.** Treat 1:1 visual parity across workbench, baked web playback, and exported stills as the top constraint. Optimize performance only when the rendered picture stays visually identical.
3. **Never steal the user's window focus.** Run visual checks, benchmarks, baking, and still captures with headless Chromium (Playwright) or an isolated tab. Leave the user's active browser windows untouched.
4. **Verify every change visually before reporting.** After building or editing shaders, timing, models, or bakes, capture keyframe screenshots (and check loop seams or debug layers) and inspect them directly. Confirm zero console errors.
5. **Confirm ambiguity before coding and never ship unasked.** Clarify unclear creative or structural choices before writing code. Keep draft storyboards and heavy local assets out of production builds. Commit, push, or deploy only when explicitly requested, staging only your own changed files.
6. **Never design from placeholder copy.** Check comments or briefs for placeholder markers before referencing any page copy. Derive visual concepts from the theme intent and the user's stated direction, never from temporary filler text.
7. **Keep a single source of truth for parameters (`SPEC`).** Store every tunable value once in a typed `SPEC` file. Both DialKit and production code read from that same mutable `feel` object every frame. When the user finishes tuning, write their chosen values back as the new defaults.

## Explaining the workflow to humans

This skill serves both agents executing the pipeline and humans learning how it works:

- **At every stage transition**, include two or three short, plain sentences stating what this stage produces and why the pipeline does it this way (skip raw GLSL or FFmpeg flags unless asked).
- **When a human asks why a rule exists or what a control or technique means**, explain the cause and effect with a concrete visual or photographic analogy (for example, explaining film halation as the red halo around bright lights on film, or explaining coarse-to-fine frame packing as loading every eighth page of a flipbook first so scrubbing responds right away).

## Branch router

Identify which branch the user's request belongs to, then load ONLY the reference files needed for that branch or current stage. Do not pull later stages into context until the current stage passes its gate.

### Branch A: Build a new 3D scene (stage-gated)

Follow the stages in order. Stop for human review at the end of Stage 2 before moving to Stage 3, because baking or wiring into an app before visual sign-off wastes render time and invites rushing the look.

1. **Stage 1: Concept, asset plan, and model preparation**
   - Load [`references/asset-prep.md`](references/asset-prep.md) before sourcing, inspecting, or modifying 3D models.
   - **Creative direction:** Base scene concepts on classic sci-fi films (cyberpunk connections are a bonus, never a blocker) or iconic art compositions. Avoid horror or grotesque imagery. Borrow only camera grammar, pacing, and mood. Build original hero objects and keep film stills, third-party logos, titles, and explanatory text readouts out of the rendered frame.
   - **Completion gate:** Creative beats (three-beat scroll entrance plus seamless loop concept) are agreed, hero assets are acquired at full resolution (never prematurely decimated for web weight), inspected from multiple angles, and normalized around functional contact or pivot anchors.

2. **Stage 2: Standalone workbench and two-step visual build**
   - Load [`references/workbench-contract.md`](references/workbench-contract.md) and [`references/visual-system.md`](references/visual-system.md).
   - Always build inside a standalone black-background HTML workbench first, never directly inside a host web app.
   - Follow the **two-step background build** strictly:
     - **Gate 2a (Glass foundation):** Build and verify the pure physical glass cubes, glass-only refracted sunbeams, spatial motion flow, velocity motion blur, glare cap, and bloom with the ASCII pass switched OFF (`Layer view: Glass before ASCII`). Confirm clean glass edges, highlights, and motion blur via headless screenshots before enabling ASCII.
     - **Gate 2b (Full composition):** Enable the canonical linear HDR sparkling-ASCII pass (Step 2), composite isolated hero subjects graded under the shared 90s film Show Look (Step 3, tailoring upstream primary balance per subject while keeping the Show Look intact, or applying an opt-in stylized treatment when requested), add optional optical accents, and finish with the canonical final lens pass (Step 4) from `references/visual-system.md`. Keep background ASCII behind the hero silhouette and foreground cubes clear of key hero details.
   - **Completion gate:** Headless captures at `p = 0`, `0.35`, `0.7`, `1.0` and a loop timestamp show zero console errors, clean hero framing, natural non-grid grain, exact target canvas dimensions positioned left of the DialKit panel, and all controls in plain language. Present the workbench for human tuning and sign-off. Stop here unless the user asks to integrate/bake for web or export derivatives.

3. **Stage 3: Web integration, baking, and progressive playback** (only when shipping to a web page)
   - Load [`references/bake-and-playback.md`](references/bake-and-playback.md).
   - Port the signed-off engine without changing visual math, enforce mathematical loop periodicity (or split a one-shot lead-in from the seamless loop), bake at `1x` and `1.5x` with `grain = 0`, pack entrance frames coarse-to-fine, and wire live 24fps WebGL grain playback.
   - **Completion gate:** Side-by-side 1:1 visual check between live workbench and baked web playback passes, loop seam has zero jump, scroll timing keeps key story beats inside the viewport, and WebGL contexts clean up cleanly on unmount.

### Branch B: Export derivatives from an existing scene (stills, posters, variants, Figma)

- Load [`references/derivatives.md`](references/derivatives.md).
- Reuse the scene's unified engine (`renderAt`, `feel`, overridable pixel ratio) via headless capture instead of screenshotting compressed video or editing production source files.
- **Completion gate:** A preview frame is visually checked for clean framing, active film grain, and absence of awkward foreground obstructions before batch-rendering all target sizes or uploading to design tools.

### Branch C: Explain the pipeline or teach a concept

- Load only the specific reference file covering the user's question (`visual-system.md`, `asset-prep.md`, `workbench-contract.md`, `bake-and-playback.md`, or `derivatives.md`) and translate the mechanisms into plain, cause-and-effect language tailored to someone unfamiliar with 3D graphics or web video engineering.

## Optional worked examples (on-demand only)

- When working in a repository that includes existing shipped scenes and you want a concrete code reference for a specific pattern (converging ring, picture-in-lens surgery, procedural Blender architecture, orbital docking, articulated vehicle transformation, or coarse-to-fine baking), load [`references/case-studies.md`](references/case-studies.md) to locate the matching single scene. Do not load it by default for every request, and never copy scene-specific parameters blindly onto a new subject.
