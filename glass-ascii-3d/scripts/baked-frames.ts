/**
 * Streams coarse-to-fine `.pack` entrance binaries and caches compressed AVIF
 * frame Blobs at module scope so players can mount/unmount without re-fetching
 * or flashing grey. Falls back to individual frame fetches if a pack fails.
 *
 * Pass your generated `PACKS` manifest (written by `pack-entrances.mjs`) into
 * `createFrameStore(PACKS)`.
 */

export type PackEntry = { src: string; coarse: number };
export type PackManifest = Record<string, PackEntry>;

type PackState = {
  dir: string;
  src: string;
  coarseEnd: number;
  waiting: Map<string, { resolve: (b: Blob) => void; reject: (e: unknown) => void }>;
  coarse?: Promise<void>;
  all?: Promise<void>;
  chunks: Uint8Array[];
  have: number;
  end: number;
  headLen: number;
  index: [number, number][] | null;
  next: number;
};

export function createFrameStore(manifest: PackManifest) {
  const files = new Map<string, Promise<Blob>>();
  const jsonCache = new Map<string, Promise<unknown>>();
  const packs = new Map<string, PackState>();
  const loaded = new Set<string>();
  const reading = new Set<Promise<void>>();

  function fetchOne(url: string): Promise<Blob> {
    return fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.blob();
    });
  }

  function packOf(dir: string): PackState | null {
    const entry = manifest[dir];
    if (!entry || loaded.has(dir)) return null;
    let pack = packs.get(dir);
    if (!pack) {
      pack = {
        dir,
        src: entry.src,
        coarseEnd: entry.coarse,
        waiting: new Map(),
        chunks: [],
        have: 0,
        end: 0,
        headLen: -1,
        index: null,
        next: 0,
      };
      packs.set(dir, pack);
    }
    return pack;
  }

  function take(pk: PackState, n: number) {
    const out = new Uint8Array(n);
    for (let at = 0; at < n;) {
      const chunk = pk.chunks[0];
      const k = Math.min(chunk.length, n - at);
      out.set(chunk.subarray(0, k), at);
      at += k;
      if (k === chunk.length) pk.chunks.shift();
      else pk.chunks[0] = chunk.subarray(k);
    }
    pk.have -= n;
    return out;
  }

  function parse(pk: PackState) {
    if (pk.headLen < 0 && pk.have >= 4) {
      pk.headLen = new DataView(take(pk, 4).buffer).getUint32(0, true);
    }
    if (!pk.index && pk.headLen >= 0 && pk.have >= pk.headLen) {
      pk.index = JSON.parse(new TextDecoder().decode(take(pk, pk.headLen))).f;
    }
    while (pk.index && pk.next < pk.index.length && pk.have >= pk.index[pk.next][1]) {
      const [i, n] = pk.index[pk.next++];
      const url = `${pk.dir}/${String(i).padStart(4, "0")}.avif`;
      const blob = new Blob([take(pk, n)], { type: "image/avif" });
      const waiter = pk.waiting.get(url);
      if (waiter) {
        pk.waiting.delete(url);
        waiter.resolve(blob);
      } else if (!files.has(url)) {
        files.set(url, Promise.resolve(blob));
      }
    }
  }

  async function readRange(pk: PackState, to: number | null, priority: RequestPriority) {
    if (loaded.has(pk.dir) || (to !== null && pk.end >= to)) return;
    const res = await fetch(pk.src, {
      priority,
      headers: { Range: `bytes=${pk.end}-${to === null ? "" : to - 1}` },
    });
    if (!res.ok || !res.body) throw new Error(`${pk.src}: ${res.status}`);
    let skip = res.status === 206 ? 0 : pk.end;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      let view = value;
      if (skip) {
        const k = Math.min(skip, view.length);
        skip -= k;
        view = view.subarray(k);
      }
      if (!view.length) continue;
      pk.chunks.push(view);
      pk.have += view.length;
      pk.end += view.length;
      parse(pk);
    }
  }

  function finish(pk: PackState) {
    if (loaded.has(pk.dir)) return;
    loaded.add(pk.dir);
    packs.delete(pk.dir);
    pk.chunks = [];
    for (const [url, waiter] of pk.waiting) fetchOne(url).then(waiter.resolve, waiter.reject);
    pk.waiting.clear();
  }

  function track(p: Promise<void>) {
    reading.add(p);
    p.finally(() => reading.delete(p));
    return p;
  }

  function loadEntrance(
    dir: string,
    part: "coarse" | "all" = "all",
    priority: RequestPriority = "high",
  ): Promise<void> {
    const pk = packOf(dir);
    if (!pk) return Promise.resolve();
    if (part === "coarse" && pk.coarse) return pk.coarse;
    if (part === "coarse") {
      return (pk.coarse = track(readRange(pk, pk.coarseEnd, priority).catch(() => finish(pk))));
    }
    if (!pk.all) {
      pk.all = track(
        (pk.coarse ?? Promise.resolve())
          .then(() => readRange(pk, null, priority))
          .catch(() => {})
          .then(() => finish(pk)),
      );
      pk.coarse ??= pk.all;
    }
    return pk.all;
  }

  function fetchFrame(url: string): Promise<Blob> {
    let p = files.get(url);
    if (p) return p;
    const dir = url.slice(0, url.lastIndexOf("/"));
    const pack = packOf(dir);
    if (pack) {
      let resolve!: (b: Blob) => void;
      let reject!: (e: unknown) => void;
      p = new Promise<Blob>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      pack.waiting.set(url, { resolve, reject });
      loadEntrance(dir);
    } else {
      p = fetchOne(url);
    }
    p.catch(() => files.delete(url));
    files.set(url, p);
    return p;
  }

  function entranceAsked(dir: string, part: "coarse" | "all") {
    const pk = packs.get(dir);
    return !manifest[dir] || loaded.has(dir) || !!(part === "coarse" ? pk?.coarse : pk?.all);
  }

  function entrancesReading() {
    return reading.size > 0;
  }

  function packsIdle(): Promise<void> {
    return reading.size ? Promise.all(reading).then(packsIdle) : Promise.resolve();
  }

  /** Wait until `dir` and any active prefetch packs finish so loop videos do not steal entrance bandwidth. */
  async function entrancesIn(dir: string) {
    await loadEntrance(dir);
    for (;;) {
      await packsIdle();
      await new Promise((r) => setTimeout(r, 100));
      if (!reading.size) return;
    }
  }

  function fetchJson<T>(url: string): Promise<T> {
    let p = jsonCache.get(url);
    if (!p) {
      p = fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.json();
      });
      p.catch(() => jsonCache.delete(url));
      jsonCache.set(url, p);
    }
    return p as Promise<T>;
  }

  return { fetchFrame, loadEntrance, entranceAsked, entrancesReading, packsIdle, entrancesIn, fetchJson };
}
