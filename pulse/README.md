# PULSE

> one tap. one rhythm. one number per day.

A daily rhythm-reaction web game by **Homeostasis Labs** — a Homeostasis Labs product.
Live at **homeostasislabs.xyz**.

## The idea

Every day, the world gets the same pulse — a color, a beat, a sweet spot.
You get 10 rounds to tap when the pulse hits the sweet spot.
Your score is a 4-digit number. You share it. Your friends try to beat it.
You come back tomorrow because the streak is on the line.

## Why it's viral

- **Daily scarcity** — one chance per day, like Wordle / Connections
- **Shareable score** — copy-paste 4-digit code, no screenshot needed
- **Skill ceiling is high, floor is zero** — anyone can play in 10 seconds
- **Looks gorgeous on video** — pulsing colors + audio sync = TikTok-loop bait
- **Built-in competition** — global seed means everyone's playing the same puzzle

## Monetization hooks (built in, off by default)

- `components/StripeCheckout.tsx` — `$4.99/mo PULSE Pro` (no ads, streak freeze, stats). Front-end only.
- Stripe checkout endpoint — deploy a Cloudflare Worker at `/api/checkout` that creates a Checkout Session, then flip `ENABLE = true` in `StripeCheckout.tsx`.
- Streak freeze IAP — wired via storage layer, ready to charge
- Color pack IAP — new palettes as paid packs

> **Why no API routes yet?** Next.js `output: 'export'` produces a fully static site — perfect for Cloudflare Pages free tier and edge speed. Server-side checkout will live in a Worker, which we'll add in v2 once we have DAU to charge.

## Run locally

```bash
cd pulse
npm install
npm run dev   # http://localhost:3030 (port 3000 is taken by Remotion on this machine)
```

## Build & deploy

```bash
npm run build        # static export to ./out
npx wrangler pages deploy ./out --project-name=pulse
```

Connect `homeostasislabs.xyz` in the Cloudflare Pages dashboard.

## Stack

- **Next.js 14** (App Router, static export)
- **Tailwind CSS** — custom dark palette, motion-first
- **Framer Motion** — micro-interactions everywhere
- **Stripe** (scaffolded, gated behind `ENABLE` flag)
- **Cloudflare Pages** (free tier, edge-fast)

## Architecture

```
pulse/
├── app/
│   ├── layout.tsx          # root layout, fonts, favicon, viewport
│   ├── page.tsx            # the whole game (game loop + UI)
│   ├── globals.css         # dark palette + motion utilities
│   └── api/
│       ├── event/route.ts  # analytics collector
│       └── checkout/route.ts # Stripe checkout
├── components/
│   ├── ShareCard.tsx       # 4-digit share text + native + clipboard
│   └── StripeCheckout.tsx  # Pro subscription button
├── lib/
│   ├── game.ts             # deterministic daily seed, scoring, classify
│   └── storage.ts          # localStorage: streak, best, history
└── public/
    └── favicon.svg
```

## Daily seed

`lib/game.ts → seedFromDate()` returns a deterministic integer for `(YYYY-MM-DD)`.
Everyone on Earth gets the same color + BPM for the same day.
That's what makes the share-text score meaningful — your friend is playing the *same* pulse.

## Metrics to track

Drop the Plausible snippet in `app/layout.tsx` and instrument:

- `play_started` — DAU proxy
- `play_completed` — completion rate
- `share` — viral coefficient (with channel: clipboard / native / etc.)
- `pro_upgrade_click` — funnel

The `trackShare()` function in `components/ShareCard.tsx` already calls `plausible('share', ...)` if Plausible is loaded.

## Phase plan

- **v1 (tonight)**: Daily mode + share button. Free, no backend. ← we are here
- **v2 (week 1)**: Stripe Pro live, Plausible analytics, server-side leaderboard
- **v3 (week 2-4)**: TikTok-friendly "share my pulse" video generator
- **v4 (month 2)**: iOS PWA / App Store via Capacitor

## Taste-driven choices

Built per Homeostasis Labs playbook:
- Viral-first, shareable score, daily loop
- Dark mode only — no toggle, no compromise
- Motion everywhere — pulse animates on beat, results animate in
- Micro-interactions on every tap, every score, every share
- No "vibecode slop" — bespoke palette, custom favicon, branded stamp
- Free-first hosting (Cloudflare Pages), monetize when retention is real

---

homeostasislabs.xyz