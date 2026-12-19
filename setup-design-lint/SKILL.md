---
name: setup-design-lint
description: "Grill design intent and install a fail-closed lint:design bidirectional ratchet."
disable-model-invocation: true
---

# Setup Design-System Lint & Ratchet

Turn a project's **actual** design intent into a single source of truth (`docs/design-system.md`) and a fail-closed static ratchet (`lint:design` + `design-exceptions.json`). Supports initial setup and repo-first incremental re-audit. Read [`RECIPES.md`](RECIPES.md) in Step 3 for ratchet, tooling, bundle, and test patterns.

## 1. Audit the repo before asking anything

- **Repo-first inventory**: map tokens, stylesheets, Tailwind/CSS-in-JS configs, fonts, icons, UI primitives, bundler chunks, and all human-facing surfaces directly from current source.
- **Mode detection** (check `docs/design-system.md`, `design-exceptions.json`, `lint:design`): in **Re-audit**, run a three-way reconciliation across **actual code ↔ docs ↔ lint**, listing:
  1. **Code-vs-doc drift**: new UI files/patterns undocumented in `docs/design-system.md` or contradicting stale doc claims;
  2. **Doc-vs-lint gaps**: rules written in `docs/design-system.md` that `lint:design` does not enforce;
  3. **Exception & non-goal gaps**: orphan/deleted/repeated `design-exceptions.json` entries and missing `Explicit non-goals`.
- **Verification layer**: locate any `.agents/skills/verify-*/` skill and its `features/` map.

**Completion criterion:** current source surfaces, three-way code/doc/lint divergences (if re-auditing), and existing exception/verify artifacts are inventoried from source.

## 2. Grill for real design intent

Run a relentless `/grill-me` decision-tree interview until the frontier is empty and nothing is left silently assumed. Ask all independent frontier decisions in one round (`Q1`, `Q2`, ...) with repo-grounded recommendations worded so `"yes"` accepts; hold dependent downstream questions for later rounds and wait for answers between rounds.

In **Re-audit**, only single rules aligned across code, docs, and lint with zero drift are settled. Put every code-vs-doc divergence (fix code vs. update/prune stale docs), doc-vs-lint gap (promote to lint, demote to non-goal, or delete stale rule), repeated exception, and missing non-goal on the design-intent frontier; settle design intent before (or alongside, never replaced by) tooling upgrades like Stop hooks or CI:

1. **Hard invariants (zero exceptions)**: e.g., raw hex outside token files, unapproved fonts or `font:` shorthand resetting variable axes, raw inline `<svg>`, missing `aria-label` on icon-only controls.
2. **Soft-rule ratchets (default-deny, registered exceptions only)**: rare intentional overrides (e.g., resting button fills, filled icon variants) registered in `design-exceptions.json` with stable target and reason.
3. **Bundle & chunk boundaries (optional)**: none, **chunk isolation**, **baseline growth ratchet**, or **hard byte cap**.
4. **Explicit non-goals**: styling areas intentionally left free.

Hold edits until the user confirms the final rule list.

**Completion criterion:** every design-intent branch and three-way divergence is resolved with user confirmation.

## 3. Crystallize docs, fail-closed ratchet & negative tests

Consult [`RECIPES.md`](RECIPES.md) and implement five layers:

1. **Docs & pointer**: create (initial) or reconcile (re-audit) `docs/design-system.md` with the confirmed decisions—removing stale rules and adding new ones (tokens, typography, surfaces, hard invariants, soft rules as `"Not X, use Y"`, explicit non-goals, exception workflow; record only choices tied to this repo's paths, tokens, and surfaces). Add one single-line pointer in `AGENTS.md` (and `CODING_STANDARDS.md` if present) naming `docs/design-system.md`, `lint:design`, and `design-exceptions.json`.
2. **Static `lint:design`**: enforce confirmed rules across agreed surfaces using the repo's ecosystem (Oxlint/ESLint, Stylelint, Node); every error message names the replacement so agents fix it in the same turn, and bare lint-disable comments targeting design rules fail red. Run `lint:design` and its negative suite standalone (outside `vite build`/`next build`) and wire them into existing `predeploy` (GitHub Actions/CI is optional—only if already present or requested).
3. **Bidirectional `design-exceptions.json` ratchet**: follow the schema and two-pass algorithm in [`RECIPES.md`](RECIPES.md). Unregistered violations fail **red**; stale/unused entries (deleted files or refactored code) ALSO fail **red**.
4. **Optional bundle/chunk gate**: wire confirmed chunk-isolation and/or gzip growth checks into the production `build` script.
5. **Negative proof tests**: prove clean repo exits `0`, and every hard invariant, unregistered soft violation, bare disable comment, deleted-file exception, and unused-target exception fails non-zero.

**Completion criterion:** `lint:design`, negative proof suite, and any enabled bundle gate exit `0` on the clean repo with zero undocumented exceptions.

## 4. Wire cleanly into `/maintain-verification-skill`

- If `.agents/skills/verify-*/` exists, add or update `features/design-system.md` (and index it in `features/README.md`) with exact 4 headings (`## Sub-features`, `## How to get to it (user POV)`, `## Driving it with <harness>`, `## Gotchas`):
  - `Driving it`: run `lint:design` + negative suite, `git diff --exit-code origin/main -- design-exceptions.json` (flagging exception diffs for human review), and built-artifact `getComputedStyle` parity for critical typography/token invariants.
  - `Gotchas`: state explicitly that `/maintain-verification-skill` checks silently without re-grilling; when rules drift or exceptions accumulate, report the drift and direct the owner to re-run `/setup-design-lint`.
- Otherwise point to `/create-verification-skill`.
- Wire `lint:design` and its negative suite into existing `predeploy`/Git hooks (GitHub Actions/CI is optional—only add or wire if already present or requested), and add a shared repo-owned `Stop` hook script wired into `.claude/settings.json`, `.codex/hooks.json`, and `.agents/hooks.json` (merge non-destructively; see [`RECIPES.md`](RECIPES.md)) so UI edits self-heal before handback without interrupting multi-file refactors.

**Completion criterion:** every documented command exits `0`, `verify-*/` has zero drift, and the final summary lists hard invariants, soft ratchets, registered exceptions, and bundle checks.
