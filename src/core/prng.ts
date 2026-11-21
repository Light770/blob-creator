export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform float in [min, max). */
  range(min: number, max: number): number;
  /** Uniform integer in [min, max] inclusive. */
  int(min: number, max: number): number;
  /** Returns true with probability p in [0, 1]. */
  chance(probability: number): boolean;
  /** Picks a deterministic item from a non-empty array. */
  pick<T>(items: readonly T[]): T;
  /** Returns a deterministically shuffled shallow copy. */
  shuffle<T>(items: readonly T[]): T[];
  /** Creates an isolated child PRNG stream under a namespace. */
  fork(namespace: string): Rng;
}

/** 32-bit FNV-1a hash returning an unsigned 32-bit integer. */
export function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Short 6-char deterministic hex hash suitable for SVG <defs> ID prefixes. */
export function hashHex(input: string): string {
  return hashSeed(input).toString(16).padStart(8, '0').slice(0, 6);
}

/** Deterministic Mulberry32 PRNG seeded via FNV-1a. */
export function createRng(seed: string): Rng {
  let state = hashSeed(seed);

  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => {
      const lo = Math.ceil(Math.min(min, max));
      const hi = Math.floor(Math.max(min, max));
      return Math.floor(lo + next() * (hi - lo + 1));
    },
    chance: (p) => next() < p,
    pick: <T>(items: readonly T[]): T => {
      if (items.length === 0) {
        throw new Error('Rng.pick() called with an empty array');
      }
      return items[Math.floor(next() * items.length)];
    },
    shuffle: <T>(items: readonly T[]): T[] => {
      const arr = [...items];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    fork: (ns: string) => createRng(`${seed}::${ns}`),
  };
}

