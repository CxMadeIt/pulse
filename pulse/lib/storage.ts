// lib/storage.ts — local persistence for streaks + best scores
import { todayKey } from './game';

export type StoredState = {
  streak: number;
  lastPlayedDate: string | null;
  bestScore: number;
  bestScoreDate: string | null;
  totalGames: number;
  scores: Record<string, number>; // date -> score
};

const KEY = 'pulse:v1';

const empty: StoredState = {
  streak: 0,
  lastPlayedDate: null,
  bestScore: 0,
  bestScoreDate: null,
  totalGames: 0,
  scores: {},
};

export function loadState(): StoredState {
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return { ...empty, ...parsed, scores: { ...(parsed.scores ?? {}) } };
  } catch {
    return empty;
  }
}

export function saveState(state: StoredState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore quota */
  }
}

export function recordResult(score: number, today: string = todayKey()): StoredState {
  const prev = loadState();
  const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86400000)
    .toISOString().slice(0, 10);
  const continuing = prev.lastPlayedDate === yesterday;
  const sameDay = prev.lastPlayedDate === today;
  const streak = sameDay ? prev.streak : continuing ? prev.streak + 1 : 1;
  const bestScore = Math.max(prev.bestScore, score);
  const bestScoreDate = score > prev.bestScore ? today : prev.bestScoreDate;
  const next: StoredState = {
    streak,
    lastPlayedDate: today,
    bestScore,
    bestScoreDate,
    totalGames: prev.totalGames + (sameDay ? 0 : 1),
    scores: { ...prev.scores, [today]: score },
  };
  saveState(next);
  return next;
}
