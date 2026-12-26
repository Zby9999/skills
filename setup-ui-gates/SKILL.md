---
name: setup-ui-gates
description: "Install or re-audit fail-closed browser physics gates in a web repo."
disable-model-invocation: true
---

# Setup UI Reality Gates

Install or re-audit permanent, **fail-closed** browser physics gates owned by the repo. Consult [`RECIPES.md`](RECIPES.md) by branch for launch headers, direct endpoints, HMR **perturbation**, **mutant** fixtures, and **triage** rules.

## 1. Inventory & scope gate

Inspect `package.json`, build/dev configs, HTML shells, stylesheets, and source directly:

- **Stack & commands**: package manager, framework, production build, preview/start command, dev command, readiness routes, breakpoints (`390px`, `1440px`), and test runner.
- **Scope gate (decoupled from current optimization)**: record source evidence for all 5 capabilities:
  1. `custom-webfont`: any `@font-face` or custom webfont import in source (activates font **trajectory** and **preload scanner** gates whether or not preloading/inlining exists yet; list any secondary non-critical `swap` fonts explicitly).
  2. `inline-skeleton`: inline HTML loading shell/skeleton handed off on mount.
  3. `multi-theme`: `light`/`dark`/`system` or multi-theme tokens/attributes.
  4. `persisted-ui-state`: stored theme, sidebar, locale, or view state restored across reload.
  5. `dev-hmr`: local dev server supporting live CSS HMR.
- **Existing harnesses & ownership**: locate existing browser scripts, `.agents/skills/verify-*/`, and any repo-local `.agents/skills/setup-ui-gates/` shadowing this global skill.

**Completion criterion:** production build and local preview return HTTP `200`; all 5 **scope gate** verdicts carry source citations; existing harnesses, `verify-*/`, and any shadowing directory are inventoried.

## 2. Install four fail-closed gates across the lifecycle matrix

Consult [`RECIPES.md`](RECIPES.md) (*Launch & production-parity cache headers*, *Direct endpoints, trajectory & witness schema*, *Dev CSS HMR perturbation*, *Quarantine triage & CI promotion*). Run Gate 1 first. Every gate emits structured JSON with a non-empty **witness** (`sampledNodes > 0`, `framesSampled > 0`, or source-cited `omitted` witness) and exits non-zero on assertion failure, missing metric, `vacuous_guard` zero-sample hit, `pageerror`, or `console.error`.

1. **Layout, font trajectory & lifecycle matrix (`layout` / `loading`)**:
   - **`cold`** (empty cache, Slow 4G at `390px` and `1440px`): enforce `CLS = 0` across main document and same-origin iframes plus structural anchor `getBoundingClientRect()` drift `<= 1px` independently of inline glyph stability. When `custom-webfont` is active, verify raw HTTP `<head>` **preload scanner** reachability plus continuous **trajectory** from `waitUntil: "commit"` through settled (`Range.getBoundingClientRect().width` `deltaWidthPx <= 1` and high-frequency CDP `CSS.getPlatformFontsForNode(t)` with `fallbackWindowMs === 0` for primary custom fonts; logged secondary `swap` fonts still sample `Range.width(t)` and report `fallbackWindowMs`). When `inline-skeleton` is active, hold slow media behind a `page.route` barrier and assert zero rect drift and zero blank-frame gaps across `shell -> mount -> settled`.
   - **`warm`** (production-parity cache headers, cache enabled): warm each active non-default theme and persisted state, reload from `waitUntil: "commit"`, and assert zero blank-frame gaps, zero unloaded `document.fonts`, and constant theme attribute, `backgroundColor`, `color`, anchor rects (`<= 1px`), and persisted state from first paint to settled.
   - **`dev-hmr`** (when `dev-hmr` is active): run `>= 3` reversible CSS **perturbation** rounds on a real app stylesheet, restoring the file in `finally`, asserting zero stylesheet gap, zero `@font-face` rebuild fallback frames, and zero redundant `.woff2` refetches.
2. **Throttled interaction & paint (`performance`)**: CDP `4x` CPU + Slow 4G driving primary interactive flows; report nearest-rank `p95`/`p99`, `LCP`, `CLS = 0`, `LoAF`, and headless Chromium's `60 Hz` `rAF` ceiling.
3. **Multi-theme, states & optical geometry (`control-states`)**: consecutive `emulateMedia` flips committing primary surfaces on the same frame; resolved `getComputedStyle` tokens across `rest`, `hover`, `focus-visible`, `active`/`pressed`, and `disabled`; sibling icon center spread `< 0.5px`; zero `boundingBox` jitter across state/label transitions; `scrollWidth <= clientWidth`; floating overlays within viewport bounds.
4. **Keyboard & focus loop (`keyboard`)**: full `Tab`/`Shift+Tab` traversal verifying user-facing primary controls in order with visible `:focus-visible` rings and `CLS = 0`, `Escape` focus restoration, and `prefers-reduced-motion: reduce`.
5. **Triage**: classify every instability strictly — fix root cause or leave red for `product race`; encode explicit assertions for `surface contract`; quarantine with written root cause and exit criteria only for proven `harness flake`.

**Completion criterion:** production gates (`cold`, `warm`, `performance`, `control-states`, `keyboard`) run strictly against the built preview via one `package.json` command (e.g. `test:ui:gates`), `dev-hmr` runs via a separate local script or opt-in `--dev-hmr` flag, every gate outputs a valid non-empty or source-cited `omitted` **witness**, and zero `product race` failures sit in quarantine.

## 3. Prove per-invariant mutants red-to-green

Consult [`RECIPES.md#per-invariant-directed-mutants`](RECIPES.md#per-invariant-directed-mutants). Build independent loopback HTTP **mutant** fixtures (keeping product source clean) for every enabled invariant and `vacuous_guard`, including a `CLS = 0` missing-preload cold FOUT **mutant** when `custom-webfont` is active and a `dev-hmr` gap/rebuild **mutant** when `dev-hmr` is active. Prove each **mutant** turns its target gate **red**, confirm the clean build passes **green** (`exit 0`), and close every server and browser in `finally`.

**Completion criterion:** every enabled invariant and `vacuous_guard` has a repeatable **mutant** red-to-green proof, the clean build exits `0`, and zero background processes or stylesheet edits remain.

## 4. Wire discovery & non-shadowing handoff

- Register production `test:ui:gates` and **mutant** tests in one place (`package.json` and existing `predeploy`, or optional GitHub Actions/CI if used); keep `dev-hmr` in its own local script (or dedicated dev job) and keep browser gates out of `Stop` hooks.
- Add one single-line context pointer in `AGENTS.md` (and `CODING_STANDARDS.md` if present) naming the gate command, direct endpoints (`CLS = 0`, font **trajectory**, **witness**), and `verify-*` entry if present.
- When `.agents/skills/verify-*/` exists, add or update its `ui-gates` feature entry using its 4 headings (`Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>`, `Gotchas`); otherwise point to `/create-verification-skill` and `/setup-design-rules`.
- Never create a repo-local `.agents/skills/setup-ui-gates/` directory that shadows this global skill; place repo-specific runbooks in `.agents/skills/verify-*/` (or `AGENTS.md` + script `--help`). When Step 1 finds a legacy local `.agents/skills/setup-ui-gates/`, migrate its repo-specific ops notes into `verify-*/` (or project docs) and remove the shadowing directory.

**Completion criterion:** `git status` holds only clean gate scripts, **mutant** tests, single-point wiring, and pointers; zero repo-local `.agents/skills/setup-ui-gates/` directories exist; every documented command exits `0`.
