# Design Rules & Ratchet — Reference Recipes

Consult only sections matching the target stack; implement only rules confirmed in Step 2.

## Project `design-system` skill shape, dynamic split & 5-point check

Keep the generated `.agents/skills/design-system/SKILL.md` short enough to read in full (model-invoked `description`, no `disable-model-invocation`), adapted strictly to this repo's paths and names:
1. `## Structure`: levels/surfaces, folders, one-way import direction, and when to promote shared UI.
2. `## Conventions`: tokens, typography/geometry/motion, neighbour "when not to use" cutoffs for overlapping components, and one complete assembly for each composable component (e.g. `Popover`/`Select`/`Dialog`/`Accordion`).
3. `## Rules`: one per line as `"Not X, use Y"` with registered exceptions, plus a one-line living-rule note (add newly corrected rules to this skill in the same change; promote rules broken twice to `lint:design`).
4. `## Deep reference` (only when split): a branching context pointer to sibling [`REFERENCE.md`](REFERENCE.md) (or an already-linked `docs/design-system.md`) naming exact triggers (palette hex changes, font packaging/CSP, registering `design-exceptions.json`, checking `Explicit non-goals`, release checks). Keep everything inline in `SKILL.md` when total length stays `<= ~120` lines.
5. `## Where things live`: tokens, shared styles/primitives, icons, lint command/configs, negative test suite, and bundle budget script.

**5-point quality check before finishing:**
- Rewrite or delete any line still true after swapping in another project's name.
- Verify every path, component, and token exists in the repo.
- Rewrite any `"avoid"` or `"prefer"` rule as `"Not X, use Y"` with exceptions.
- Add a complete assembly for every composable component.
- Confirm `AGENTS.md` names the `design-system` skill in one line.

## Bidirectional `design-exceptions.json` ratchet

Flat root array: `[{ "file", "rule", "target", "reason" }]`.
1. **Scope pass (deleted/out-of-scope files)**: before scanning, verify every `file` exists in the active target glob; throw on any orphan, duplicate, or empty reason.
2. **Consumption pass (refactored code)**: track remaining `(file, rule, target)` entries; each matched override calls `take()`; throw after scanning if any registered entry remains unused.

## Tooling by stack

- **JSX/TSX (Oxlint / ESLint / TS AST)**: prefer the repo's linter (pin `-f default` on `oxlint` so GitHub Actions preserves thrown JS plugin errors); on React + Tailwind component libraries, consider `outtrue` (`no-raw-values`, `layout-only-classname`, `one-way-imports`) and `no-restricted-imports` (banning unapproved UI libs) before hand-rolling custom AST plugins. Guard confirmed inline `<svg>`, hardcoded visual `style` props (allowing `--*`), icon-only `aria-label`/`aria-labelledby`, Tailwind arbitrary brackets (`bg-[#...]`), and bare disable comments.
- **CSS (Stylelint / PostCSS)**: `color-no-hex` outside token files; ban raw colors/shadows outside semantic tokens; ban `font:` shorthand where `font-stretch`/`font-variation-settings` apply (minifiers can reset axes); enforce confirmed font-size floor, radius scale, and easing token; flag resting button fills (exempting `:hover`, `:focus-visible`, `:active`, `[data-highlighted]`, `[aria-pressed="true"]`) unless registered.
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
- **Signal vs. missing primitive**: promote any written rule broken twice into lint; dozens of identical hits or "same thing done two ways" signal a missing token or shared primitive, so add it to the system before registering exceptions.
