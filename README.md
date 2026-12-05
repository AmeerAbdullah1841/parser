# AI CV Parser: DibHub Webinar 1

Upload a CV → parse it → ATS analysis against a job description → AI improvements → job-specific CV versions.

**Stack:** React (Vite) · Express on Node · MongoDB Atlas · Groq AI · Vercel

## Run locally

```bash
npm install          # installs root (API) and client dependencies
cp .env.example .env # then fill in the values (see below)
npm run dev          # API on :3001, web on :5173 (proxies /api)
```

| Variable | What it is |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string. Leave empty locally to use a temporary in-memory database. |
| `GROQ_API_KEY` | From console.groq.com. Server-side only. |
| `GROQ_MODEL` | e.g. `openai/gpt-oss-120b`. Groq retires models, so keep this configurable. |
| `JWT_SECRET` | Long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

## Tests

```bash
npm test          # unit tests: ATS score, hallucination guard, tailoring rules
npm run test:e2e  # browser tests: Playwright clicks through the whole app
```

The browser tests start their own copy of the app on ports 3101 and 5174, with an in-memory
database and a **fake AI** (`server/lib/groqMock.js`), so they're free, fast, repeatable and
need no secrets. The fake AI can never switch on in production.

## Project structure

```
api/index.js      Vercel serverless entry: just exports the Express app
server/           Express app: routes/, middleware/, lib/, models/
  lib/ats.js        ATS score (code): keyword coverage + section completeness
  lib/analyzeCv.js  AI quality rating + rewrites, checked by the hallucination guard
  lib/tailorCv.js   Job-specific CVs: AI reorders/rephrases, code enforces the facts
client/           React + Vite frontend
e2e/              Playwright browser tests
samples/          Fictional sample CVs (PDF + DOCX), profiles and a job description
vercel.json       Build settings, /api + SPA rewrites, noindex headers
```

Why `server/` and not `api/`? Vercel turns **every** file in `api/` into its own
serverless function, so the real code lives in `server/` and `api/` has one entry file.

## Deploy (Vercel)

1. **MongoDB Atlas:** create a free cluster and a database user. Under Network Access, allow
   `0.0.0.0/0` (Vercel's IP addresses change). Copy the connection string.
2. **Vercel:** *Add New → Project → Import* the GitHub repo. Vercel reads `vercel.json`,
   so leave the build settings as they are.
3. **Environment variables:** add the four variables above in *Project Settings → Environment
   Variables* (Production and Preview). Use a different `JWT_SECRET` from your local one.
4. **Deploy.** Then open `/api/health` on the live URL. It should return `{"ok":true,...}`.

## Release pipeline

```
git push ──► GitHub Actions: unit tests + build + browser tests   (.github/workflows/ci.yml)
        └──► Vercel: preview deployment with its own URL
merge to main ──► Vercel: production deployment
```

To require green tests before merging, turn on branch protection for `main` in
GitHub (*Settings → Branches*) and require the **CI / test** check.
