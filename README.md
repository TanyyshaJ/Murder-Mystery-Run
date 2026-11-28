# STRIDE TRIBE — Murder Mystery Run

Teams run laps. Game Masters (HQ) release one chapter per lap. Five cases, five chapters each
(Chapter 1 = case briefing, Chapters 2–5 = evidence envelopes 1–4).

## Who can do what
| Role | Signs in with | Can |
|---|---|---|
| Super admin (2 of them) | Password only (`ADMIN_PASSWORD_1`, `ADMIN_PASSWORD_2`) | Release/lock chapters per team or for everyone, change a team's case, reset pass keys, read notes & verdicts, open/close registration, delete teams |
| Team leader | Team name + pass key they chose at registration | Read released chapters (and go back to earlier ones), chapter notes, team notebook, suspect board, file one final verdict after chapter 5 |

Locked chapters never leave the server, so nobody can peek at them in the browser.

## Deploy to Vercel (≈10 minutes)
1. Push this folder to a new GitHub repo (keep it separate from the Lovable repo).
2. vercel.com → **Add New → Project** → import the repo → Deploy (framework is auto-detected as Next.js).
3. In the project: **Storage → Create Database → Upstash (Redis)** → connect it to the project.
   This adds `KV_REST_API_URL` / `KV_REST_API_TOKEN` automatically. Free tier is plenty.
4. **Settings → Environment Variables**, add:
   - `ADMIN_PASSWORD_1` — admin one's password
   - `ADMIN_PASSWORD_2` — admin two's password
   - `SESSION_SECRET` — any long random string (e.g. output of `openssl rand -base64 32`)
5. **Deployments → ⋯ → Redeploy** so the new variables take effect.
6. Open `your-site.vercel.app/admin/login` — if anything's missing, HQ shows a red "Setup needed" banner.

## Race-day flow
- Before the run: teams register on their phones. By default cases are spread evenly across all five;
  HQ can switch to "everyone gets case X" or move a single team.
- Start line: HQ taps **Chapter 1** under "Release to every team".
- Each time a team crosses the line: HQ taps **Release ch N** on that team's row. Their phone updates by itself within a few seconds.
- After chapter 5 the Verdict tab unlocks; each team files one accusation (suspect + motive + full explanation). HQ reads them in the team's row.

## Run locally
```
npm install
npm run dev
```
Without Redis env vars it stores data in `.data/db.json`. Local admin passwords default to `hq-one` / `hq-two`.

## Editing case text
All case content lives in `lib/cases.ts`. Formatting: `## heading`, `### subheading`, `- list item`,
`> quoted document`, `@ 9:15 PM | timeline entry`, `**Label:** value`.
