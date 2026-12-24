#!/usr/bin/env node
/**
 * Packs baked AVIF entrance folders into single content-hashed `.pack` binaries
 * so web players stream frames coarse-to-fine in one HTTP request instead of
 * issuing 120-180 individual frame requests.
 *
 * Binary layout:
 *   [uint32LE headerLen][UTF-8 JSON {"f":[[frameIdx, byteLen], ...]}][AVIF bytes...]
 *
 * Frame order:
 *   1. Keyframes: [0, (optional hold frame), frames - 1]
 *   2. Coarse sweep: halving gaps 64 -> 32 -> 16 -> 8 (recorded as `coarse` byte offset)
 *   3. Loop tail frames: frames .. count - 1
 *   4. Fine fill: halving gaps 4 -> 2 -> 1
 *
 * Usage:
 *   node scripts/pack-entrances.mjs \
 *     --public ./public \
 *     --out /media/packs \
 *     --manifest ./src/baked-packs.ts \
 *     --shot /media/hero:120 \
 *     --shot /media/lens:meta
 *
 * Or pass --config ./shots.json containing:
 *   {
 *     "publicDir": "./public",
 *     "outUrl": "/media/packs",
 *     "manifest": "./src/baked-packs.ts",
 *     "shots": [{ "base": "/media/hero", "frames": 120 }, { "base": "/media/lens", "meta": true }]
 *   }
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const COARSE_STEP = 8;

function parseArgs(argv) {
  let publicDir = "./public";
  let outUrl = "/media/packs";
  let manifestPath = "./src/baked-packs.ts";
  let configPath = null;
  const shots = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--public") publicDir = argv[++i];
    else if (arg === "--out") outUrl = argv[++i];
    else if (arg === "--manifest") manifestPath = argv[++i];
    else if (arg === "--config") configPath = argv[++i];
    else if (arg === "--shot") {
      const spec = argv[++i] ?? "";
      const sep = spec.lastIndexOf(":");
      if (sep <= 0) throw new Error(`Invalid --shot "${spec}". Expected <base>:<frames|meta>.`);
      const base = spec.slice(0, sep);
      const tail = spec.slice(sep + 1);
      shots.push(tail === "meta" ? { base, meta: true } : { base, frames: Number(tail) });
    } else if (arg === "--help" || arg === "-h") {
      console.log("Usage: node pack-entrances.mjs --public <dir> --out </media/packs> --manifest <file.ts> --shot <base>:<frames|meta>");
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (configPath) {
    const cfg = JSON.parse(readFileSync(resolve(configPath), "utf8"));
    if (cfg.publicDir) publicDir = cfg.publicDir;
    if (cfg.outUrl) outUrl = cfg.outUrl;
    if (cfg.manifest) manifestPath = cfg.manifest;
    if (Array.isArray(cfg.shots)) shots.push(...cfg.shots);
  }

  if (!shots.length) {
    throw new Error("No shots specified. Pass at least one --shot <base>:<frames|meta> or --config <file.json>.");
  }

  return {
    publicDir: resolve(publicDir),
    outUrl: outUrl.startsWith("/") ? outUrl : `/${outUrl}`,
    manifestPath: resolve(manifestPath),
    shots,
  };
}

function frameOrder(frames, count, first) {
  const ordered = [...first, frames - 1];
  const seen = new Set(ordered);
  const halve = (from, to) => {
    for (let step = from; step >= to; step /= 2) {
      for (let i = 0; i < frames; i += step) {
        if (!seen.has(i)) {
          seen.add(i);
          ordered.push(i);
        }
      }
    }
  };
  halve(64, COARSE_STEP);
  const coarse = ordered.length;
  for (let k = frames; k < count; k++) ordered.push(k);
  halve(COARSE_STEP / 2, 1);
  return { ordered, coarse };
}

const { publicDir, outUrl, manifestPath, shots } = parseArgs(process.argv.slice(2));
const outDir = join(publicDir, outUrl);
mkdirSync(outDir, { recursive: true });

const packs = {};
for (const shot of shots) {
  let frames = shot.frames;
  let first = [0];
  if (shot.meta) {
    const meta = JSON.parse(readFileSync(join(publicDir, shot.base, "meta.json"), "utf8"));
    frames = meta.frames;
    first = meta.holdAt != null ? [0, Math.round(meta.holdAt * (meta.frames - 1))] : [0];
  }
  if (!Number.isInteger(frames) || frames < 2) {
    throw new Error(`Invalid frame count for ${shot.base}: ${frames}`);
  }

  for (const set of ["entrance", "entrance-1x"]) {
    const dir = `${shot.base.replace(/\/$/, "")}/${set}`;
    const fullDir = join(publicDir, dir);
    if (!existsSync(fullDir)) continue;

    const count = readdirSync(fullDir).filter((f) => /^\d{4}\.avif$/.test(f)).length;
    if (count < frames) {
      throw new Error(`${dir}: found ${count} AVIF frames, expected at least ${frames}.`);
    }

    const { ordered, coarse } = frameOrder(frames, count, first);
    const entries = ordered.map((i) => [i, readFileSync(join(fullDir, `${String(i).padStart(4, "0")}.avif`))]);
    const header = Buffer.from(JSON.stringify({ f: entries.map(([i, buf]) => [i, buf.length]) }));
    const headerLen = Buffer.alloc(4);
    headerLen.writeUInt32LE(header.length);

    const pack = Buffer.concat([headerLen, header, ...entries.map(([, buf]) => buf)]);
    const hash = createHash("sha256").update(pack).digest("hex").slice(0, 10);
    const name = dir.replace(/^\/+/, "").replace(/^media\//, "").replaceAll("/", "-");
    const file = `${name}.${hash}.pack`;

    for (const old of readdirSync(outDir)) {
      if (old.startsWith(`${name}.`) && old.endsWith(".pack") && old !== file) {
        unlinkSync(join(outDir, old));
      }
    }
    if (!existsSync(join(outDir, file))) writeFileSync(join(outDir, file), pack);

    const coarseBytes = 4 + header.length + entries.slice(0, coarse).reduce((sum, [, buf]) => sum + buf.length, 0);
    packs[dir] = { src: `${outUrl}/${file}`, coarse: coarseBytes };
    console.log(
      `${dir}: ${count} frames, ${(pack.length / 1e6).toFixed(2)} MB ` +
      `(coarse: ${coarse} frames, ${(coarseBytes / 1e6).toFixed(2)} MB) -> ${file}`,
    );
  }
}

mkdirSync(dirname(manifestPath), { recursive: true });
const ts =
  `// Generated by pack-entrances.mjs: maps each baked entrance folder to its .pack binary and coarse byte range.\n` +
  `export const PACKS: Record<string, { src: string; coarse: number }> = ${JSON.stringify(packs, null, 2)};\n`;

if (!existsSync(manifestPath) || readFileSync(manifestPath, "utf8") !== ts) {
  writeFileSync(manifestPath, ts);
}
