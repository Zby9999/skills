# UI Reality Gates — Reference Recipes

Consult only the section matching the target stack, lifecycle state, or test branch.

## Launch & production-parity cache headers

Launch against the **production build** on an ephemeral `127.0.0.1:<free>` port, wait for HTTP `200`, and terminate server and browser processes in `try...finally`. Resolve Chromium through a shared launcher helper that honors system CI Chromium paths when bundled binaries are absent.

- **Vite**: `vite build` -> `vite preview --host 127.0.0.1 --port <free> --strictPort`, or static loopback server on `dist/`.
- **Next.js**: SSR `next build` -> `next start -H 127.0.0.1 -p <free>`; static export (`output: "export"`) -> serve export dir on `127.0.0.1:0` with production-parity headers.
- **Production-parity cache headers (`warm` state)**: serve HTML with `Cache-Control: no-cache` (revalidated) and hashed/versioned fonts/CSS/JS with `Cache-Control: public, max-age=31536000, immutable` (or matching CDN/nginx TTL). Keep full-response `no-cache` restricted to `cold` CDP runs (`Network.setCacheDisabled({ cacheDisabled: true })`) so `warm` reload exercises real HTTP cache reuse.
- **Slow 4G CDP**: `Network.enable`, `Network.setCacheDisabled({ cacheDisabled: true })` (`cold` only), `Network.emulateNetworkConditions({ offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 })`.

## Direct endpoints, trajectory & witness schema

- **Block layout endpoint**: in `addInitScript`, observe `layout-shift` (`buffered: true`, sum `entry.value` where `!entry.hadRecentInput`) on the main document and same-origin iframes (`CLS === 0`), plus `long-animation-frame` when supported. Compare structural anchor `getBoundingClientRect()` from first paint to settled (`<= 1px` cross-OS band).
- **Preload scanner endpoint (raw HTTP HTML)**: fetch raw HTML (before JS execution) and verify every critical custom webfont has either `<link rel="preload" as="font" ... crossorigin>` in `<head>` (with `crossorigin` to prevent double fetch) or an inlined `data:` `@font-face` in `<head>`. Record `preloadScanner: true|false` in the witness.
- **Continuous font & reload trajectory**: install an `addInitScript` `requestAnimationFrame` sampler before `page.goto(..., { waitUntil: "commit" })` and `page.reload({ waitUntil: "commit" })` through `document.fonts.ready` + hydration settle + 2 frames. On every frame record: root theme attr, `getComputedStyle` (`backgroundColor`, `color`) of `body` and primary surface, persisted state marker, anchor rects, primary-content painted flag (`blankGap = true` if painted content vanishes on a later frame), `[...document.fonts].filter(f => f.status !== "loaded").length`, and `Range.getBoundingClientRect().width` on primary heading and body text nodes (`deltaWidthPx = max - min <= 1`).
- **High-frequency CDP platform font trajectory**: concurrently poll `DOM.enable`, `CSS.enable`, `DOM.getDocument`, `DOM.querySelector`, and `CSS.getPlatformFontsForNode({ nodeId })` (~16–30ms cadence) from first paint through settled. Assert primary custom fonts report `isCustomFont: true && glyphCount > 0` across every sample (`fallbackWindowMs === 0`), verifying Latin glyphs hold the custom family in mixed-script pages. For explicitly logged secondary `swap` fonts, still sample `Range.width(t)` (`<= 1px`) and emit `fallbackWindowMs`.
- **Inline skeleton barrier (`inline-skeleton` scope)**: intercept slow media with `page.route` and a deferred `Promise.withResolvers()`, verify shell/card rect continuity and `!blankGap` across `shell -> mount -> settled`, then release.
- **Interaction, state & keyboard parameters**: `Emulation.setCPUThrottlingRate({ rate: 4 })`, nearest-rank `sorted[Math.max(0, Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1))]` for `p95`/`p99`; consecutive `page.emulateMedia({ colorScheme })` flips sampled via `rAF`; target `getComputedStyle` values across `rest`/`hover`/`focus-visible`/`active`/`disabled`; sibling icon center spread `< 0.5px`; `assert.deepEqual(await el.boundingBox(), before)` across state/label changes; `el.scrollWidth <= el.clientWidth`; floating overlay bounds inside viewport; explicit `Tab`/`Shift+Tab`/`Escape` order and `prefers-reduced-motion: reduce`.
- **Non-empty witness JSON schema (fail-closed `vacuous_guard`)**:
  ```json
  { "gate": "font-trajectory", "scope": "cold", "status": "pass|fail|omitted",
    "sampledNodes": 2, "framesSampled": 18, "platformSamples": 12,
    "preloadScanner": true, "deltaWidthPx": 0, "fallbackWindowMs": 0,
    "sourceEvidence": "optional file:line when omitted" }
  ```
  Fail immediately (`vacuous_guard`) whenever an active gate finishes with `sampledNodes === 0`, `framesSampled === 0`, or (for font trajectory) `platformSamples === 0`.

