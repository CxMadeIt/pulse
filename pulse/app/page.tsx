'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PULSE_COLORS,
  classify,
  dailyLevel,
  formatScore,
  seedFromDate,
  scoreRound,
  todayKey,
  type PulseColor,
} from '@/lib/game';
import { loadState, recordResult, type StoredState } from '@/lib/storage';
import ShareCard from '@/components/ShareCard';
import StripeCheckout from '@/components/StripeCheckout';

type Phase = 'idle' | 'demo' | 'playing' | 'between' | 'result' | 'endless';

type Round = {
  index: number;
  target: PulseColor;
  startedAt: number;          // ms (performance.now)
  beatMs: number;
  sweetWindowMs: number;
  tap?: number;               // ms vs target
  score?: number;
};

function playClickSound(sweet: boolean) {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = sweet ? 880 : 220;
    o.type = 'sine';
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    o.start();
    o.stop(ctx.currentTime + 0.14);
  } catch {}
}

export default function Page() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [stored, setStored] = useState<StoredState | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [score, setScore] = useState(0);
  const [pulseScale, setPulseScale] = useState(1);
  const [mode, setMode] = useState<'daily' | 'endless'>('daily');
  const [endlessBest, setEndlessBest] = useState(0);
  const roundsRef = useRef<Round[]>([]);
  const rafRef = useRef<number | null>(null);
  const pulseStartRef = useRef<number>(0);
  const startedRef = useRef<boolean>(false);

  const seed = useMemo(() => seedFromDate(), []);
  const level = useMemo(() => dailyLevel(seed), [seed]);
  const today = useMemo(() => todayKey(), []);

  // Load state once on mount
  useEffect(() => {
    setStored(loadState());
  }, []);

  // Already played today?
  const playedToday = stored?.scores?.[today] !== undefined;
  const dailyScore = stored?.scores?.[today];

  // Pulse animation loop — scales 1 -> 1.18 -> 1 on each beat
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'demo') return;
    function loop() {
      const now = performance.now();
      const t = (now - pulseStartRef.current) % level.beatMs;
      const phase01 = t / level.beatMs; // 0..1
      // Triangle wave: 0 at edges, 1 at center
      const s = 1 + 0.18 * (1 - Math.abs(phase01 - 0.5) * 2);
      setPulseScale(s);
      rafRef.current = requestAnimationFrame(loop);
    }
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase, level.beatMs]);

  const startGame = useCallback(() => {
    if (mode === 'daily' && playedToday) return;
    setScore(0);
    roundsRef.current = [];
    setMode('daily');
    setPhase('demo');
    pulseStartRef.current = performance.now();
    setTimeout(() => {
      setPhase('playing');
      startedRef.current = true;
      nextRound(0);
    }, 1400);
  }, [mode, playedToday]);

  const startEndless = useCallback(() => {
    setScore(0);
    roundsRef.current = [];
    setMode('endless');
    setPhase('endless');
    startedRef.current = true;
    pulseStartRef.current = performance.now();
    nextRound(0);
  }, []);

  function nextRound(index: number) {
    if (mode === 'endless') {
      const r: Round = {
        index,
        target: PULSE_COLORS[Math.floor(Math.random() * PULSE_COLORS.length)],
        startedAt: performance.now(),
        beatMs: level.beatMs,
        sweetWindowMs: level.sweetWindowMs,
      };
      setRound(r);
      roundsRef.current.push(r);
    } else {
      if (index >= level.rounds) {
        finishGame();
        return;
      }
      const r: Round = {
        index,
        target: level.color,
        startedAt: performance.now(),
        beatMs: level.beatMs,
        sweetWindowMs: level.sweetWindowMs,
      };
      setRound(r);
      roundsRef.current.push(r);
    }
  }

  function finishGame() {
    const final = roundsRef.current.reduce((s, r) => s + (r.score ?? 0), 0);
    setScore(final);
    if (mode === 'endless') {
      setEndlessBest((b) => Math.max(b, final));
      setPhase('result');
    } else {
      const next = recordResult(final);
      setStored(next);
      setPhase('result');
    }
    startedRef.current = false;
  }

  function handleTap() {
    if (phase !== 'playing' && phase !== 'endless') return;
    if (!round) return;
    const now = performance.now();
    // Distance to nearest downbeat (start of beat cycle)
    const t = ((now - pulseStartRef.current) % level.beatMs + level.beatMs) % level.beatMs;
    const dist = Math.min(t, level.beatMs - t); // distance to nearest beat
    const s = scoreRound(dist, round.sweetWindowMs);
    round.tap = dist;
    round.score = s;
    setScore((prev) => prev + s);
    setStored((st) => (st ? { ...st } : st));
    playClickSound(s >= 900);
    // Visual feedback flash
    setPulseScale(1.32);
    setTimeout(() => setPulseScale(1), 120);
    setPhase('between');
    setTimeout(() => {
      nextRound(round.index + 1);
      setPhase(mode === 'endless' ? 'endless' : 'playing');
    }, 450);
  }

  // Keyboard support (spacebar / enter) for desktop testing
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleTap();
      } else if (e.code === 'KeyD' && phase === 'idle') {
        startGame();
      } else if (e.code === 'KeyE' && phase === 'idle') {
        startEndless();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const classification = classify(score);

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grain opacity-30 mix-blend-overlay" />

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-full bg-gradient-to-br from-pulse-coral via-pulse-violet to-pulse-sky animate-beat" />
          <span className="text-sm font-semibold tracking-[0.18em] text-white/80">PULSE</span>
        </div>
        <div className="flex items-center gap-5 text-sm text-white/70">
          {stored && (
            <div className="flex items-center gap-2" title="Daily streak">
              <span className="text-pulse-amber">🔥</span>
              <span className="font-mono">{stored.streak}</span>
            </div>
          )}
          {stored && stored.bestScore > 0 && (
            <div className="flex items-center gap-2" title="Best score">
              <span className="text-white/50">best</span>
              <span className="font-mono">{formatScore(stored.bestScore)}</span>
            </div>
          )}
        </div>
      </header>

      {/* Status strip */}
      <div className="relative z-10 flex items-center justify-center gap-2 pb-6 text-xs uppercase tracking-[0.25em] text-white/40">
        <span>{today}</span>
        <span className="text-white/20">•</span>
        <span>{level.bpm} BPM</span>
        <span className="text-white/20">•</span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full" style={{ background: level.color.hex }} />
          {level.color.name}
        </span>
      </div>

      {/* Game stage */}
      <section className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-6 pt-2">
        <AnimatePresence mode="wait">
          {phase === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center gap-8 text-center"
            >
              <h1 className="text-balance text-5xl font-semibold leading-tight tracking-tight text-glow sm:text-6xl">
                match the pulse.
                <br />
                <span className="bg-gradient-to-r from-pulse-coral via-pulse-violet to-pulse-sky bg-clip-text text-transparent">
                  share your number.
                </span>
              </h1>
              <p className="max-w-md text-balance text-white/60">
                One tap. One rhythm. One number per day.
                The pulse beats — tap when it hits the sweet spot.
              </p>

              {playedToday ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="text-sm text-white/60">
                    You already played today
                  </div>
                  <div className="font-mono text-4xl text-white">
                    {formatScore(dailyScore ?? 0)}
                  </div>
                  <ShareCard
                    score={dailyScore ?? 0}
                    color={level.color}
                    date={today}
                    streak={stored?.streak ?? 0}
                  />
                  <button
                    onClick={startEndless}
                    className="mt-3 rounded-full border border-white/15 px-5 py-2 text-sm text-white/80 hover:bg-white/5"
                  >
                    play endless mode
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <button
                    onClick={startGame}
                    className="group relative rounded-full bg-white px-8 py-4 text-base font-semibold text-ink-950 transition hover:scale-[1.02] active:scale-100"
                  >
                    start today's pulse
                    <span className="ml-2 inline-block transition group-hover:translate-x-0.5">→</span>
                  </button>
                  <button
                    onClick={startEndless}
                    className="text-sm text-white/50 hover:text-white/80"
                  >
                    or play endless mode
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {(phase === 'playing' || phase === 'endless' || phase === 'between' || phase === 'demo') && round && (
            <motion.div
              key="play"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center"
            >
              <div className="mb-8 text-xs uppercase tracking-[0.3em] text-white/40">
                {phase === 'demo' && 'feel the rhythm'}
                {phase === 'playing' && `round ${round.index + 1} of ${level.rounds}`}
                {phase === 'endless' && `endless · round ${round.index + 1}`}
                {phase === 'between' && 'locked in'}
              </div>

              {/* Pulse target */}
              <button
                onClick={handleTap}
                onTouchStart={handleTap}
                className="relative grid h-72 w-72 place-items-center rounded-full focus:outline-none sm:h-80 sm:w-80"
                aria-label="tap when the pulse hits"
              >
                {/* Outer ring */}
                <div
                  className="absolute inset-0 rounded-full border border-white/10"
                  style={{
                    boxShadow: `0 0 80px ${round.target.hex}33, inset 0 0 60px ${round.target.hex}22`,
                  }}
                />
                {/* Sweet spot indicator (subtle) */}
                <div
                  className="absolute inset-6 rounded-full border border-dashed border-white/15"
                />
                {/* The pulse */}
                <motion.div
                  className="rounded-full"
                  style={{
                    width: 180,
                    height: 180,
                    background: `radial-gradient(circle, ${round.target.hex} 0%, ${round.target.hex}55 60%, transparent 100%)`,
                    scale: pulseScale,
                  }}
                  transition={{ duration: 0.05 }}
                />
                {/* Tap hint */}
                <span className="absolute -bottom-12 text-sm uppercase tracking-[0.25em] text-white/40">
                  tap
                </span>
              </button>

              {/* Live score */}
              <div className="mt-16 font-mono text-3xl text-white/80">
                {formatScore(score)}
              </div>
            </motion.div>
          )}

          {phase === 'result' && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center gap-6 text-center"
            >
              <div className="text-6xl">{classification.emoji}</div>
              <div className="text-xs uppercase tracking-[0.3em] text-white/50">
                {classification.label}
              </div>
              <div className="font-mono text-7xl font-semibold text-glow">
                {formatScore(score)}
              </div>

              {mode === 'daily' && (
                <ShareCard
                  score={score}
                  color={level.color}
                  date={today}
                  streak={stored?.streak ?? 0}
                />
              )}

              {mode === 'endless' && (
                <div className="flex flex-col items-center gap-4">
                  <div className="text-sm text-white/60">
                    endless best: <span className="font-mono text-white">{formatScore(Math.max(endlessBest, score))}</span>
                  </div>
                  <button
                    onClick={startEndless}
                    className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink-950 hover:scale-[1.02]"
                  >
                    play again
                  </button>
                </div>
              )}

              {mode === 'daily' && (
                <div className="mt-6">
                  <StripeCheckout />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <footer className="relative z-10 mx-auto mt-12 max-w-3xl px-6 pb-8 text-center text-xs text-white/30">
        <p>
          PULSE by{' '}
          <a href="https://homeostasislabs.xyz" className="hover:text-white/60">
            Homeostasis Labs
          </a>{' '}
          · one tap, every day
        </p>
      </footer>
    </main>
  );
}
