# Skills

A collection of reusable Agent Skills following the open `<skill-name>/SKILL.md` layout (with `agents/openai.yaml` policies for Codex and `disable-model-invocation` frontmatter for Claude Code / Antigravity).

## Install

Install all skills across supported coding agents (Claude Code, Codex, Antigravity, Cursor, etc.):

```bash
npx skills add Zby9999/skills
```

Install specific skills only:

```bash
npx skills add Zby9999/skills --skill setup-ui-gates --skill setup-design-lint
```

## Available Skills

| Skill | Invocation | What it does |
| --- | --- | --- |
| [`setup-ui-gates`](setup-ui-gates/SKILL.md) | Explicit (`/setup-ui-gates` / `$setup-ui-gates`) | Installs permanent, fail-closed browser physics gates against production builds (Slow 4G `CLS = 0`, first-paint reload continuity, 4x CPU tail latency, multi-theme state tokens, optical alignment, keyboard focus). |
| [`setup-design-lint`](setup-design-lint/SKILL.md) | Explicit (`/setup-design-lint` / `$setup-design-lint`) | Runs a repo-first three-way audit and `/grill-me` design-intent interview, codifies `docs/design-system.md`, installs a fail-closed `lint:design` + bidirectional `design-exceptions.json` ratchet, and wires a shared cross-harness `Stop` hook. |
| [`explain-ui`](explain-ui/SKILL.md) | Explicit (`/explain-ui` / `$explain-ui`) | Explains a UI element's appearance or motion, its controlling parameters in code, and how to adjust them without editing files by default. |
| [`eval-driven-optimize`](eval-driven-optimize/SKILL.md) | Explicit (`/eval-driven-optimize` / `$eval-driven-optimize`) | Iteratively improves a target using explicit baselines, deterministic evaluations, single-variable hill-climbing, and non-regression guardrails. |
| [`read-paper-roughly`](read-paper-roughly/SKILL.md) | Auto / Explicit | Rapidly assesses an academic paper's core problem, research value, relevance to your goal, and highest-value sections. |
| [`paper-to-bilingual-html`](paper-to-bilingual-html/SKILL.md) | Auto / Explicit | Turns a full academic PDF into an unabridged paragraph-by-paragraph English–Chinese side-by-side HTML edition with cropped figures and tables. |

## Recommended Order for Web Projects

1. **Day 1 (UI running, style still evolving)**: run `setup-ui-gates` to lock browser physics (`CLS = 0`, reload continuity, frame sync, keyboard focus) without constraining visual exploration.
2. **Once design & components stabilize**: run `setup-design-lint` to reconcile `docs/design-system.md`, enforce confirmed rules with actionable errors, and enable the lightweight cross-harness `Stop` hook.
