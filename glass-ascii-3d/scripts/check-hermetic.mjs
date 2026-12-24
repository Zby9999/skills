#!/usr/bin/env node
/**
 * Verifies that the glass-ascii-3d skill package is hermetic:
 *   1. Every relative Markdown link resolves to a file inside the skill root.
 *   2. No file leaks external repository or host machine paths.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

const FORBIDDEN = [
  { label: "external landing/ path", re: /\blanding\/(?:src|scripts|public|prototypes)\//g },
  { label: "external storyboard path", re: /\banti-slop-storyboard\//g },
  { label: "host workspace path", re: /\/Users\/|Curly Design/g },
  { label: "removed case-studies.md ref", re: /\bcase-studies\.md\b/g },
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const errors = [];
for (const file of walk(ROOT)) {
  const rel = relative(ROOT, file);
  if (rel === "scripts/check-hermetic.mjs") continue;
  const text = readFileSync(file, "utf8");

  for (const { label, re } of FORBIDDEN) {
    const hits = text.match(re);
    if (hits) errors.push(`${rel}: forbidden ${label} (${hits[0]})`);
  }

  if (file.endsWith(".md")) {
    for (const match of text.matchAll(/\[[^\]]+\]\(([^)#]+)(?:#[^)]+)?\)/g)) {
      const target = match[1].trim();
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const resolved = resolve(dirname(file), target);
      if (!resolved.startsWith(ROOT) || !existsSync(resolved)) {
        errors.push(`${rel}: dangling link -> ${target}`);
      }
    }
  }
}

if (errors.length) {
  console.error("Hermetic check failed:\n" + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}

console.log(`Hermetic check passed for ${ROOT}`);
