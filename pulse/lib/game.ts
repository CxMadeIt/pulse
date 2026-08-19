// lib/game.ts — core PULSE mechanics

// Deterministic hash (mulberry32) seeded from a string so every player
// on Earth gets the same pulse for the same date.
export function seedFromDate(date: Date = new Date()): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  const key = `${y}-${m}-${d}`;
  let h = 1779033703 ^ key.length;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

export function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const PULSE_COLORS = [
  { name: 'Coral', hex: '#ff5d6c', emoji: '🌊' },
  { name: 'Amber', hex: '#ffb547', emoji: '🔥' },
  { name: 'Mint',  hex: '#57e2a6', emoji: '🌿' },
  { name: 'Sky',   hex: '#5cc9ff', emoji: '💧' },
  { name: 'Violet',hex: '#a779ff', emoji: '⚡' },
  { name: 'Rose',  hex: '#ff7ab6', emoji: '🌸' },
] as const;

export type PulseColor = typeof PULSE_COLORS[number];

export function dailyLevel(seed: number) {
  const rng = mulberry32(seed);
  const color = PULSE_COLORS[Math.floor(rng() * PULSE_COLORS.length)];
  const bpm = 60 + Math.floor(rng() * 50); // 60..110
  const beatMs = 60000 / bpm;
  const sweetWindowMs = beatMs * 0.14;
  const rounds = 10;
  return { color, bpm, beatMs, sweetWindowMs, rounds };
}

export function scoreRound(distanceMs: number, sweetWindowMs: number): number {
  if (distanceMs <= sweetWindowMs / 2) return 1000;
  const falloff = 600;
  const k = Math.exp(-Math.max(0, distanceMs - sweetWindowMs / 2) / falloff);
  return Math.round(1000 * k);
}

export function classify(score: number): { label: string; emoji: string } {
  if (score >= 9000) return { label: 'IN THE ZONE', emoji: '🌊' };
  if (score >= 7500) return { label: 'ON BEAT', emoji: '🎯' };
  if (score >= 5000) return { label: 'FINDING IT', emoji: '✨' };
  return { label: 'KEEP PRACTICING', emoji: '🌱' };
}

export function formatScore(n: number): string {
  return n.toString().padStart(4, '0');
}

export function todayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
