# CIC Student Aid

A finals revision website. For each course it hosts material PDFs, exercise and test bank PDFs, student notes and timed mock exams. Students never log in.

Priorities, in order:
1. Never stall or crash.
2. Fast and responsive, especially on phones.
3. No extra steps for students.
4. An honest, anonymous user count.

## How to work

- Build **one phase at a time**, in order. When a phase is done, say how to test it and wait for approval.
- Follow the Figma design exactly. Don't change it. For screens it doesn't have, build them from its existing components and tokens.
- Explain briefly what you are doing and why. The owner is learning.
- If something is unclear or conflicts with this file, ask. Don't guess.
- Never commit secrets. Keep them in `.env.local` and list the variable names in `.env.example`.
- Before calling a phase done, `npm run build` and lint must pass.

## Stack

| Part | Choice |
|---|---|
| App (site and admin) | Next.js (App Router), TypeScript, Tailwind, npm |
| Hosting | Vercel (free plan is non-commercial only) |
| Database and admin sessions | Supabase |
| PDF storage | Cloudflare R2, private bucket |
| PDF delivery | Cloudflare Worker on `workers.dev` (no custom domain, not `r2.dev`) |
| PDF viewer | `react-pdf` |
| Exam file validation | Zod |
| Languages / dark mode | `next-intl` (English, Arabic RTL) / `next-themes` |
| Bot protection on join page | Cloudflare Turnstile |

## Design

Figma: https://www.figma.com/design/N4lNHdwxw8J6hhNk4Q7ZiI/Untitled?node-id=0-1

Use the **"Try-out" sections** where a screen also exists in an older section.

| Screens | Node IDs |
|---|---|
| Components and tokens | 5:2 |
| Courses home, course hub, PDF viewer | 25:1098, 25:1107, 25:1119 |
| Privacy, terms | 29:2114, 29:2139 |
| Exam list, intro, question, submit, results, review | 48:2535, 48:2666, 48:2716, 48:2762, 48:2865, 48:2901 |
| Clear history, empty notes, PDF error, not found | 48:2952, 48:2978, 48:3021, 48:3072 |
| Admin home, hub, viewer | 25:989, 25:1001, 25:1015 |
| Add file, file selected, delete file, add course, delete course | 25:1036, 25:1052, 25:1068, 25:1084, 49:3355 |
| Admin mock exams, add exam, upload progress, upload error | 49:2722, 49:2937, 49:2982, 49:3172 |
| Owner admins, invite QR, join, pending | 30:2146, 30:2200, 30:2222, 30:2240 |
| Desktop student screens | 40:2553 |
| Dark mode, Arabic (RTL) | 58:3293, 60:4094 |

Not in Figma (build from existing components): exam preview before publishing, desktop layouts for exams and admin.

