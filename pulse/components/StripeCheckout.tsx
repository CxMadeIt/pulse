'use client';

import { useState } from 'react';

// Stripe checkout scaffold. Disabled in v1 (static export = no Node runtime).
// When you flip ENABLE, deploy a Cloudflare Worker at /api/checkout that
// creates a Stripe Checkout Session and returns { url }. Then update this
// component's fetch('/api/checkout') to point at that Worker.
const ENABLE = false;
const PRICE_LABEL = 'PULSE Pro';
const PRICE_AMOUNT = '$4.99/mo';

export default function StripeCheckout() {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!ENABLE) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 px-5 py-4 text-center text-xs text-white/40">
        Pro subscription · {PRICE_AMOUNT} · ready to launch
      </div>
    );
  }

  async function go() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch('/api/checkout', { method: 'POST' });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else setErr(data.error ?? 'Could not start checkout');
    } catch (e) {
      setErr(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={go}
        disabled={loading}
        className="rounded-full bg-gradient-to-r from-pulse-coral via-pulse-violet to-pulse-sky px-6 py-3 text-sm font-semibold text-ink-950 hover:scale-[1.02] disabled:opacity-50"
      >
        {loading ? 'loading…' : `${PRICE_LABEL} · ${PRICE_AMOUNT}`}
      </button>
      <div className="text-[10px] uppercase tracking-[0.25em] text-white/40">
        no ads · streak freeze · stats
      </div>
      {err && <div className="text-xs text-pulse-coral">{err}</div>}
    </div>
  );
}
