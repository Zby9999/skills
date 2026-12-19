---
name: setup-ui-gates
description: "Install permanent, fail-closed browser physics gates into a web repo."
disable-model-invocation: true
---

# Setup UI Reality Gates

Turn universal web UI invariants into permanent, fail-closed scripts owned by the repo. Read [`RECIPES.md`](RECIPES.md) in Step 2 for exact launch, CDP, and sampling recipes.

## 1. Interview the repo

Inspect `package.json`, build configs, and source directly:

- **Stack & commands**: package manager, framework, production build, local preview/start, readiness route, and test runner.
- **Surfaces & capabilities**: primary routes, breakpoints (`390px`, `1440px`), main flows, themes (`light`/`dark`/`system`), declared webfonts (and whether any display font is inlined or preloaded), inline loading skeletons, overlays/menus, persisted UI state, and `prefers-reduced-motion`. Skip only genuinely absent capabilities and log each omission.
- **Existing harnesses**: extend existing browser scripts and `.agents/skills/verify-*/` rather than duplicating them.

**Completion criterion:** clean build and preview succeed locally; every capability above is cited from source.

## 2. Install four permanent browser gates

Run deterministic, fail-closed scripts against the **production build** (build once, preview on a free `127.0.0.1` port, exit non-zero on any failed assertion, console/page error, or missing metric). Run Gate 1 first.

1. **Cold Slow-4G layout, loading & visual continuity (`layout` / `loading`)**:
   - **Tier 1 (universal, every web app)**:
     - **Cold Slow-4G stability**: CDP Slow 4G with cache disabled at `390px` and `1440px`; `PerformanceObserver` (`layout-shift`, `buffered: true`, `!hadRecentInput`) across the page and same-origin iframes; require `CLS = 0` across cold load, font swap, and primary flows.
     - **Anti-flash & double-buffered handoff**: warm cache in each non-default theme and persisted UI state, reload from `waitUntil: "commit"` with per-frame `rAF` sampling until hydration settles; require zero blank-frame gaps across client takeover and identical theme attribute, `backgroundColor`, `color`, and persisted state from first paint to settled.
     - **Structural anchor stability**: compare `getBoundingClientRect()` of persistent structural anchors (header, rail, primary heading) from first paint to settled within a `<= 1px` cross-OS tolerance band.
     - **Platform font proof & warm zero-FOUT**: when custom webfonts are declared, prove real custom glyph rendering after `document.fonts.ready` via CDP `CSS.getPlatformFontsForNode` (`isCustomFont: true`), and require zero unloaded `document.fonts` on warm `page.reload()`. Allow cold body fonts to render with metric-matched fallbacks (`size-adjust` + `font-display: swap`/`optional`) while holding `CLS = 0`.
   - **Tier 2 (enable only when Step 1 detects the capability)**:
     - **Pixel-locked inline skeleton**: hold slow media with a `page.route` hermetic barrier and assert `shell` and card rects hold zero drift across `shell -> first mount -> settled` with zero blank-frame gaps.
     - **Inlined/preloaded display font**: hold secondary fonts with `page.route` and assert the display font is `loaded` from frame 1 with `Range.getBoundingClientRect().width` stable within `<= 1px`.
   - Fix root causes (or hand off to `fix-layout-shift`) rather than loosening any gate.
2. **Throttled interaction & paint (`performance`)**:
   - CDP `4x` CPU throttling + Slow 4G; drive primary interactive flow and report nearest-rank `p95`/`p99` latency, `LCP`, `CLS`, Long Animation Frames (`LoAF`), and headless Chromium's `60 Hz` `requestAnimationFrame` ceiling.
3. **Multi-theme, state & optical geometry (`control-states`)**:
   - Exercise supported themes plus consecutive `emulateMedia` flips verifying all primary surfaces re-theme on the same frame.
   - Assert resolved CSS tokens via `getComputedStyle` across `rest`, `hover`, `focus-visible`, `active`/`pressed`, and `disabled` (check target values, not merely pairwise inequality).
   - Assert sibling icon center spread `< 0.5px`, zero `boundingBox` jitter across state/label changes (sampling every animation frame during drags or transitions so mid-motion flicker cannot hide), `scrollWidth <= clientWidth`, and floating menus inside viewport bounds.
4. **Keyboard & focus loop (`keyboard`)**:
   - Full `Tab` traversal asserting explicit primary controls in order (derive expected stops from user-facing controls, not current DOM tabbability) with visible `:focus-visible` rings and zero layout shift, `Escape` dismissal restoring trigger focus, and `prefers-reduced-motion: reduce`.

**Completion criterion:** every applicable Tier 1 and Tier 2 gate uses stable accessible/data selectors and runs from one `package.json` command (e.g. `test:ui:gates`).

## 3. Prove red-to-green on the built app

Run all gates against the built preview; prove at least one gate turns **red** on a temporary fault, revert it, confirm **green** (`exit 0`), and kill every preview server and browser process.

**Completion criterion:** clean build exits `0`, red-to-green proven, zero leftover processes or temporary edits.

## 4. Wire into repository discovery

- Register the gate script in `package.json` (and existing `predeploy`, or optional GitHub Actions/CI if used; wire in one place so browser gates run once, and keep them out of `Stop` hooks).
- Add one single-line pointer in `AGENTS.md` (and `CODING_STANDARDS.md` if present) naming the gate command and fail-closed `CLS = 0` threshold.
- If `.agents/skills/verify-*/` exists, add or update a feature entry using its 4 headings (`Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>`, `Gotchas`); otherwise point to `/create-verification-skill` and `/setup-design-rules`.

**Completion criterion:** `git status` holds only clean gate scripts, package scripts, and pointers with zero skipped or weakened assertions.
