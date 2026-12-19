# UI Reality Gates — Reference Recipes

Consult only sections matching the target stack and detected capability tier.

## Production preview launch (ephemeral loopback port, kill PID in `finally`)

- **Vite**: `vite build` → `vite preview --host 127.0.0.1 --port <free> --strictPort`, wait HTTP `200` on `/`.
- **Next.js**: `next build` → `next start -H 127.0.0.1 -p <free>`, wait HTTP `200` on primary route.
- **Static / custom**: build once and serve the built artifact on `127.0.0.1:<free>`.

## Exact CDP & observer parameters

- **Slow 4G + no-cache**: `Network.enable`, `Network.setCacheDisabled({ cacheDisabled: true })`, `Network.emulateNetworkConditions({ offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 })`.
- **4x CPU (Gate 2)**: `Emulation.setCPUThrottlingRate({ rate: 4 })`.
- **CLS & LoAF (`addInitScript` before `goto`)**: observe `layout-shift` (`buffered: true`, sum `entry.value` when `!entry.hadRecentInput`) on the main document and any same-origin iframe, plus `long-animation-frame` (when supported).
- **Per-frame reload continuity & anchor drift (`addInitScript`, cache enabled on reload)**: start a `requestAnimationFrame` loop before `page.goto(..., { waitUntil: "commit" })` / `page.reload({ waitUntil: "commit" })`. Record on every frame until settled: root theme attr, `getComputedStyle` (`backgroundColor`, `color`) of `body` and primary surface, persisted state marker, persistent anchor rects (`getBoundingClientRect()`), whether primary content is painted (set `blankGap = true` if painted content disappears on a later frame), and `[...document.fonts].filter(f => f.status !== "loaded")`. Warm cache in non-default theme/state, reload, wait for `document.fonts.ready` + hydration settle, then assert `!blankGap`, constant theme/colors/state, anchor rect drift `<= 1px`, and zero unloaded fonts.
- **Platform font proof (CDP)**: after `document.fonts.ready`, run `DOM.enable`, `CSS.enable`, `DOM.getDocument`, `DOM.querySelector` for primary heading and body text nodes, and `CSS.getPlatformFontsForNode({ nodeId })`; assert `fonts.some(f => f.isCustomFont && f.glyphCount > 0)`.
- **Tier 2 hermetic barrier (`page.route`)**: intercept slow media or secondary `.woff2` requests with a deferred `Promise.withResolvers()` so first-paint checks settle deterministically before releasing the route; for inlined/preloaded display fonts, sample `Range.getBoundingClientRect().width` on every `rAF` across release and assert `max - min <= 1px`.
- **Nearest-rank percentile**: `sorted[Math.max(0, Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1))]`.
- **Optical & frame-sync**: sibling icon centers `max - min < 0.5px`; `assert.deepEqual(await el.boundingBox(), before)` across state/label changes; `el.scrollWidth <= el.clientWidth`; consecutive `page.emulateMedia({ colorScheme })` flips sampled via `requestAnimationFrame` proving all primary surfaces commit on the same frame.
