---
name: setup-design-rules
description: "Grill design intent, write a project design-system skill, and install a fail-closed lint:design ratchet."
disable-model-invocation: true
---

# Setup Design Rules & Ratchet

Turn a project's **actual** design intent into a project `design-system` skill (with a dynamically split `REFERENCE.md` or existing `docs/design-system.md` when deep material earns disclosure) and a fail-closed static ratchet (`lint:design` + `design-exceptions.json`). Supports initial setup and repo-first incremental re-audit via `/grill-me`. Read [`RECIPES.md`](RECIPES.md) in Step 3 for the skill shape, dynamic split threshold, 5-point check, ratchet, tooling, bundle, Stop-hook, and test recipes.

## 1. Audit the repo before asking anything

- **Repo-first inventory**: read `AGENTS.md`/`CLAUDE.md`, tokens, stylesheets, Tailwind/CSS-in-JS configs, fonts, icons, 3–4 representative components, 2–3 screens, bundler chunks, and all human-facing surfaces directly from source. When the repo needs a React + Tailwind component library built from scratch first, direct the owner to `/better-design-system`; custom CSS or settled UI continues straight to Step 2.
- **Mode detection** (check project `design-system` skill, `docs/design-system.md`, `design-exceptions.json`, `lint:design`): in **Re-audit**, run a three-way reconciliation across **code ↔ skill/docs ↔ lint**, listing:
  1. **Code-vs-doc drift & duplicate patterns**: undocumented or contradicting UI patterns, plus any UI role built two ways across surfaces (a missing shared primitive);
  2. **Doc-vs-lint gaps**: written rules unenforced by `lint:design`;
  3. **Exception & non-goal gaps**: orphan/deleted/repeated `design-exceptions.json` entries and missing `Explicit non-goals`.
- **Verification layer**: locate any `.agents/skills/verify-*/` skill and its `features/` map.

**Completion criterion:** all human-facing surfaces, representative components, three-way divergences, duplicate UI patterns, and existing exception/verify artifacts are inventoried from source.

## 2. Grill for real design intent

Run a relentless `/grill-me` decision-tree interview until the frontier is empty. Ask all independent frontier decisions in one round (`Q1`, `Q2`, ...) with repo-grounded recommendations worded so `"yes"` accepts; hold dependent follow-ups for later rounds and wait for answers between rounds.

In **Re-audit**, only single rules aligned across code, skill/docs, and lint with zero drift are settled. Put every code-vs-doc divergence, duplicate UI pattern, doc-vs-lint gap (promote to lint, demote to non-goal, or delete stale rule), repeated exception, and missing non-goal on the frontier; settle design intent before wiring hooks or optional CI:

1. **Hard invariants (zero exceptions)**: e.g., raw hex outside token declarations, raw colors/shadows, `font:` shorthand on variable axes, `< 12px` floor, arbitrary radius/easing, missing `aria-label` on icon-only controls.
2. **Soft-rule ratchets (default-deny, registered exceptions only)**: rare intentional overrides registered in `design-exceptions.json` with stable target and reason.
3. **Bundle & chunk boundaries (optional)**: none, **chunk isolation**, **baseline growth ratchet**, or **hard byte cap**.
4. **Explicit non-goals**: styling areas intentionally left free.

Hold all edits until the user confirms the final rule list.

**Completion criterion:** every design-intent branch and three-way divergence is resolved with user confirmation.

## 3. Crystallize skill, deep docs, fail-closed ratchet & negative tests

Consult [`RECIPES.md`](RECIPES.md) and implement five layers:

1. **Single-source skill + dynamic disclosed reference + pointer**:
   - Write or reconcile the model-invoked project skill (`.agents/skills/design-system/SKILL.md`, symlinked to `.claude/skills/design-system` when Claude Code is used) following the shape, dynamic split rule, and 5-point check in [`RECIPES.md`](RECIPES.md).
   - **Dynamic split**: keep everything in `SKILL.md` when concise (`<= ~120` lines); once branch-only deep reference (palette hex tables, font packaging/CSP rationale, exception field schema, long `Explicit non-goals`, release checks) would bloat `SKILL.md`, disclose it into sibling `REFERENCE.md` (or an already-linked `docs/design-system.md`) behind a branching context pointer with zero repeated rules.
   - Add one single-line pointer in `AGENTS.md` (and `CODING_STANDARDS.md` if present) naming the `design-system` skill, `lint:design`, and `design-exceptions.json`.
2. **Static `lint:design`**: enforce confirmed rules standalone (outside `vite build`/`next build`) using the repo's ecosystem (Oxlint/ESLint, Stylelint, Node); every diagnostic names the concrete replacement, and bare disable comments targeting design rules fail **red**.
3. **Bidirectional `design-exceptions.json` ratchet**: follow the two-pass algorithm in [`RECIPES.md`](RECIPES.md) so unregistered overrides and stale/unused entries both fail **red**.
4. **Optional bundle/chunk gate**: wire confirmed chunk-isolation and/or gzip checks into the production `build` script.
5. **Negative proof tests**: prove clean repo exits `0`, and every hard invariant, unregistered soft violation, bare disable comment, deleted-file exception, and unused-target exception fails non-zero.

**Completion criterion:** `lint:design`, negative proof suite, and any enabled bundle gate exit `0` on the clean repo with zero undocumented exceptions and zero rule duplication between `SKILL.md` and any disclosed reference file.

## 4. Wire into `/maintain-verification-skill`, `Stop` hook & optional CI

- If `.agents/skills/verify-*/` exists, add or update `features/design-system.md` (indexed in `features/README.md`) or its design-system section with 4 headings (`## Sub-features`, `## How to get to it (user POV)`, `## Driving it with <harness>`, `## Gotchas`):
  - `Driving it`: run `lint:design` + negative suite, `git diff --exit-code origin/main -- design-exceptions.json` (flagging exception diffs for human review), and built-artifact `getComputedStyle` parity for critical typography/token invariants.
  - `Gotchas`: state that `/maintain-verification-skill` verifies silently without re-grilling; when rules drift or exceptions accumulate, report the drift and direct the owner to re-run `/setup-design-rules`.
- Otherwise point to `/create-verification-skill`.
- Wire `lint:design` and its negative suite into existing `predeploy` (or optional GitHub Actions/CI if used), and add a shared repo-owned `Stop` hook script wired non-destructively into `.claude/settings.json`, `.codex/hooks.json`, and `.agents/hooks.json` (see [`RECIPES.md`](RECIPES.md)).

**Completion criterion:** every documented command exits `0`, `verify-*/` has zero drift, and the final summary lists hard invariants, soft ratchets, registered exceptions, bundle checks, and the generated `design-system` skill path.