## Dev CSS HMR perturbation

Framework-agnostic local check (Vite, Next.js Webpack/Turbopack, etc.; emit `status: "omitted"` with `sourceEvidence` on static-only repos with no dev HMR):

1. Start the repo's dev server on an ephemeral `127.0.0.1:<free>` port and open the primary route until settled.
2. Attach network listener tracking `.woff2`/font responses plus the `rAF` + high-frequency CDP `CSS.getPlatformFontsForNode(t)` sampler.
3. Execute `>= 3` rounds of harmless, reversible edits to a real application stylesheet (e.g., toggling a trailing comment or unused custom property `--ui-gate-hmr-probe: <n>`), waiting for HMR update settlement each round, and unconditionally restore the original file bytes in `finally`.
4. Assert across all rounds: `CLS === 0`, `deltaWidthPx <= 1`, `fallbackWindowMs === 0` (zero stylesheet gap fallback to `Times`/`Arial`/system sans, zero dropped `:root` font variables, zero `@font-face` teardown/rebuild window), and `redundantFontRequests === 0` (zero `.woff2` `200`/`304` refetches).

## Per-invariant directed mutants

Keep product source clean; run each **mutant** as an independent loopback HTTP (or temp HMR copy) fixture persisted as automated tests:

| Invariant | Minimal directed mutant | Expected red signal |
| :--- | :--- | :--- |
| Block layout (`CLS`) | Late-injected placeholder pushing content after first paint | `CLS > 0` fails `cold` gate |
| Missing-preload cold FOUT (`CLS = 0`) | Fixed-height single-line `<h1>` (`CLS = 0`); remove `<link rel="preload">`, delay blocking CSS (200ms) + `.woff2` (250ms) | `preloadScanner: false`, `fallbackWindowMs > 0`, `deltaWidthPx > 1` fail even with `CLS = 0` |
| Warm reload continuity | Inject 1-frame wrong theme or blank-frame gap during `reload` | `blankGap` or theme/color/anchor mismatch fails `warm` gate |
| Dev CSS HMR gap/rebuild | Unmount old `<link>` before mounting new stylesheet (50ms gap) or rebuild `@font-face` causing `.woff2` `304`/refetch | `fallbackWindowMs > 0`, `deltaWidthPx > 1`, or `redundantFontRequests > 0` fails `dev-hmr` |
| Control states / optical / overflow | Break `:focus-visible` token, shift sibling icon `>= 1px`, or trigger horizontal overflow | `control-states` fails target assertion |
| Keyboard & focus loop | Skip a primary control in `Tab` order or break `Escape` trigger-focus return | `keyboard` fails order/return assertion |
| Vacuous guard | Point selector at `#missing` (`sampledNodes === 0`) or halt `rAF` (`framesSampled === 0`) | `vacuous_guard` fails non-zero |

## Quarantine triage & CI promotion

| Class | Diagnostic signature | Required action |
| :--- | :--- | :--- |
| **`product race`** | Reproduces on real app (pre-paint font race, hydration flash, HMR teardown, unguarded click) | Fix root cause or leave gate **red**; keep out of quarantine |
| **`surface contract`** | Intentional per-route behavior (e.g., fixed dark embed, deliberate loading handoff) | Encode explicit contract assertion for that route/selector |
| **`harness flake`** | Proven unrelated to product (ephemeral cold compile timeout, host font/OS quirk) | Quarantine only with written root cause, owner, and removal condition |

**Optional CI promotion (canary -> blocking)**: keep browser gates non-blocking until hard physics invariants (`CLS = 0`, preload/font trajectory, zero console/page errors, strict CSP if used) pass across a sustained clean streak (~25 PRs / 1 week) with repeatable **mutant** proofs, explicit owner sign-off, and a single-toggle fallback to advisory mode. Keep latency (`p95`/`p99`) and LoAF advisory.
