# Design-System Lint & Ratchet — Reference Recipes

Consult only sections matching the target stack; implement only rules confirmed in Step 2.

## Bidirectional `design-exceptions.json` ratchet

Flat root array: `[{ "file", "rule", "target", "reason" }]`.
1. **Scope pass (deleted/out-of-scope files)**: before scanning, verify every `file` exists in the active target glob; throw on any orphan, duplicate, or empty reason.
2. **Consumption pass (refactored code)**: track remaining `(file, rule, target)` entries; each matched override calls `take()`; throw after scanning if any registered entry remains unused.

## Tooling by stack

- **JSX/TSX (Oxlint / ESLint / TS AST)**: prefer the repo's linter; on React + Tailwind component libraries, consider `outtrue` (`no-raw-values`, `layout-only-classname`, `one-way-imports`) and `no-restricted-imports` (banning unapproved UI libs) before hand-rolling custom AST plugins. Guard confirmed inline `<svg>`, hardcoded visual `style` props (allowing `--*`), icon-only `aria-label`/`aria-labelledby`, Tailwind arbitrary brackets (`bg-[#...]`), and bare disable comments.
- **CSS (Stylelint / PostCSS)**: `color-no-hex` outside token files; ban `font:` shorthand where `font-stretch`/`font-variation-settings` apply (minifiers can reset axes); flag resting button fills (exempting `:hover`, `:focus-visible`, `:active`, `[aria-pressed="true"]`) unless registered.
- **SVG & standalone HTML (Node)**: parse SVGs via XML parser (`saxes`) for confirmed `viewBox`/stroke/fill rules; extract `<style>` blocks from generated HTML and run CSS rules.

## Optional bundle & chunk boundaries

- **Vite**: set `build.manifest: true`; read `dist/.vite/manifest.json`, walk entry + recursive static imports, forbid admin/dev/editor/storybook modules, sum deduplicated `gzipSync(readFileSync(...)).length` against fixed baseline + delta (never auto-update baseline).
- **Next.js**: read `.next/build-manifest.json`, route manifests, and `.next/static/chunks/` across public routes + shared runtime with the same isolation and gzip baseline checks.

## Negative proof test gotchas

Materialize temp fixtures in `os.tmpdir()` and run static lint proofs without full app builds. In Tailwind v4 repos, assemble fake utility-class strings dynamically (e.g. `'bg-' + 'red-500'`) or scope `@source` so Tailwind never scans test files into production CSS.

## Cross-harness `Stop` hook & rule diagnostics

- **Shared `Stop` hook script** (e.g. `scripts/lint-design/stop-hook.mjs`): read `stdin` JSON, skip turns with no modified UI files (`git status --porcelain`), run `lint:design` in `input.cwd || process.cwd()`, and always exit `0` with harness-specific strict JSON:
  - **Antigravity** (`.agents/hooks.json`, top-level named object with flat `Stop` array; `command` cwd is `.agents/`, so use `node ../scripts/...`): bail with `{}` if `continuationActive || terminationReason !== "NO_TOOL_CALL"`; on failure emit `{"decision":"continue","reason":"..."}` (non-zero exits fail open).
  - **Claude Code** (`.claude/settings.json`) & **Codex** (`.codex/hooks.json`, nested `hooks.Stop[].hooks[]`; Codex requires `/hooks` trust on first add): exit `0` silently if `stop_hook_active`; on failure emit `{"decision":"block","reason":"..."}`.
  - Merge non-destructively into existing JSON configs; keep `PostToolUse` (if ever added) strictly to single-file checks so multi-file refactors never break mid-edit.
- **Signal vs. missing primitive**: promote any written rule broken twice into lint; dozens of identical hits signal a missing token or component prop, so add it to the system before registering exceptions.
