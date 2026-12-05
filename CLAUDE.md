# CLAUDE.md — AI CV Parser (DibHub Webinar 1)

## Context
Live-build project for DibHub's first student webinar (15 Dec, 7:00 PM PKT).
Product: an AI CV Parser — upload a CV → parse → ATS analysis → AI improvements → job-specific CV versions.
Audience: university students. Code must be clean, readable and easy to explain on screen.

## Stack
- Frontend: React + Vite (`client/`)
- Backend: Express 5 on Node in `server/`; `api/index.js` is the only Vercel function and just exports the app (every file in `api/` becomes a function, so nothing else goes there)
- Database: MongoDB Atlas (Mongoose)
- AI: Groq API (the ONLY AI provider; no other AI APIs)
- Hosting: Vercel (single project, frontend + api), deployed from GitHub
- Text extraction: `unpdf` (PDF; serverless pdf.js build, loaded lazily) and `mammoth` (DOCX), both local libraries with no API. Not `pdf-parse`: its pdfjs-dist needs native `@napi-rs/canvas`, which Vercel's file tracing misses, so the whole function crashed on startup.
- Validation: `zod`
- Auth: `bcryptjs` (pure-JS bcrypt, no native build on Vercel) + JWT in httpOnly, SameSite=Lax cookie (7 days). Change-password only; email reset is homework.
- Local dev without `MONGODB_URI` falls back to `mongodb-memory-server` (see `server/dev.js`); data is lost on restart.

## Environment variables (only these)
```
MONGODB_URI=
GROQ_API_KEY=
GROQ_MODEL=        # keep model name configurable; Groq deprecates models
JWT_SECRET=
```
Never print, log or commit secrets. Never open .env on screen.

## Data models
```js
User      { email, passwordHash, createdAt }
Profile   { userId, name, contact, education[], skills[], experience[], projects[] }
CvVersion { userId, title, targetRole, jobDescription, content, atsScore, breakdown, suggestions[], createdAt }
```
Every query must be scoped to the authenticated `userId`.

## Vercel constraints
- No persistent disk: use `multer.memoryStorage()`; store parsed data, not files.
- Request body limit ~4.5 MB: enforce a 2 MB upload limit; accept only PDF and DOCX (check MIME + extension).
- Atlas network access must allow `0.0.0.0/0`.
- Private CV pages must not be indexed (noindex); only the landing page is public/SEO.

## Parsing pipeline
PDF/DOCX → extract text → if text is empty, return "Please upload a text-based PDF or DOCX" (scanned PDFs not supported) → Groq JSON mode (temperature 0.2) → zod validate → return to frontend review screen → user confirms → save.

## ATS scoring — HYBRID (important)
The LLM must NOT invent the final score. Compute it in `server/lib/ats.js`:
- 50% keyword coverage (job-description keywords found in CV) — deterministic code
- 20% section completeness (contact, skills, education, experience, projects) — deterministic code
- 30% AI quality rating (Groq returns 0–10) 
Return `{ score, breakdown, missingKeywords, suggestions }`.
Teaching line: "AI gives judgement, code gives consistency."
- Keyword coverage uses the skill dictionary in `server/lib/skills.js` (deterministic regex matching, offsets returned for highlighting). Tests: `npm test`.
- If the AI is unavailable, the score is scaled from the code-based parts and `aiError` explains why.
- Hallucination guard (`checkSuggestions` in `server/lib/analyzeCv.js`): rewrites mentioning a technical skill not in the profile are blocked; soft skills are ignored (they're ordinary words). Rewrites must use [placeholders] instead of inventing details; the UI blocks Accept until they're filled.
- Current model: `openai/gpt-oss-120b` (llama-3.3-70b is no longer offered on Groq). Re-check available models before the webinar.

## AI safety rules
- Groq calls happen server-side only.
- Always request JSON (`response_format: { type: "json_object" }`) and validate with zod; handle parse failures gracefully.
- Tailoring/suggestions may ONLY rephrase or reorder existing content. Never add skills, employers, dates or achievements not in the source.
- After tailoring, flag any skill in the output that isn't in the user's profile.
- Handle Groq 429 (rate limit) with a friendly "busy, retry in a few seconds" message.

## Tailored CVs (v4)
- `server/lib/tailorCv.js`: AI only reorders/selects/rephrases; `buildTailoredCv` copies facts (name, contact, employers, dates, education) from the profile, keeps only skills the profile lists, and reverts any line that mentions an unlisted technical skill (recorded in `warnings`).
- Each version stores `atsScore` (tailored) and `baseScore` (untailored profile, same job) for comparison.
- Known limitation: the model can still slightly embellish wording (e.g. "reusable"); the guard only catches skills, so the user's review is the final check. Say this in the webinar.
- PDF export = `window.print()` + print CSS on the single-column `CvPreview`.

## Build plan & git checkpoints
Tag each stage so the live demo can recover with `git checkout <tag>`:
- `v0-scaffold` — repo, Vite client, Express api, Vercel config
- `v1-auth` — signup, login, JWT, protected routes, profile CRUD (PRE-BUILT before webinar)
- `v2-upload` — upload + extract + Groq parse + review screen (LIVE)
- `v3-ats` — hybrid ATS analysis + suggestions (LIVE)
- `v4-tailor` — job-specific CV versions (LIVE)
- `v5-deployed` — production on Vercel (LIVE)

## Coding conventions
- Small, well-named files; one route group per file (`server/routes/auth.js`, `cv.js`, `profile.js`).
- Async/await with a central error handler; consistent `{ error: message }` responses.
- Readable over clever — this code is shown to students.
- Prefer plan-first: outline the change, then implement.

## Sample data
Use 3 fictional sample CVs (weak / average / strong) in `samples/`. Never use real personal CVs.
Demo persona: "Ayesha", final-year CS student applying for a frontend internship.
