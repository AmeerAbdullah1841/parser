# AI CV Parser — DibHub Webinar 1

Upload a CV → parse it → ATS analysis against a job description → AI improvements → job-specific CV versions.

**Stack:** React (Vite) · Express on Node · MongoDB Atlas · Groq AI · Vercel

## Run locally

```bash
npm install          # installs root (API) and client dependencies
cp .env.example .env # then fill in the values
npm run dev          # API on :3001, web on :5173 (proxies /api)
```

## Project structure

```
api/index.js      Vercel serverless entry — just exports the Express app
server/           Express app: routes/, middleware/, lib/, models/
client/           React + Vite frontend
vercel.json       Build settings and /api + SPA rewrites
```

Why `server/` and not `api/`? Vercel turns **every** file in `api/` into its own
serverless function, so the real code lives in `server/` and `api/` has one entry file.

## Deploy

Push to GitHub, import the repo in Vercel, and add the environment variables from
`.env.example` in Project Settings → Environment Variables.
