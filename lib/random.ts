/**
 * Deterministic seeded pseudo-random number generator (Mulberry32).
 * Given the same numeric seed, produces the exact same sequence of floats in [0, 1).
 */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return function nextRandom(): number {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a fresh non-zero 32-bit positive integer seed.
 */
export function generateSeed(): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return (buf[0] % 999_999_999) + 1;
  }
  return Math.floor(Math.random() * 999_999_999) + 1;
}

export function randomRange(rand: () => number, min: number, max: number): number {
  return min + rand() * (max - min);
}

export function randomInt(rand: () => number, min: number, max: number): number {
  return Math.floor(randomRange(rand, min, max + 1));
}

export function pickRandom<T>(rand: () => number, items: readonly T[]): T {
  const index = Math.min(items.length - 1, Math.floor(rand() * items.length));
  return items[index];
}

export function pickWeighted<T>(
  rand: () => number,
  entries: readonly { value: T; weight: number }[]
): T {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let target = rand() * total;
  for (const entry of entries) {
    target -= entry.weight;
    if (target <= 0) {
      return entry.value;
    }
  }
  return entries[entries.length - 1].value;
}

export function shuffleArray<T>(rand: () => number, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
