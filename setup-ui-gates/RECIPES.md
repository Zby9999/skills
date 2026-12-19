# UI Reality Gates — Reference Recipes

Consult only sections matching the target stack.

## Production preview launch (ephemeral loopback port, kill PID in `finally`)

- **Vite**: `vite build` → `vite preview --host 127.0.0.1 --port <free> --strictPort`, wait HTTP `200` on `/`.
- **Next.js**: `next build` → `next start -H 127.0.0.1 -p <free>`, wait HTTP `200` on primary route.
- **Static / custom**: build once and serve the built artifact on `127.0.0.1:<free>`.

## Exact CDP & observer parameters

- **Slow 4G + no-cache**: `Network.enable`, `Network.setCacheDisabled({ cacheDisabled: true })`, `Network.emulateNetworkConditions({ offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 })`.
- **4x CPU (Gate 2)**: `Emulation.setCPUThrottlingRate({ rate: 4 })`.
- **CLS & LoAF (`addInitScript` before `goto`)**: observe `layout-shift` (`buffered: true`, sum `entry.value` when `!entry.hadRecentInput`) on the main document and any same-origin iframe, plus `long-animation-frame` (when supported).
- **First-paint reload continuity (`addInitScript`, cache enabled on reload)**: on `DOMContentLoaded` and first `requestAnimationFrame`, snapshot root theme attr, `getComputedStyle` (`backgroundColor`, `color`) of `body` and primary surface/CTA, persisted state marker, and `[...document.fonts].filter(f => f.status !== "loaded")`. Load once to warm cache (in non-default theme/state), call `page.reload()`, wait for `document.fonts.ready` + hydration settle, then assert first-paint snapshot equals settled state with zero unloaded fonts.
- **Nearest-rank percentile**: `sorted[Math.max(0, Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1))]`.
- **Optical & frame-sync**: sibling icon centers `max - min < 0.5px`; `assert.deepEqual(await el.boundingBox(), before)` across state/label changes; `el.scrollWidth <= el.clientWidth`; consecutive `page.emulateMedia({ colorScheme })` flips sampled via `requestAnimationFrame` proving all primary surfaces commit on the same frame.
