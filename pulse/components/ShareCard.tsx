'use client';

import { useState } from 'react';
import type { PulseColor } from '@/lib/game';
import { formatScore } from '@/lib/game';

type Props = {
  score: number;
  color: PulseColor;
  date: string;
  streak: number;
};

export default function ShareCard({ score, color, date, streak }: Props) {
  const [copied, setCopied] = useState(false);

  const shareText = `PULSE ${formatScore(score)} ${color.emoji} ${date}\nday ${streak} · homeostasislabs.xyz`;

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'PULSE',
          text: shareText,
          url: 'https://homeostasislabs.xyz',
        });
        trackShare('native');
        return;
      } catch {
        /* fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      trackShare('clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="mt-4 flex flex-col items-center gap-3">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-4">
        <div className="font-mono text-xs text-white/50">share</div>
        <div className="font-mono text-base text-white/90">{shareText}</div>
      </div>
      <button
        onClick={handleShare}
        className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 hover:scale-[1.02]"
      >
        {copied ? 'copied ✓' : 'share my number'}
      </button>
    </div>
  );
}

function trackShare(channel: string) {
  // Stub: wire to Plausible custom event, PostHog, or a Cloudflare Worker
  // analytics endpoint here. For v1 we keep it client-only and silent.
  if (typeof window === 'undefined') return;
  try {
    if (typeof (window as any).plausible === 'function') {
      (window as any).plausible('share', { props: { channel } });
    }
  } catch {}
}