**Changed from Figma for quizzes (the owner's decision):** a mock exam or exercise quiz is one scrolling page (see "Taking a quiz"). The intro, question, submit, results and review screens (48:2666, 48:2716, 48:2762, 48:2865, 48:2901) are not built. The exam list (48:2535) and Clear history (48:2952) are built; the list leaves out the time limit because there is no timer.

## Architecture rules

- Student pages are **pre-built (static)**. Browsing and taking exams must not query the database.
- Publishing, editing or deleting revalidates the affected pages.
- PDFs load through the Worker, never through Vercel. The Worker reads R2 with a bucket binding and allows only `GET`, `HEAD` and `OPTIONS`.
- The Worker supports range requests and sends CORS headers for the site's domain. It serves only PDFs, and returns 404 for anything else.
- Enable **Workers Caching** in the Worker config and set `Cache-Control` (one day). The Cache API does nothing on `workers.dev`.
- Every upload gets a new, unique R2 key, so a cached file is never stale.
- The free plan has a daily request limit, and cached requests count too. Keep PDF.js requests per file low.
- The PDF base address is an environment variable (`NEXT_PUBLIC_PDF_BASE_URL`), so a custom domain can be added later.
- Uploads go straight to R2 using presigned URLs, not through a Vercel function or the Worker. Set R2 CORS to allow `PUT` from the site's domain.
- All database reads and writes happen on the server. Enable Row Level Security on every table with no public policies. The Supabase secret key is server-only.
- UI text is translated. Uploaded content is shown as written.
- Use logical CSS properties (start/end) from the first screen so Arabic works.
- Database changes are SQL files in `scripts/` (numbered). The owner runs each one in the Supabase SQL editor **before** deploying code that needs it, because the site's course data is read at build time and a missing column fails the build.

## Data model

- `courses`: id, code, name
- `materials`: id, course_id, category (material, exercise, notes), title, r2_key, page_count
- `exams`: id, course_id, kind (`exam` or `exercise`), title, time_limit_minutes (unused, keeps a default), pass_mark, published, questions (jsonb), question_count (generated from `questions`)
- `admins`: user_id, name, approved_at, last_active_at
- `invites`: token_hash, expires_at, used_at
- `join_requests`: id, user_id, name, status, created_at
- `weekly_devices`: device_id, week_start (unique together)

Exercises and mock exams are both interactive quizzes stored in `exams` (`kind` tells them apart). Test banks are no longer uploaded as PDFs: students print the quiz instead. The Mock exams and Exercises tabs take no PDF uploads (the server refuses them).

## Access

**Students:** no accounts.

**Owner:** a secret link. There is no login screen.
- Format: `/owner#<token>`. The token is at least 32 random bytes. Store only its hash, in an environment variable.
- The page posts the token to the server, which sets a signed, `httpOnly`, `Secure`, `SameSite` cookie and removes the token from the address bar.
- Rate-limit attempts. Mark the page `noindex` with `Referrer-Policy: no-referrer`. Never log the token.
- Changing the token must end all existing owner sessions.
- Anyone who has the link has full control, so the owner keeps it in a password manager and never sends it in a chat.

**Admins:** invited by the owner.
- The owner's QR holds a single-use token that expires after 60 seconds.
- The invitee enters a name. They get a Supabase anonymous session and a pending request.
- The owner approves or declines. Approval adds them to `admins`.
- Anonymous sign-in alone grants nothing. Every admin action checks `admins` on the server.
- Only the owner can invite, approve or revoke. Revoking takes effect immediately.
- An admin who clears browser data needs a new invite.

## Mock exams

Admins use an AI outside the app to turn a test bank into JSON, then upload the `.json` file. JSON only (change the Figma "CSV or JSON" label to "JSON").

```json
{
  "title": "Midterm Mock 1",
  "questions": [
    {
      "number": 1,
      "type": "mcq",
      "question": "Which key uniquely identifies each tuple?",
      "options": ["Foreign key", "Primary key", "Candidate attribute", "Composite index"],
      "correct": 1,
      "explanation": "A primary key uniquely identifies each tuple.",
      "answer_source": "test_bank"
    }
  ]
}
```

- `type`: `mcq` or `true_false`. `correct`: option index from 0, or `null`.
- `answer_source`: `test_bank`, `admin` or `missing`. `explanation`: string or `null`.
- Pass mark comes from the admin form (mock exams only), not the file. Exercise quizzes have no pass mark. There is no time limit: `time_limit_minutes` is filled with a default and never shown.
- The owner can rename an exam or quiz from the site; the questions stay as uploaded.

Provide this as the downloadable template, with this prompt to copy:

```
Convert the attached test bank into JSON matching the template.
- Copy questions and options exactly. Do not reword, add or skip any.
- If the file marks the answer, set "answer_source" to "test_bank".
- If not, set "correct" to null and "answer_source" to "missing". Do not guess.
- Include an explanation only if the file has one. Otherwise set it to null.
- Return only the JSON.
```

Import flow: upload, validate with Zod (show clear errors), **preview** every question with the total count and missing answers highlighted, fix, publish. Publishing is blocked while any answer is missing. Give each question a permanent ID on first publish.

Taking a quiz (all in the browser), for mock exams and exercise quizzes alike, at `/courses/<slug>/exams/<id>`:
- One page: every question with its options and a **Check answer** button. After checking, the right answer is shown, and the explanation if there is one (hide the box when there is none).
- A score summary at the bottom. Mock exams also show Passed or Not passed against the pass mark; exercise quizzes don't. **Start over** clears the quiz.
- Grading is local. Questions with their answers are part of the pre-built page.
- Checked answers and the best score are kept in `localStorage` (never sent to the server). The exam list shows "Best N%" and **Clear history** (Figma 48:2952).
- A **Print** button prints the questions with tick boxes, then an answer key on its own page.
- There is no timer, flagging, submit step or attempt history.

## User counting

- Create a random ID in `localStorage`. It is never linked to a name or results.
- Record it at most once a week, when the student opens a PDF or starts an exam. Weeks start Saturday, Africa/Cairo time.
- Send it in the background. It must never delay or break anything.
- Rate-limit gently: many students share campus Wi-Fi.
- Owner screen shows this week's count. All-time distinct IDs is the CV number. Both are approximate.

## Phases

### Phase 0: Setup
- Next.js project, TypeScript, Tailwind, lint, Git, `.env.example`.
- Design tokens from Figma as CSS variables (light and dark). String files for translation.
- Deploy an empty app to Vercel.

**Done when:** the empty app is live.

### Phase 1: Student browsing (sample data)
- Courses home, course hub with four tabs, PDF viewer, privacy, terms.
- Empty, error and not-found states. Mobile and desktop layouts.

**Done when:** a student can browse from a course to a PDF on a phone and a laptop.

### Phase 2: Real content and owner access
- Supabase tables and security. Private R2 bucket, upload CORS and the PDF Worker.
- Secret owner link.
- Add and delete courses and PDFs, with upload progress and errors. Deleting removes the R2 files too.

**Done when:** an upload made through the owner link appears on the student site without a redeploy.

### Phase 3: Counting and first release
- Anonymous counting and the owner's weekly count.
- Uptime monitor and a backup routine for the database.
- Run the launch checklist, then share the site.

**Done when:** real students are using it.

### Phase 4: Mock exams and exercise quizzes
- Template, upload, validation, preview, publish, rename, delete (owner, in the Mock exams and Exercises tabs).
- Student exam list, the one-page quiz with Check answer and a score summary, print, best score, Clear history.

**Done when:** a real test bank goes from PDF to a finished, correctly graded attempt.

### Phase 5: Admin team
- QR invites, join, pending, approve, decline, revoke.

**Done when:** a second phone can join, upload, and then lose access after being revoked.

### Phase 6: Arabic and dark mode
- Arabic translation with RTL layouts, language and theme toggles.

**Done when:** every screen works in both languages and both themes.

## Launch checklist (rerun after phases 4 and 6, and before finals)

- [ ] Permission obtained to publish professors' material and test banks.
- [ ] PDFs compressed, and repeat requests served from the Worker's cache.
- [ ] Worker daily request usage checked against the free limit.
- [ ] Largest PDF tested on a cheap phone over mobile data.
- [ ] Owner and admin actions rejected without the right session.
- [ ] Modest k6 load test on the counting endpoint, within host rules.
- [ ] Supabase project active (free projects pause when idle).
- [ ] Vercel usage checked. No new features during finals week.
