# KickOff Arena: Web App

Next.js 16 + React 19 + Tailwind 4 frontend for the KickOff Arena eFootball community and tournament platform.
It talks to the [backend API](https://github.com/ARGHYAHACKED/efootball_backend).

> Shared enums and types live in [`shared/`](shared/) and are installed as `@kickoff/shared` (built automatically on install). The same folder exists in all three repos: when you change it, copy the change to the other two.

## What's inside

- Public site: landing, tournaments, leaderboard, player directory and profiles
- Player app: dashboard, match rooms (live via Socket.IO), matches and results, tournaments, community, friends, notifications, payments
- Organizer, Admin and Super Admin workspaces, each with its own navigation and permissions (enforced by the API)
- Razorpay checkout (payment is confirmed server-side only), Google sign-in when configured

## Run locally

Requires Node 22+ and the backend running (default `http://localhost:4000`).

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

Production build: `npm run build && npm start`.

## How it connects to the backend

- The browser calls `/api/*` and `/uploads/*` on this site; Next.js forwards them to `BACKEND_URL`. This keeps the login cookie first-party.
- Live updates (Socket.IO) connect straight to `NEXT_PUBLIC_SOCKET_URL`.

## Deploy on Vercel

1. **Add New > Project**, import this repo. Framework preset: Next.js (defaults are fine).
2. Environment variables. Both are read **at build time**, so set them before the first deploy and redeploy after changing them:

| Variable | Value |
|---|---|
| `BACKEND_URL` | Your Render backend URL, e.g. `https://efootball-backend.onrender.com` (no trailing slash) |
| `NEXT_PUBLIC_SOCKET_URL` | The same Render URL |

3. On the backend (Render), set `FRONTEND_URL` to this site's URL, e.g. `https://your-app.vercel.app`, so CORS and Socket.IO accept it. Comma-separate several URLs (e.g. a custom domain plus the Vercel one).

It also runs on Render as a Node web service: build `npm ci && npm run build`, start `npm start`, with the same two variables.

Note: Render's free plan sleeps after inactivity, so the first request after a pause can take up to a minute.
