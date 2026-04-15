# Namaz Counter

A free, offline-first PWA for tracking your five daily prayers with notifications, streaks, and history. Mobile-first, installable on iOS / Android / desktop, with English and Urdu (RTL) support.

## Features

- **Onboarding** — pick language, enter profile, select calculation method & madhab, grant location.
- **Today's prayers** — live countdown to the next prayer, plus Jamaat / Solo / Late / Qaza / Missed logging.
- **Missed-window indicator** — past-window prayers on today's view get an amber "Missed window" badge until you log them.
- **Retroactive logging** — pick any past date with the date picker to log prayers you forgot to mark.
- **Clear / undo** — tap a logged status badge to clear it.
- **History** — weekly, monthly, and all-time stats with per-prayer on-time percentages.
- **Streak** — consecutive days of all 5 prayers on time (Jamaat or Solo).
- **Export / import** — JSON backup of all your data.
- **Installable PWA** — install button with native prompt + iOS/Android/desktop manual fallback.
- **Languages** — English and Urdu with automatic RTL.
- **Offline** — Service worker caches the app and prayer-times API responses.

## Tech stack

- Vite + React + TypeScript
- Tailwind CSS + hand-rolled shadcn-style primitives (Radix)
- Dexie (IndexedDB) for local storage
- Zustand for state
- Framer Motion for transitions
- `vite-plugin-pwa` + Workbox
- `react-i18next` for localization
- Aladhan API for prayer times (free, public)

## Running locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploying to Vercel

1. Push this repo to GitHub / GitLab / Bitbucket.
2. Import into Vercel — it auto-detects Vite and sets:
   - **Build command**: `npm run build`
   - **Output dir**: `dist`
3. Deploy. No env vars required.

The included `vercel.json` rewrites all routes to `index.html` for client-side fallback.

## Notes & limitations

- **Notifications** are scheduled via in-app `setTimeout` + service-worker `showNotification`. They fire only while a tab or installed PWA is running. True background push would require a backend + VAPID keys, which is out of scope for a free, no-backend build.
- **Icons** currently ship as SVG only. For polished home-screen icons, drop `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png` (180×180) into `public/` and add them to the manifest in `vite.config.ts`.
- **Organization feature** (employee prayer tracking) is a planned enhancement — the data layer is structured to support it later.

## License

Free to use.
