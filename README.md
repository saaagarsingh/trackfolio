# TrackFolio

TrackFolio is a multi-user job application tracker built with Next.js App Router, Prisma, PostgreSQL, Auth.js, drag-and-drop Kanban, and Recharts analytics.

## Stack

- Next.js 14 + TypeScript + Tailwind CSS
- Prisma + PostgreSQL
- Auth.js (NextAuth) with credentials and optional Google provider
- DnD Kit for board interactions
- TanStack Table for table view
- Recharts for analytics
- Chrome extension MVP for capture to `/api/capture`

## Local Setup

### 1) Configure environment

```bash
cp .env.example .env
```

Set values in `.env`:

- `DATABASE_URL`
- `AUTH_SECRET`
- `GOOGLE_CLIENT_ID` (optional)
- `GOOGLE_CLIENT_SECRET` (optional)
- `NEXTAUTH_URL=http://localhost:3000`

Generate a strong auth secret quickly:

```bash
openssl rand -base64 32
```

### 2) Pick your database option

Option A: Local Postgres with Docker

```bash
npm run db:up
```

Option B: Neon Postgres (no Docker)

- Create a Neon project/database.
- Copy the connection string to `DATABASE_URL` in `.env`.

### 3) Install and initialize

```bash
npm install
npx prisma migrate dev --name init
npm run db:seed
```

### 4) Run the app

```bash
npm run dev
```

Open `http://localhost:3000`.

Demo credentials after seeding:

- Email: `demo@trackfolio.dev`
- Password: `password123`

## Deploy on the Web (Vercel + Neon)

### 1) Create production database

- Create a Neon Postgres database for production.
- Copy the pooled/production connection string.

### 2) Create Vercel project

- Import this repository in Vercel.
- Framework preset: Next.js.

### 3) Set environment variables in Vercel

Set these variables for Production (and Preview if you want preview auth to work):

- `DATABASE_URL` (Neon production URL)
- `AUTH_SECRET` (strong random string)
- `NEXTAUTH_URL` (your production app URL, for example `https://your-app.vercel.app`)
- `GOOGLE_CLIENT_ID` (optional)
- `GOOGLE_CLIENT_SECRET` (optional)

If using Google login:

- Add your Vercel domain callback URL in Google Cloud OAuth settings.
- Callback format: `https://your-app.vercel.app/api/auth/callback/google`

### 4) Deploy and migrate

- Trigger deploy from Vercel.
- Run migrations against production database:

```bash
npx prisma migrate deploy
```

You can run this from your machine with production `DATABASE_URL`, or from Vercel/CI.

### 5) Verify production

- Open deployed URL.
- Create an account and sign in.
- Create/update an application.
- Open Analytics and verify charts load.

## Chrome Extension (MVP)

The extension source is in `extension/`.

- `manifest.json` uses MV3 and permissions for capture.
- `src/content-script.tsx` provides a 4-tier extraction ladder and Shadow DOM UI.
- `src/popup.tsx` handles sign-in and stores `apiToken` in `chrome.storage.local`.

To test locally:

1. Build extension bundles:

```bash
npm run build:extension
```

2. Load unpacked extension from `extension/` in Chrome.
3. Sign in via extension popup with your TrackFolio credentials and API base URL.

## Chrome Web Store Checklist

- Add a public privacy policy URL.
- Justify `storage`, `activeTab`, and host permissions in the review form.
- Prefer narrowing host permissions as far as review policy allows.

