# Skills

A collection of reusable Agent Skills following the open `<skill-name>/SKILL.md` layout (with `agents/openai.yaml` policies for Codex and `disable-model-invocation` frontmatter for Claude Code / Antigravity).

## Install

Install all skills across supported coding agents (Claude Code, Codex, Antigravity, Cursor, etc.):

```bash
npx skills add Zby9999/skills
```

Install specific skills only:

```bash
npx skills add Zby9999/skills --skill setup-ui-gates --skill setup-design-rules
```

## Available Skills

| Skill | Invocation | What it does |
| --- | --- | --- |
| [`setup-ui-gates`](setup-ui-gates/SKILL.md) | Explicit (`/setup-ui-gates` / `$setup-ui-gates`) | Installs or re-audits permanent, fail-closed browser physics gates across `cold`, `warm`, and local `dev-hmr` lifecycles (scope gates with non-empty JSON witnesses & `vacuous_guard`, `CLS = 0`, preload scanner & continuous CDP/`Range.width` font trajectory, HMR CSS perturbation, per-invariant directed mutants, 4x CPU tail latency, multi-theme state tokens, optical alignment, keyboard focus, and quarantine triage). |
| [`setup-design-rules`](setup-design-rules/SKILL.md) | Explicit (`/setup-design-rules` / `$setup-design-rules`) | Runs a repo-first audit (routing greenfield React+Tailwind libraries to `/better-design-system`) and `/grill-me` design-intent interview, writes a project `design-system` skill (with dynamic split to `REFERENCE.md` / `docs/design-system.md`), installs a fail-closed `lint:design` + bidirectional `design-exceptions.json` ratchet, and wires a shared cross-harness `Stop` hook. |
| [`explain-ui`](explain-ui/SKILL.md) | Explicit (`/explain-ui` / `$explain-ui`) | Explains a UI element's appearance or motion, its controlling parameters in code, and how to adjust them without editing files by default. |
| [`eval-driven-optimize`](eval-driven-optimize/SKILL.md) | Explicit (`/eval-driven-optimize` / `$eval-driven-optimize`) | Iteratively improves a target using explicit baselines, deterministic evaluations, single-variable hill-climbing, and non-regression guardrails. |
| [`read-paper-roughly`](read-paper-roughly/SKILL.md) | Auto / Explicit | Rapidly assesses an academic paper's core problem, research value, relevance to your goal, and highest-value sections. |
| [`paper-to-bilingual-html`](paper-to-bilingual-html/SKILL.md) | Auto / Explicit | Turns a full academic PDF into an unabridged paragraph-by-paragraph English–Chinese side-by-side HTML edition with cropped figures and tables. |
| [`glass-ascii-3d`](glass-ascii-3d/SKILL.md) | Auto / Explicit | Build, tune, and bake Three.js scenes with glass cubes, sparkling ASCII, and film-graded subjects. |

## Recommended Order for Web Projects

1. **Day 1 (UI running, style still evolving)**: run `setup-ui-gates` to lock browser physics (`CLS = 0`, reload continuity, frame sync, keyboard focus) without constraining visual exploration.
2. **Once design & components stabilize**: run `setup-design-rules` to write or reconcile the project `design-system` skill, enforce confirmed rules with actionable errors, and enable the lightweight cross-harness `Stop` hook.
